import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  KeyRound,
  Loader2,
  MailCheck,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { AppPage } from '../types';
import { useAuth } from '../context/AuthContext';
import { detectPasskeySupport, PasskeyCapability } from '../lib/passkeys';
import { isValidEmail } from '../lib/validators';
import { AppIcon } from '../components/AppIcon';

interface AuthPageProps {
  initialRole: 'job_seeker' | 'employer';
  onNavigate: (page: AppPage) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

type AuthMode = 'signin' | 'register' | 'forgot' | 'reset';

function GoogleLogo({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  );
}

export function AuthPage({ initialRole, onNavigate, onNotify }: AuthPageProps) {
  const {
    user,
    account,
    isRecoveryMode,
    passwordResetSuccess,
    authLinkState,
    configError,
    clearPasswordResetSuccess,
    clearAuthLinkState,
    signInWithEmail,
    signInWithGoogle,
    signInWithPasskey,
    registerWithEmail,
    resendVerificationEmail,
    requestPasswordReset,
    updatePassword,
    logout,
  } = useAuth();

  const [role, setRole] = useState<'job_seeker' | 'employer'>(initialRole);
  const [mode, setMode] = useState<AuthMode>(isRecoveryMode ? 'reset' : 'signin');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [passkeyBusy, setPasskeyBusy] = useState(false);
  const [resendBusy, setResendBusy] = useState(false);
  const [needsEmailConfirmFor, setNeedsEmailConfirmFor] = useState('');
  const [passkeyCapability, setPasskeyCapability] = useState<PasskeyCapability | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setRole(initialRole);
    setError('');
  }, [initialRole]);

  useEffect(() => {
    let active = true;
    detectPasskeySupport().then((cap) => {
      if (active) setPasskeyCapability(cap);
    });
    return () => {
      active = false;
    };
  }, []);

  const activeMode: AuthMode = isRecoveryMode ? 'reset' : mode;
  const anyBusy = busy || googleBusy || passkeyBusy || resendBusy;

  const routeAfterAuth = (resolvedRole: 'job_seeker' | 'employer' | 'admin') => {
    if (resolvedRole === 'admin') {
      onNavigate('admin-dashboard');
    } else if (resolvedRole === 'employer') {
      onNavigate('employer-dashboard');
    } else if (role === 'employer') {
      onNavigate('auth-employer');
    } else {
      onNavigate('seeker-dashboard');
    }
  };

  const mapAuthErrorMessage = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : '';
    const lower = msg.toLowerCase();
    if (lower.includes('invalid path specified in request url')) {
      return 'Supabase request URL path error. Ensure VITE_SUPABASE_URL is exactly https://kmtdcwdtefvznlklkpfi.supabase.co with no /auth/v1 or /rest/v1 suffix, then reload.';
    }
    if (lower.includes('invalid api key') || lower.includes('no api key found')) {
      return 'Invalid or missing Supabase publishable key. Check VITE_SUPABASE_PUBLISHABLE_KEY in AI Studio Secrets.';
    }
    if (lower.includes('invalid login credentials')) {
      return 'Incorrect email or password. Please check your details and try again.';
    }
    if (lower.includes('email not confirmed')) {
      return 'Your email address is not verified yet. Check your inbox (and spam folder) for the Verify Email link, or resend it below.';
    }
    if (lower.includes('already registered')) {
      return 'An account with this email already exists. Switch to Sign In, Continue with Google, or use Forgot Password.';
    }
    if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
      return 'Google sign-in is not enabled in your Supabase project yet. Enable Google under Authentication → Providers → Google and configure your Google OAuth Client ID and Secret.';
    }
    if (lower.includes('rate limit') || lower.includes('security purposes')) {
      return 'Too many attempts in a short time. Please wait a minute and try again.';
    }
    if (lower.includes('failed to fetch') || lower.includes('networkerror')) {
      return 'Network error reaching Supabase. Check your internet connection and try again.';
    }
    return msg || 'Authentication failed. Please try again.';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');

    if (configError) {
      setError(configError);
      return;
    }

    setBusy(true);
    try {
      if (activeMode !== 'reset' && !isValidEmail(email)) {
        setError('Please enter a valid email address.');
        return;
      }

      if (activeMode === 'signin') {
        const res = await signInWithEmail(email, password);
        clearAuthLinkState();
        if (res.isSuspended) {
          onNotify('error', 'Your account is suspended. Please contact support for assistance.');
          onNavigate('support');
          return;
        }
        onNotify('success', 'Signed in successfully.');
        routeAfterAuth(res.role);
      } else if (activeMode === 'register') {
        if (displayName.trim().length < 2) {
          setError('Please enter your full name or organization contact name.');
          return;
        }
        if (password.length < 6) {
          setError('Password must be at least 6 characters.');
          return;
        }
        const res = await registerWithEmail(email, password, displayName, role);
        clearAuthLinkState();
        if (res.needsEmailConfirmation) {
          setNeedsEmailConfirmFor(email.trim().toLowerCase());
          setNotice(
            'Account created! Please check your email inbox (and spam folder) and tap the "Verify Email" button before signing in.'
          );
          setMode('signin');
          setPassword('');
        } else {
          onNotify(
            'success',
            role === 'employer'
              ? 'Account created! Now complete your business verification request.'
              : 'Welcome to PROMAX JOBS UGANDA! Your job seeker account is ready.'
          );
          routeAfterAuth(res.role);
        }
      } else if (activeMode === 'forgot') {
        await requestPasswordReset(email);
        setNotice(
          'If an account matches that email address, we sent a password recovery email with a Verify Email button. Check your inbox and spam folder, then tap the button to verify your email and reset your password.'
        );
      } else if (activeMode === 'reset') {
        if (password.length < 6) {
          setError('New password must be at least 6 characters.');
          return;
        }
        if (password !== confirmPassword) {
          setError('Passwords do not match.');
          return;
        }
        await updatePassword(password);
        clearAuthLinkState();
        setPassword('');
        setConfirmPassword('');
        setShowPassword(false);
        setShowConfirmPassword(false);
        onNotify('success', 'Password reset successfully. You can now sign in with your new password.');
      }
    } catch (err: unknown) {
      const mapped = mapAuthErrorMessage(err);
      setError(mapped);
      if (err instanceof Error && err.message.toLowerCase().includes('email not confirmed')) {
        setNeedsEmailConfirmFor(email.trim().toLowerCase());
      }
    } finally {
      setBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setNotice('');
    if (configError) {
      setError(configError);
      return;
    }
    setGoogleBusy(true);
    try {
      await signInWithGoogle();
      // Browser redirects to Google's real OAuth consent screen
    } catch (err) {
      setError(mapAuthErrorMessage(err));
      setGoogleBusy(false);
    }
  };

  const handlePasskeySignIn = async () => {
    setError('');
    setNotice('');
    if (configError) {
      setError(configError);
      return;
    }
    if (passkeyCapability && !passkeyCapability.supported) {
      setError(
        passkeyCapability.reason ||
          'Passkeys are not supported on this browser or device. Sign in with email and password or Continue with Google instead.'
      );
      return;
    }
    setPasskeyBusy(true);
    try {
      const res = await signInWithPasskey();
      clearAuthLinkState();
      if (res.isSuspended) {
        onNotify('error', 'Your account is suspended. Please contact support for assistance.');
        onNavigate('support');
        return;
      }
      onNotify('success', 'Signed in with your passkey.');
      routeAfterAuth(res.role);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in with passkey.');
    } finally {
      setPasskeyBusy(false);
    }
  };

  const handleResendVerification = async () => {
    const targetEmail = (needsEmailConfirmFor || email).trim().toLowerCase();
    if (!isValidEmail(targetEmail)) {
      setError('Enter your registered email address first to resend the verification email.');
      return;
    }
    setError('');
    setNotice('');
    setResendBusy(true);
    try {
      await resendVerificationEmail(targetEmail);
      setNotice(
        `A fresh verification email has been sent to ${targetEmail}. Open it and tap "Verify Email".`
      );
    } catch (err) {
      setError(mapAuthErrorMessage(err));
    } finally {
      setResendBusy(false);
    }
  };

  const handleReturnToLoginAfterReset = async () => {
    clearPasswordResetSuccess();
    clearAuthLinkState();
    setMode('signin');
    setError('');
    setNotice('Your password has been updated. Sign in below with your new password.');
    await logout();
  };

  const switchMode = (nextMode: AuthMode) => {
    clearAuthLinkState();
    clearPasswordResetSuccess();
    setMode(nextMode);
    setError('');
    setNotice('');
    setShowPassword(false);
    setShowConfirmPassword(false);
  };

  // Dedicated state: verifying email token with Supabase server
  const showVerifyingScreen = authLinkState.status === 'verifying';
  // Dedicated state: email confirmation succeeded (non-recovery)
  const showEmailConfirmedCard =
    authLinkState.status === 'verified' && authLinkState.flow === 'email_confirm' && !isRecoveryMode;
  // Dedicated state: invalid / expired / already-used verification link or failed OAuth callback
  const showLinkErrorCard = authLinkState.status === 'error' && !isRecoveryMode;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
        {/* Left Branding & Trust Column */}
        <div className="lg:col-span-5 space-y-6">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="inline-flex items-center gap-3 text-left group cursor-pointer"
          >
            <AppIcon
              name="logo"
              className="w-14 h-14 shadow-sm transition-transform group-hover:scale-105"
              decorative
            />
            <div>
              <p className="font-display text-lg font-extrabold text-[#0a2240] leading-tight">
                PROMAX JOBS <span className="text-[#1565d8]">UGANDA</span>
              </p>
              <p className="text-xs font-semibold text-slate-600">Connecting Uganda to Jobs.</p>
            </div>
          </button>

          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#0a2240] tracking-tight headline-balance">
              {role === 'employer'
                ? 'Hire verified talent across Uganda'
                : 'Your career portal for verified Ugandan jobs'}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-700 leading-relaxed">
              {role === 'employer'
                ? 'Sign in with email, Google, or a saved phone passkey, then submit your organisation details for administrator approval.'
                : 'Create a free job seeker profile, attach your CV, bookmark vacancies, and track every application securely.'}
            </p>
          </div>

          <div className="space-y-3.5 pt-3 border-t border-slate-200">
            <div className="flex items-start gap-3">
              {role === 'employer' ? (
                <Briefcase className="w-5 h-5 text-[#1565d8] shrink-0 mt-0.5" />
              ) : (
                <UserCheck className="w-5 h-5 text-[#1565d8] shrink-0 mt-0.5" />
              )}
              <p className="text-sm text-slate-700">
                {role === 'employer'
                  ? 'Employer and administrator roles cannot be self-assigned. Only approved employers can publish vacancies.'
                  : 'All job applications on PROMAX JOBS UGANDA are completely free.'}
              </p>
            </div>
            <div className="flex items-start gap-3">
              <Fingerprint className="w-5 h-5 text-[#0a2240] shrink-0 mt-0.5" />
              <p className="text-sm text-slate-700">
                Support for Android phone passkeys using biometrics, device PIN, or Google Password
                Manager once your email is verified.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
              <p className="text-sm text-slate-700">
                Email verification and password recovery are verified directly with Supabase Auth.
              </p>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 sm:p-8 shadow-sm">
          {configError && (
            <div className="mb-5 p-3.5 rounded-lg bg-amber-50 border border-amber-300 flex items-start gap-2.5 text-sm text-amber-950">
              <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Supabase Configuration Needed</p>
                <p className="mt-0.5 text-xs text-amber-900 leading-relaxed">{configError}</p>
              </div>
            </div>
          )}

          {/* 1. Verifying Email Token State */}
          {showVerifyingScreen && (
            <div className="py-10 text-center space-y-4">
              <Loader2 className="w-10 h-10 text-[#1565d8] animate-spin mx-auto" />
              <h2 className="font-display text-xl font-bold text-[#0a2240]">
                Verifying your email...
              </h2>
              <p className="text-sm text-slate-600 max-w-sm mx-auto">
                Checking your verification token securely with Supabase Auth. Please wait a moment.
              </p>
            </div>
          )}

          {/* 2. Password Reset Completed Confirmation */}
          {!showVerifyingScreen && passwordResetSuccess && (
            <div className="py-6 text-center space-y-5">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-2xl font-extrabold text-[#0a2240]">
                  Password Reset Successful
                </h2>
                <p className="text-sm text-slate-700 max-w-md mx-auto leading-relaxed">
                  Your new password has been saved securely through Supabase Auth. Return to the
                  login screen and sign in with your new password.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleReturnToLoginAfterReset}
                  className="px-6 py-3 rounded-lg bg-[#047857] text-white text-sm font-bold hover:bg-[#065f46] cursor-pointer shadow-xs"
                >
                  Return to Sign In
                </button>
              </div>
            </div>
          )}

          {/* 3. Email Verification Completed (Signup / Confirm) */}
          {!showVerifyingScreen && !passwordResetSuccess && showEmailConfirmedCard && (
            <div className="py-6 text-center space-y-5">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <MailCheck className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-2xl font-extrabold text-[#0a2240]">
                  Email Verified Successfully
                </h2>
                <p className="text-sm text-slate-700 max-w-md mx-auto leading-relaxed">
                  Your email address has been confirmed by Supabase Auth. You can now access your
                  account dashboard and set up a phone passkey under Account Security Settings.
                </p>
              </div>
              <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                {user ? (
                  <button
                    type="button"
                    onClick={() => {
                      clearAuthLinkState();
                      routeAfterAuth(account?.role || 'job_seeker');
                    }}
                    className="px-6 py-3 rounded-lg bg-[#047857] text-white text-sm font-bold hover:bg-[#065f46] cursor-pointer shadow-xs"
                  >
                    Continue to Dashboard
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="px-6 py-3 rounded-lg bg-[#1565d8] text-white text-sm font-bold hover:bg-[#0f52b6] cursor-pointer shadow-xs"
                  >
                    Sign In Now
                  </button>
                )}
              </div>
            </div>
          )}

          {/* 4. Invalid / Expired / Already-Used Verification Link */}
          {!showVerifyingScreen && !passwordResetSuccess && showLinkErrorCard && (
            <div className="py-6 text-center space-y-5">
              <div className="w-14 h-14 rounded-full bg-red-100 text-red-700 flex items-center justify-center mx-auto">
                <ShieldAlert className="w-8 h-8" />
              </div>
              <div className="space-y-2">
                <h2 className="font-display text-2xl font-extrabold text-[#0a2240]">
                  {authLinkState.errorKind === 'expired'
                    ? 'Verification Link Expired'
                    : authLinkState.errorKind === 'used'
                    ? 'Link Already Used'
                    : authLinkState.errorKind === 'cancelled'
                    ? 'Sign-In Cancelled'
                    : 'Verification Failed'}
                </h2>
                <p className="text-sm text-slate-700 max-w-md mx-auto leading-relaxed">
                  {authLinkState.message}
                </p>
              </div>
              <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
                {authLinkState.flow === 'recovery' ? (
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="px-6 py-3 rounded-lg bg-[#1565d8] text-white text-sm font-bold hover:bg-[#0f52b6] cursor-pointer shadow-xs"
                  >
                    Request New Reset Link
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => switchMode('signin')}
                    className="px-6 py-3 rounded-lg bg-[#1565d8] text-white text-sm font-bold hover:bg-[#0f52b6] cursor-pointer shadow-xs"
                  >
                    Back to Sign In
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => switchMode('signin')}
                  className="px-6 py-3 rounded-lg bg-slate-100 text-[#0a2240] text-sm font-bold hover:bg-slate-200 cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            </div>
          )}

          {/* 5. Standard Auth / Forgot / Reset Form */}
          {!showVerifyingScreen &&
            !passwordResetSuccess &&
            !showEmailConfirmedCard &&
            !showLinkErrorCard && (
              <>
                {/* Server-verified banner shown automatically above Reset Password form */}
                {activeMode === 'reset' &&
                  authLinkState.status === 'verified' &&
                  authLinkState.flow === 'recovery' && (
                    <div className="mb-5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-300 flex items-start gap-2.5 text-sm text-emerald-950">
                      <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">Email Verified Successfully</p>
                        <p className="text-xs text-emerald-900 mt-0.5">
                          Your recovery link was verified by Supabase Auth. Choose a new password below.
                        </p>
                      </div>
                    </div>
                  )}

                {activeMode !== 'forgot' && activeMode !== 'reset' && (
                  <div
                    className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg mb-6"
                    role="tablist"
                    aria-label="Account role"
                  >
                    <button
                      type="button"
                      role="tab"
                      aria-selected={role === 'job_seeker'}
                      onClick={() => {
                        setRole('job_seeker');
                        setError('');
                      }}
                      className={`flex-1 py-2.5 px-3 text-sm font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        role === 'job_seeker'
                          ? 'bg-[#0a2240] text-white shadow-sm'
                          : 'text-slate-700 hover:text-[#0a2240]'
                      }`}
                    >
                      Job Seeker
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={role === 'employer'}
                      onClick={() => {
                        setRole('employer');
                        setError('');
                      }}
                      className={`flex-1 py-2.5 px-3 text-sm font-bold rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        role === 'employer'
                          ? 'bg-[#0a2240] text-white shadow-sm'
                          : 'text-slate-700 hover:text-[#0a2240]'
                      }`}
                    >
                      Employer
                    </button>
                  </div>
                )}

                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#0a2240]">
                  {activeMode === 'signin' && 'Sign in to your account'}
                  {activeMode === 'register' &&
                    `Create ${role === 'employer' ? 'an Employer' : 'a Job Seeker'} Account`}
                  {activeMode === 'forgot' && 'Forgot Password?'}
                  {activeMode === 'reset' && 'Reset Your Password'}
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                  {activeMode === 'signin' &&
                    'Use your email and password, Google account, or phone passkey.'}
                  {activeMode === 'register' &&
                    'Register with a valid email address. We will send a verification link.'}
                  {activeMode === 'forgot' &&
                    'Enter your registered email address to receive a genuine verification email to reset your password.'}
                  {activeMode === 'reset' &&
                    'Enter and confirm a strong new password for your account.'}
                </p>

                {error && (
                  <div
                    role="alert"
                    className="mt-4 p-3.5 rounded-lg bg-red-50 border border-red-300 flex items-start gap-2.5 text-sm text-red-900 leading-relaxed"
                  >
                    <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                {notice && (
                  <div
                    role="status"
                    className="mt-4 p-3.5 rounded-lg bg-emerald-50 border border-emerald-300 flex items-start gap-2.5 text-sm text-emerald-950 leading-relaxed"
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                    <span>{notice}</span>
                  </div>
                )}

                {/* Email verification status & resend action */}
                {activeMode === 'signin' && needsEmailConfirmFor && (
                  <div className="mt-4 p-3.5 rounded-lg bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="text-xs text-amber-950">
                      <p className="font-bold">Email verification pending</p>
                      <p className="mt-0.5">
                        Open the verification link sent to <strong>{needsEmailConfirmFor}</strong>.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={resendBusy}
                      onClick={handleResendVerification}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-md bg-amber-700 text-white text-xs font-bold hover:bg-amber-800 disabled:opacity-60 cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${resendBusy ? 'animate-spin' : ''}`} />
                      {resendBusy ? 'Sending...' : 'Resend Verify Email'}
                    </button>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                  {activeMode === 'register' && (
                    <div>
                      <label
                        htmlFor="auth-name"
                        className="block text-xs font-bold text-slate-800 mb-1.5"
                      >
                        {role === 'employer' ? 'Contact Full Name' : 'Full Name'}
                      </label>
                      <input
                        id="auth-name"
                        type="text"
                        required
                        autoComplete="name"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={role === 'employer' ? 'e.g. Sarah Nakato' : 'e.g. David Okello'}
                        className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
                      />
                    </div>
                  )}

                  {activeMode !== 'reset' && (
                    <div>
                      <label
                        htmlFor="auth-email"
                        className="block text-xs font-bold text-slate-800 mb-1.5"
                      >
                        Email Address
                      </label>
                      <input
                        id="auth-email"
                        type="email"
                        required
                        autoComplete={activeMode === 'signin' ? 'username webauthn' : 'email'}
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full h-11 px-3 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
                      />
                    </div>
                  )}

                  {(activeMode === 'signin' ||
                    activeMode === 'register' ||
                    activeMode === 'reset') && (
                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label
                          htmlFor="auth-password"
                          className="block text-xs font-bold text-slate-800"
                        >
                          {activeMode === 'reset' ? 'New Password' : 'Password'}
                        </label>
                        {activeMode === 'signin' && (
                          <button
                            type="button"
                            onClick={() => switchMode('forgot')}
                            className="text-xs font-bold text-[#1565d8] hover:text-[#0f52b6] hover:underline cursor-pointer"
                          >
                            Forgot Password?
                          </button>
                        )}
                      </div>
                      <div className="relative">
                        <input
                          id="auth-password"
                          type={showPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          autoComplete={
                            activeMode === 'signin' ? 'current-password' : 'new-password'
                          }
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder={
                            activeMode === 'signin'
                              ? 'Enter your password'
                              : 'Minimum 6 characters'
                          }
                          className="w-full h-11 pl-3 pr-11 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Hide password' : 'Show password'}
                          className="absolute right-0 top-0 h-11 w-11 inline-flex items-center justify-center text-slate-500 hover:text-[#0a2240] cursor-pointer"
                        >
                          {showPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {activeMode === 'reset' && (
                    <div>
                      <label
                        htmlFor="auth-confirm-password"
                        className="block text-xs font-bold text-slate-800 mb-1.5"
                      >
                        Confirm New Password
                      </label>
                      <div className="relative">
                        <input
                          id="auth-confirm-password"
                          type={showConfirmPassword ? 'text' : 'password'}
                          required
                          minLength={6}
                          autoComplete="new-password"
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Re-enter your new password"
                          className="w-full h-11 pl-3 pr-11 rounded-lg border border-slate-300 text-sm text-slate-900 focus:border-[#1565d8]"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((v) => !v)}
                          aria-label={
                            showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                          }
                          className="absolute right-0 top-0 h-11 w-11 inline-flex items-center justify-center text-slate-500 hover:text-[#0a2240] cursor-pointer"
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={anyBusy || Boolean(configError)}
                    className="w-full h-12 rounded-lg bg-[#1565d8] text-white text-sm font-bold hover:bg-[#0f52b6] disabled:opacity-60 transition-colors cursor-pointer inline-flex items-center justify-center gap-2 shadow-xs"
                  >
                    {busy && <Loader2 className="w-4 h-4 animate-spin" />}
                    {activeMode === 'signin' && (busy ? 'Signing In...' : 'Sign In with Email')}
                    {activeMode === 'register' && (busy ? 'Creating Account...' : 'Create Account')}
                    {activeMode === 'forgot' &&
                      (busy ? 'Sending Verification Email...' : 'Send Verification Email')}
                    {activeMode === 'reset' &&
                      (busy ? 'Saving New Password...' : 'Save New Password')}
                  </button>
                </form>

                {/* Alternative Sign-In Methods: Google OAuth & Phone Passkey */}
                {(activeMode === 'signin' || activeMode === 'register') && (
                  <div className="mt-6 space-y-3">
                    <div className="relative flex items-center">
                      <div className="flex-grow border-t border-slate-200" />
                      <span className="shrink-0 mx-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">
                        Or continue with
                      </span>
                      <div className="flex-grow border-t border-slate-200" />
                    </div>

                    <button
                      type="button"
                      disabled={anyBusy || Boolean(configError)}
                      onClick={handleGoogleSignIn}
                      className="w-full h-12 rounded-lg bg-white border-2 border-slate-300 text-[#0a2240] text-sm font-bold hover:bg-slate-50 hover:border-slate-400 disabled:opacity-60 transition-colors cursor-pointer inline-flex items-center justify-center gap-2.5 shadow-xs"
                    >
                      {googleBusy ? (
                        <Loader2 className="w-5 h-5 animate-spin text-[#1565d8]" />
                      ) : (
                        <GoogleLogo className="w-5 h-5" />
                      )}
                      {googleBusy ? 'Redirecting to Google...' : 'Continue with Google'}
                    </button>

                    {activeMode === 'signin' && (
                      <button
                        type="button"
                        disabled={anyBusy || Boolean(configError)}
                        onClick={handlePasskeySignIn}
                        className="w-full h-12 rounded-lg bg-[#0a2240] text-white text-sm font-bold hover:bg-[#11325c] disabled:opacity-60 transition-colors cursor-pointer inline-flex items-center justify-center gap-2.5 shadow-xs"
                      >
                        {passkeyBusy ? (
                          <Loader2 className="w-5 h-5 animate-spin" />
                        ) : (
                          <Fingerprint className="w-5 h-5" />
                        )}
                        {passkeyBusy ? 'Waiting for Passkey...' : 'Continue with Passkey'}
                      </button>
                    )}

                    {activeMode === 'signin' &&
                      passkeyCapability &&
                      !passkeyCapability.supported && (
                        <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-md px-3 py-2 flex items-start gap-2">
                          <KeyRound className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                          <span>{passkeyCapability.reason}</span>
                        </p>
                      )}
                  </div>
                )}

                {activeMode !== 'reset' && (
                  <div className="mt-6 pt-4 border-t border-slate-100 text-center text-sm text-slate-700 space-y-2">
                    {activeMode === 'forgot' ? (
                      <button
                        type="button"
                        onClick={() => switchMode('signin')}
                        className="inline-flex items-center gap-1.5 font-bold text-[#1565d8] hover:text-[#0f52b6] cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Back to Sign In
                      </button>
                    ) : (
                      <p>
                        {activeMode === 'signin'
                          ? 'New to PROMAX JOBS UGANDA?'
                          : 'Already have an account?'}{' '}
                        <button
                          type="button"
                          onClick={() =>
                            switchMode(activeMode === 'signin' ? 'register' : 'signin')
                          }
                          className="font-bold text-[#1565d8] hover:text-[#0f52b6] hover:underline cursor-pointer"
                        >
                          {activeMode === 'signin' ? 'Create Account' : 'Sign In'}
                        </button>
                      </p>
                    )}
                  </div>
                )}
              </>
            )}
        </div>
      </div>
    </div>
  );
}
