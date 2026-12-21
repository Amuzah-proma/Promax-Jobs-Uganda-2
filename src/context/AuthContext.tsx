import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { EmailOtpType, PasskeyListItem, PasskeyMetadata, Session, User } from '@supabase/supabase-js';
import {
  isSupabaseConfigured,
  requireSupabase,
  supabase,
  supabaseConfigError,
} from '../lib/supabase';
import { ensureUserProfile, getEmployer, getSeekerProfile, getUserAccount } from '../lib/db';
import { detectPasskeySupport, formatPasskeyError } from '../lib/passkeys';
import { Employer, SeekerProfile, UserAccount, UserRole } from '../types';

export interface AppAuthUser {
  uid: string;
  email: string;
  displayName: string;
  emailVerified: boolean;
  provider: string;
}

export type AuthLinkFlow = 'recovery' | 'email_confirm' | 'oauth';

export interface AuthLinkState {
  status: 'idle' | 'verifying' | 'verified' | 'error';
  flow: AuthLinkFlow | null;
  errorKind?: 'expired' | 'invalid' | 'used' | 'cancelled' | 'generic';
  message: string;
}

export interface PendingOAuthRedirect {
  role: UserRole;
  isSuspended: boolean;
  provider: 'google';
}

interface AuthContextValue {
  user: AppAuthUser | null;
  account: UserAccount | null;
  seekerProfile: SeekerProfile | null;
  employerProfile: Employer | null;
  isAdmin: boolean;
  isSuspended: boolean;
  authReady: boolean;
  isRecoveryMode: boolean;
  passwordResetSuccess: boolean;
  authLinkState: AuthLinkState;
  pendingOAuthRedirect: PendingOAuthRedirect | null;
  configError: string | null;
  clearRecoveryMode: () => void;
  clearPasswordResetSuccess: () => void;
  clearAuthLinkState: () => void;
  clearPendingOAuthRedirect: () => void;
  refreshAccountData: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<{ role: UserRole; isSuspended: boolean }>;
  signInWithGoogle: () => Promise<void>;
  signInWithPasskey: () => Promise<{ role: UserRole; isSuspended: boolean }>;
  registerWithEmail: (
    email: string,
    password: string,
    displayName: string,
    intendedRole: 'job_seeker' | 'employer'
  ) => Promise<{ role: UserRole; needsEmailConfirmation: boolean }>;
  resendVerificationEmail: (email: string) => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  registerPasskey: () => Promise<PasskeyMetadata>;
  listPasskeys: () => Promise<PasskeyListItem[]>;
  renamePasskey: (passkeyId: string, friendlyName: string) => Promise<PasskeyListItem>;
  deletePasskey: (passkeyId: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const IDLE_LINK_STATE: AuthLinkState = { status: 'idle', flow: null, message: '' };

function getSafeAuthRedirectUrl(params?: Record<string, string>): string | undefined {
  if (typeof window === 'undefined') return undefined;
  const origin = window.location.origin;
  if (!origin || origin === 'null' || !/^https?:\/\//i.test(origin)) return undefined;
  const url = new URL(origin);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      url.searchParams.set(key, value);
    });
  }
  return url.toString();
}

function mapSupabaseUser(sbUser: User | null): AppAuthUser | null {
  if (!sbUser) return null;
  const metaName = (
    (sbUser.user_metadata?.full_name as string | undefined) ||
    (sbUser.user_metadata?.name as string | undefined) ||
    (sbUser.user_metadata?.display_name as string | undefined)
  )?.trim();
  const provider =
    (typeof sbUser.app_metadata?.provider === 'string' && sbUser.app_metadata.provider) || 'email';
  return {
    uid: sbUser.id,
    email: sbUser.email || '',
    displayName: metaName || sbUser.email?.split('@')[0] || 'Member',
    emailVerified: Boolean(sbUser.email_confirmed_at),
    provider,
  };
}

function classifyVerificationError(
  rawMessage: string,
  errorCode: string,
  flow: AuthLinkFlow
): { errorKind: AuthLinkState['errorKind']; message: string } {
  const combined = `${errorCode} ${rawMessage}`.toLowerCase();

  if (combined.includes('access_denied') && combined.includes('cancel')) {
    return {
      errorKind: 'cancelled',
      message: 'Google sign-in was cancelled. You can try again whenever you are ready.',
    };
  }

  if (
    combined.includes('otp_expired') ||
    combined.includes('expired') ||
    combined.includes('token has expired')
  ) {
    return {
      errorKind: 'expired',
      message:
        flow === 'recovery'
          ? 'This password reset link has expired. Please request a new password recovery email.'
          : 'This verification link has expired. Please request a new verification email.',
    };
  }

  if (
    combined.includes('already been used') ||
    combined.includes('already used') ||
    combined.includes('already confirmed') ||
    combined.includes('token is used')
  ) {
    return {
      errorKind: 'used',
      message:
        flow === 'recovery'
          ? 'This password reset link has already been used. Please request a new link if you still need to change your password.'
          : 'This verification link has already been used. Try signing in with your email and password.',
    };
  }

  if (
    combined.includes('invalid') ||
    combined.includes('malformed') ||
    combined.includes('not found') ||
    combined.includes('bad_oauth')
  ) {
    return {
      errorKind: 'invalid',
      message:
        flow === 'oauth'
          ? 'Google sign-in could not be completed. Please try again or contact support if the problem persists.'
          : flow === 'recovery'
          ? 'This password reset verification link is invalid or has already been used. Please request a new recovery email.'
          : 'This email verification link is invalid or has already been used. You can request a fresh verification email below.',
    };
  }

  return {
    errorKind: 'generic',
    message:
      rawMessage ||
      (flow === 'recovery'
        ? 'Could not verify the password recovery link. Please request a new one.'
        : flow === 'oauth'
        ? 'Could not complete Google authentication. Please try again.'
        : 'Could not verify your email address. Please request a new verification link.'),
  };
}

function cleanSensitiveAuthParamsFromUrl() {
  if (typeof window === 'undefined') return;
  try {
    const cleanUrl = new URL(window.location.href);
    [
      'token_hash',
      'type',
      'code',
      'error',
      'error_code',
      'error_description',
      'auth',
    ].forEach((k) => cleanUrl.searchParams.delete(k));
    if (
      cleanUrl.hash &&
      /(access_token|refresh_token|error|error_code|error_description|type=recovery|type=signup)/i.test(
        cleanUrl.hash
      )
    ) {
      cleanUrl.hash = '';
    }
    window.history.replaceState({}, document.title, cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
  } catch {
    // ignore history errors
  }
}

interface ParsedUrlAuthIntent {
  tokenHash: string;
  otpType: string;
  authParam: string;
  error: string;
  errorCode: string;
  errorDescription: string;
  hasRecoveryHint: boolean;
  hasOAuthCallbackHint: boolean;
}

function readInitialUrlAuthIntent(): ParsedUrlAuthIntent {
  if (typeof window === 'undefined') {
    return {
      tokenHash: '',
      otpType: '',
      authParam: '',
      error: '',
      errorCode: '',
      errorDescription: '',
      hasRecoveryHint: false,
      hasOAuthCallbackHint: false,
    };
  }
  const search = new URLSearchParams(window.location.search);
  const rawHash = window.location.hash.startsWith('#')
    ? window.location.hash.slice(1)
    : window.location.hash;
  const hash = new URLSearchParams(rawHash);

  const authParam = (search.get('auth') || '').trim().toLowerCase();
  const otpType = (search.get('type') || hash.get('type') || '').trim().toLowerCase();

  return {
    tokenHash: (search.get('token_hash') || '').trim(),
    otpType,
    authParam,
    error: (search.get('error') || hash.get('error') || '').trim(),
    errorCode: (search.get('error_code') || hash.get('error_code') || '').trim(),
    errorDescription: (
      search.get('error_description') ||
      hash.get('error_description') ||
      ''
    ).trim(),
    hasRecoveryHint: authParam === 'recovery' || otpType === 'recovery',
    hasOAuthCallbackHint: authParam === 'oauth-callback',
  };
}

function normalizeEmailOtpType(rawType: string): EmailOtpType | null {
  switch (rawType) {
    case 'recovery':
    case 'signup':
    case 'email':
    case 'magiclink':
    case 'email_change':
    case 'invite':
      return rawType;
    default:
      return null;
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppAuthUser | null>(null);
  const [account, setAccount] = useState<UserAccount | null>(null);
  const [seekerProfile, setSeekerProfile] = useState<SeekerProfile | null>(null);
  const [employerProfile, setEmployerProfile] = useState<Employer | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isSuspended, setIsSuspended] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [isRecoveryMode, setIsRecoveryMode] = useState(false);
  const [passwordResetSuccess, setPasswordResetSuccess] = useState(false);
  const [authLinkState, setAuthLinkState] = useState<AuthLinkState>(IDLE_LINK_STATE);
  const [pendingOAuthRedirect, setPendingOAuthRedirect] = useState<PendingOAuthRedirect | null>(null);

  const handledTokenVerifyRef = useRef(false);
  const initialIntentRef = useRef<ParsedUrlAuthIntent>(readInitialUrlAuthIntent());

  const loadAccountData = useCallback(async (sbUser: User | null): Promise<UserAccount | null> => {
    if (!sbUser || !supabase) {
      setAccount(null);
      setSeekerProfile(null);
      setEmployerProfile(null);
      setIsAdmin(false);
      setIsSuspended(false);
      return null;
    }

    let acc: UserAccount | null = null;
    try {
      acc = await getUserAccount(sbUser.id);
    } catch {
      acc = null;
    }
    setAccount(acc);

    const suspended = Boolean(acc?.isSuspended);
    setIsSuspended(suspended);
    // Security: public.profiles.role is the single authoritative role source.
    // Suspended accounts never receive active administrator access.
    setIsAdmin(!suspended && acc?.role === 'admin');

    if (suspended) {
      setSeekerProfile(null);
      setEmployerProfile(null);
      return acc;
    }

    try {
      const [sp, ep] = await Promise.all([
        getSeekerProfile(sbUser.id).catch(() => null),
        getEmployer(sbUser.id).catch(() => null),
      ]);
      setSeekerProfile(sp);
      setEmployerProfile(ep);
    } catch {
      setSeekerProfile(null);
      setEmployerProfile(null);
    }
    return acc;
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthReady(true);
      return;
    }

    const client = supabase;
    const intent = initialIntentRef.current;
    let mounted = true;

    const applySession = async (session: Session | null): Promise<UserAccount | null> => {
      if (!mounted) return null;
      const sbUser = session?.user ?? null;
      setUser(mapSupabaseUser(sbUser));
      const acc = await loadAccountData(sbUser);
      return acc;
    };

    const handleCallbackAndInit = async () => {
      // 1. Handle explicit OAuth / email link error params returned by Supabase
      if (intent.error || intent.errorCode) {
        const flow: AuthLinkFlow = intent.hasRecoveryHint
          ? 'recovery'
          : intent.hasOAuthCallbackHint
          ? 'oauth'
          : 'email_confirm';
        const classified = classifyVerificationError(
          intent.errorDescription || intent.error,
          intent.errorCode || intent.error,
          flow
        );
        cleanSensitiveAuthParamsFromUrl();
        if (mounted) {
          setAuthLinkState({
            status: 'error',
            flow,
            errorKind: classified.errorKind,
            message: classified.message,
          });
          setAuthReady(true);
        }
        return;
      }

      // 2. Genuine server-side token verification for ?token_hash=...&type=...
      if (intent.tokenHash && !handledTokenVerifyRef.current) {
        handledTokenVerifyRef.current = true;
        const otpType = normalizeEmailOtpType(intent.otpType);
        const flow: AuthLinkFlow = otpType === 'recovery' ? 'recovery' : 'email_confirm';

        if (mounted) {
          setAuthLinkState({
            status: 'verifying',
            flow,
            message: 'Verifying your email link with Supabase...',
          });
        }

        if (!otpType) {
          cleanSensitiveAuthParamsFromUrl();
          if (mounted) {
            setAuthLinkState({
              status: 'error',
              flow,
              errorKind: 'invalid',
              message:
                'This verification link is malformed or unsupported. Please request a new email link.',
            });
            setAuthReady(true);
          }
          return;
        }

        try {
          const { data, error } = await client.auth.verifyOtp({
            token_hash: intent.tokenHash,
            type: otpType,
          });
          cleanSensitiveAuthParamsFromUrl();

          if (error || !data.user) {
            const classified = classifyVerificationError(
              error?.message || '',
              (error as { code?: string } | null)?.code || '',
              flow
            );
            if (mounted) {
              setAuthLinkState({
                status: 'error',
                flow,
                errorKind: classified.errorKind,
                message: classified.message,
              });
              setAuthReady(true);
            }
            return;
          }

          await ensureUserProfile({
            id: data.user.id,
            email: data.user.email || '',
            displayName:
              (data.user.user_metadata?.full_name as string | undefined) ||
              (data.user.user_metadata?.display_name as string | undefined) ||
              '',
          }).catch(() => {});

          await applySession(data.session);
          if (mounted) {
            setAuthLinkState({
              status: 'verified',
              flow,
              message: 'Email Verified Successfully',
            });
            if (flow === 'recovery') {
              setIsRecoveryMode(true);
              setPasswordResetSuccess(false);
            }
            setAuthReady(true);
          }
          return;
        } catch (err) {
          cleanSensitiveAuthParamsFromUrl();
          const msg = err instanceof Error ? err.message : '';
          const classified = classifyVerificationError(msg, '', flow);
          if (mounted) {
            setAuthLinkState({
              status: 'error',
              flow,
              errorKind: classified.errorKind,
              message: classified.message,
            });
            setAuthReady(true);
          }
          return;
        }
      }

      // 3. Normal initialization (also finishes PKCE ?code=... or implicit #access_token=...)
      const { data } = await client.auth.getSession();
      const sbUser = data.session?.user ?? null;

      if (sbUser && intent.hasOAuthCallbackHint) {
        const mapped = mapSupabaseUser(sbUser);
        await ensureUserProfile({
          id: sbUser.id,
          email: mapped?.email || '',
          displayName: mapped?.displayName || '',
        }).catch(() => {});
        const acc = await applySession(data.session);
        cleanSensitiveAuthParamsFromUrl();
        if (mounted) {
          setPendingOAuthRedirect({
            role: acc?.role || 'job_seeker',
            isSuspended: Boolean(acc?.isSuspended),
            provider: 'google',
          });
          setAuthReady(true);
        }
        return;
      }

      if (sbUser && intent.hasRecoveryHint) {
        const { data: verifiedUser, error: userErr } = await client.auth.getUser();
        cleanSensitiveAuthParamsFromUrl();
        if (!userErr && verifiedUser.user) {
          await applySession(data.session);
          if (mounted) {
            setAuthLinkState({
              status: 'verified',
              flow: 'recovery',
              message: 'Email Verified Successfully',
            });
            setIsRecoveryMode(true);
            setPasswordResetSuccess(false);
            setAuthReady(true);
          }
          return;
        } else {
          const classified = classifyVerificationError(userErr?.message || '', '', 'recovery');
          if (mounted) {
            setAuthLinkState({
              status: 'error',
              flow: 'recovery',
              errorKind: classified.errorKind,
              message: classified.message,
            });
            setAuthReady(true);
          }
          return;
        }
      }

      if (sbUser && intent.authParam === 'confirm') {
        const { data: verifiedUser, error: userErr } = await client.auth.getUser();
        cleanSensitiveAuthParamsFromUrl();
        if (!userErr && verifiedUser.user?.email_confirmed_at) {
          await ensureUserProfile({
            id: verifiedUser.user.id,
            email: verifiedUser.user.email || '',
            displayName: mapSupabaseUser(verifiedUser.user)?.displayName || '',
          }).catch(() => {});
          await applySession(data.session);
          if (mounted) {
            setAuthLinkState({
              status: 'verified',
              flow: 'email_confirm',
              message: 'Email Verified Successfully',
            });
            setAuthReady(true);
          }
          return;
        } else if (userErr) {
          const classified = classifyVerificationError(userErr.message, '', 'email_confirm');
          if (mounted) {
            setAuthLinkState({
              status: 'error',
              flow: 'email_confirm',
              errorKind: classified.errorKind,
              message: classified.message,
            });
            setAuthReady(true);
          }
          return;
        }
      }

      await applySession(data.session);
      if (mounted) setAuthReady(true);
    };

    handleCallbackAndInit();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY' && session?.user) {
        const { data: verifiedUser, error: verifyErr } = await client.auth.getUser();
        if (!mounted) return;
        if (!verifyErr && verifiedUser.user) {
          setIsRecoveryMode(true);
          setPasswordResetSuccess(false);
          setAuthLinkState({
            status: 'verified',
            flow: 'recovery',
            message: 'Email Verified Successfully',
          });
        }
      }
      if (event === 'SIGNED_IN' && session?.user && intent.hasOAuthCallbackHint) {
        initialIntentRef.current.hasOAuthCallbackHint = false;
        const mapped = mapSupabaseUser(session.user);
        await ensureUserProfile({
          id: session.user.id,
          email: mapped?.email || '',
          displayName: mapped?.displayName || '',
        }).catch(() => {});
        const acc = await applySession(session);
        cleanSensitiveAuthParamsFromUrl();
        if (mounted) {
          setPendingOAuthRedirect({
            role: acc?.role || 'job_seeker',
            isSuspended: Boolean(acc?.isSuspended),
            provider: 'google',
          });
        }
        return;
      }
      await applySession(session);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [loadAccountData]);

  const refreshAccountData = useCallback(async () => {
    if (!supabase) return;
    const { data } = await supabase.auth.getUser();
    setUser(mapSupabaseUser(data.user));
    await loadAccountData(data.user);
  }, [loadAccountData]);

  const signInWithEmail = useCallback(
    async (email: string, password: string): Promise<{ role: UserRole; isSuspended: boolean }> => {
      const client = requireSupabase();
      const { data, error } = await client.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (error) throw error;

      const sbUser = data.user;
      await ensureUserProfile({
        id: sbUser.id,
        email: sbUser.email || email.trim().toLowerCase(),
        displayName: mapSupabaseUser(sbUser)?.displayName || '',
      }).catch(() => {});
      setUser(mapSupabaseUser(sbUser));
      const acc = await loadAccountData(sbUser);
      return {
        role: acc?.role || 'job_seeker',
        isSuspended: Boolean(acc?.isSuspended),
      };
    },
    [loadAccountData]
  );

  const signInWithGoogle = useCallback(async () => {
    const client = requireSupabase();
    const redirectTo = getSafeAuthRedirectUrl({ auth: 'oauth-callback' });
    const { error } = await client.auth.signInWithOAuth({
      provider: 'google',
      options: {
        ...(redirectTo ? { redirectTo } : {}),
        queryParams: {
          prompt: 'select_account',
        },
      },
    });
    if (error) throw error;
  }, []);

  const signInWithPasskey = useCallback(async (): Promise<{
    role: UserRole;
    isSuspended: boolean;
  }> => {
    const client = requireSupabase();
    const capability = await detectPasskeySupport();
    if (!capability.supported) {
      throw new Error(
        capability.reason ||
          'Passkeys are not supported on this browser or device. Use email and password or Google instead.'
      );
    }

    const { data, error } = await client.auth.signInWithPasskey();
    if (error) {
      throw new Error(formatPasskeyError(error));
    }

    const sbUser = data.user ?? data.session?.user ?? null;
    if (!sbUser) {
      throw new Error('Passkey verification did not return an authenticated session.');
    }

    await ensureUserProfile({
      id: sbUser.id,
      email: sbUser.email || '',
      displayName: mapSupabaseUser(sbUser)?.displayName || '',
    }).catch(() => {});
    setUser(mapSupabaseUser(sbUser));
    const acc = await loadAccountData(sbUser);
    return {
      role: acc?.role || 'job_seeker',
      isSuspended: Boolean(acc?.isSuspended),
    };
  }, [loadAccountData]);

  const registerWithEmail = useCallback(
    async (
      email: string,
      password: string,
      displayName: string,
      intendedRole: 'job_seeker' | 'employer'
    ): Promise<{ role: UserRole; needsEmailConfirmation: boolean }> => {
      const client = requireSupabase();
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = displayName.trim();
      const redirectTo = getSafeAuthRedirectUrl({ auth: 'confirm' });

      const { data, error } = await client.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          ...(redirectTo ? { emailRedirectTo: redirectTo } : {}),
          data: {
            full_name: cleanName,
            display_name: cleanName,
            // Security: Never allow users to self-assign employer or admin roles.
            // Approved employer role is granted strictly via the review_employer_request RPC.
            role: 'job_seeker',
            intended_employer: intendedRole === 'employer',
          },
        },
      });
      if (error) throw error;

      // Supabase returns an obfuscated user with empty identities when email already exists
      // and email confirmation is enabled (to prevent email enumeration).
      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        throw new Error(
          'User already registered. Please sign in with this email or use Forgot Password.'
        );
      }

      const needsEmailConfirmation = !data.session;
      if (data.session && data.user) {
        await ensureUserProfile({
          id: data.user.id,
          email: cleanEmail,
          displayName: cleanName,
        }).catch(() => {});
        setUser(mapSupabaseUser(data.user));
        await loadAccountData(data.user);
      }

      return { role: 'job_seeker', needsEmailConfirmation };
    },
    [loadAccountData]
  );

  const resendVerificationEmail = useCallback(async (email: string) => {
    const client = requireSupabase();
    const redirectTo = getSafeAuthRedirectUrl({ auth: 'confirm' });
    const { error } = await client.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: redirectTo ? { emailRedirectTo: redirectTo } : undefined,
    });
    if (error) throw error;
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    const client = requireSupabase();
    const redirectTo = getSafeAuthRedirectUrl({ auth: 'recovery' });
    const { error } = await client.auth.resetPasswordForEmail(
      email.trim().toLowerCase(),
      redirectTo ? { redirectTo } : undefined
    );
    if (error) throw error;
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    const client = requireSupabase();
    const { error } = await client.auth.updateUser({ password: newPassword });
    if (error) throw error;
    if (isRecoveryMode) {
      setPasswordResetSuccess(true);
    }
    setIsRecoveryMode(false);
  }, [isRecoveryMode]);

  const registerPasskey = useCallback(async (): Promise<PasskeyMetadata> => {
    const client = requireSupabase();
    if (!user) {
      throw new Error('Please sign in before registering a passkey.');
    }
    if (!user.emailVerified) {
      throw new Error('Please verify your email address before registering a passkey.');
    }
    if (isSuspended) {
      throw new Error('Your account is suspended and cannot register passkeys.');
    }
    const capability = await detectPasskeySupport();
    if (!capability.supported) {
      throw new Error(
        capability.reason ||
          'Passkeys are not supported on this browser or device.'
      );
    }
    const { data, error } = await client.auth.registerPasskey();
    if (error || !data) {
      throw new Error(formatPasskeyError(error));
    }
    return data;
  }, [user, isSuspended]);

  const listPasskeys = useCallback(async (): Promise<PasskeyListItem[]> => {
    const client = requireSupabase();
    if (!user) return [];
    const { data, error } = await client.auth.passkey.list();
    if (error) {
      throw new Error(formatPasskeyError(error));
    }
    return data || [];
  }, [user]);

  const renamePasskey = useCallback(
    async (passkeyId: string, friendlyName: string): Promise<PasskeyListItem> => {
      const client = requireSupabase();
      const cleaned = friendlyName.trim().slice(0, 120);
      if (!cleaned) {
        throw new Error('Passkey name cannot be empty.');
      }
      const { data, error } = await client.auth.passkey.update({
        passkeyId,
        friendlyName: cleaned,
      });
      if (error || !data) {
        throw new Error(formatPasskeyError(error));
      }
      return data;
    },
    []
  );

  const deletePasskey = useCallback(async (passkeyId: string): Promise<void> => {
    const client = requireSupabase();
    const { error } = await client.auth.passkey.delete({ passkeyId });
    if (error) {
      throw new Error(formatPasskeyError(error));
    }
  }, []);

  const logout = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setAccount(null);
    setSeekerProfile(null);
    setEmployerProfile(null);
    setIsAdmin(false);
    setIsSuspended(false);
    setIsRecoveryMode(false);
    setPasswordResetSuccess(false);
    setPendingOAuthRedirect(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        account,
        seekerProfile,
        employerProfile,
        isAdmin,
        isSuspended,
        authReady,
        isRecoveryMode,
        passwordResetSuccess,
        authLinkState,
        pendingOAuthRedirect,
        configError: supabaseConfigError,
        clearRecoveryMode: () => setIsRecoveryMode(false),
        clearPasswordResetSuccess: () => setPasswordResetSuccess(false),
        clearAuthLinkState: () => setAuthLinkState(IDLE_LINK_STATE),
        clearPendingOAuthRedirect: () => setPendingOAuthRedirect(null),
        refreshAccountData,
        signInWithEmail,
        signInWithGoogle,
        signInWithPasskey,
        registerWithEmail,
        resendVerificationEmail,
        requestPasswordReset,
        updatePassword,
        registerPasskey,
        listPasskeys,
        renamePasskey,
        deletePasskey,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return ctx;
}
