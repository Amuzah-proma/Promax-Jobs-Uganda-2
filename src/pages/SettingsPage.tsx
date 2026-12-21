import { useCallback, useEffect, useState } from 'react';
import type { PasskeyListItem } from '@supabase/supabase-js';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Fingerprint,
  Loader2,
  Lock,
  LogOut,
  Pencil,
  RefreshCw,
  Save,
  Trash2,
} from 'lucide-react';
import { AppPage } from '../types';
import { useAuth } from '../context/AuthContext';
import { updateOwnUserAccount } from '../lib/db';
import { detectPasskeySupport, PasskeyCapability } from '../lib/passkeys';
import { formatDateShort } from '../lib/validators';
import { DistrictSelect } from '../components/DistrictSelect';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { AppIcon } from '../components/AppIcon';

interface SettingsPageProps {
  onNavigate: (page: AppPage) => void;
  onNotify: (type: 'success' | 'error' | 'info', text: string) => void;
}

const PREFS_KEY_PREFIX = 'promax_prefs_';

export function SettingsPage({ onNavigate, onNotify }: SettingsPageProps) {
  const {
    user,
    account,
    isAdmin,
    isSuspended,
    refreshAccountData,
    updatePassword,
    requestPasswordReset,
    resendVerificationEmail,
    registerPasskey,
    listPasskeys,
    renamePasskey,
    deletePasskey,
    logout,
  } = useAuth();

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('Kampala');
  const [savingAccount, setSavingAccount] = useState(false);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPw, setShowNewPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [updatingPassword, setUpdatingPassword] = useState(false);
  const [resendingVerify, setResendingVerify] = useState(false);

  // Passkey state
  const [passkeyCap, setPasskeyCap] = useState<PasskeyCapability | null>(null);
  const [passkeys, setPasskeys] = useState<PasskeyListItem[]>([]);
  const [loadingPasskeys, setLoadingPasskeys] = useState(false);
  const [passkeyError, setPasskeyError] = useState('');
  const [registeringPasskey, setRegisteringPasskey] = useState(false);
  const [editingPasskeyId, setEditingPasskeyId] = useState<string | null>(null);
  const [passkeyNameDraft, setPasskeyNameDraft] = useState('');
  const [confirmDeletePasskey, setConfirmDeletePasskey] = useState<PasskeyListItem | null>(null);

  const [emailAlerts, setEmailAlerts] = useState(true);
  const [lowBandwidth, setLowBandwidth] = useState(false);

  const loadPasskeys = useCallback(async () => {
    if (!user || isSuspended) return;
    setLoadingPasskeys(true);
    setPasskeyError('');
    try {
      const items = await listPasskeys();
      setPasskeys(items);
    } catch (err) {
      setPasskeyError(err instanceof Error ? err.message : 'Could not load registered passkeys.');
    } finally {
      setLoadingPasskeys(false);
    }
  }, [user, isSuspended, listPasskeys]);

  useEffect(() => {
    if (!user) return;
    setDisplayName(account?.displayName || user.displayName || '');
    setPhone(account?.phone || '');
    setLocation(account?.location || 'Kampala');
    try {
      const saved = window.localStorage.getItem(`${PREFS_KEY_PREFIX}${user.uid}`);
      if (saved) {
        const parsed = JSON.parse(saved) as { emailAlerts?: boolean; lowBandwidth?: boolean };
        if (typeof parsed.emailAlerts === 'boolean') setEmailAlerts(parsed.emailAlerts);
        if (typeof parsed.lowBandwidth === 'boolean') setLowBandwidth(parsed.lowBandwidth);
      }
    } catch {
      // ignore storage errors
    }
  }, [user, account]);

  useEffect(() => {
    let active = true;
    detectPasskeySupport().then((cap) => {
      if (active) setPasskeyCap(cap);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user && !isSuspended) {
      loadPasskeys();
    } else {
      setPasskeys([]);
    }
  }, [user, isSuspended, loadPasskeys]);

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <button
          type="button"
          onClick={() => onNavigate('auth-seeker')}
          aria-label="Sign in to access Settings"
          className="mx-auto block cursor-pointer transition-transform hover:scale-105"
        >
          <AppIcon name="settings" className="w-12 h-12 shadow-sm" decorative />
        </button>
        <h1 className="font-display text-2xl font-bold text-[#0a2240]">Account Settings</h1>
        <p className="text-sm text-slate-700">Sign in to manage your account, security, and preferences.</p>
        <button
          type="button"
          onClick={() => onNavigate('auth-seeker')}
          className="px-5 py-2.5 rounded-md bg-[#1565d8] text-white text-sm font-semibold hover:bg-[#0f52b6] cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSuspended) {
      onNotify('error', 'Your account is suspended and cannot be updated.');
      return;
    }
    setSavingAccount(true);
    try {
      await updateOwnUserAccount(user.uid, { displayName, phone, location });
      await refreshAccountData();
      onNotify('success', 'Account details updated.');
    } catch {
      onNotify('error', 'Could not update account details.');
    } finally {
      setSavingAccount(false);
    }
  };

  const handleSavePreferences = () => {
    try {
      window.localStorage.setItem(
        `${PREFS_KEY_PREFIX}${user.uid}`,
        JSON.stringify({ emailAlerts, lowBandwidth })
      );
      onNotify('success', 'Device preferences saved.');
    } catch {
      onNotify('error', 'Could not save preferences on this device.');
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      onNotify('error', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      onNotify('error', 'Passwords do not match.');
      return;
    }
    setUpdatingPassword(true);
    try {
      await updatePassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      setShowNewPw(false);
      setShowConfirmPw(false);
      onNotify('success', 'Password updated successfully.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not update password.');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const handleSendResetEmail = async () => {
    try {
      await requestPasswordReset(user.email);
      onNotify('success', 'Password reset verification email sent to your inbox.');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not send reset email.');
    }
  };

  const handleResendVerification = async () => {
    setResendingVerify(true);
    try {
      await resendVerificationEmail(user.email);
      onNotify('success', `Verification email sent to ${user.email}.`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not send verification email.');
    } finally {
      setResendingVerify(false);
    }
  };

  const handleRegisterPasskey = async () => {
    setPasskeyError('');
    setRegisteringPasskey(true);
    try {
      const created = await registerPasskey();
      const defaultName =
        /android/i.test(navigator.userAgent)
          ? 'Android Phone Passkey'
          : /iphone|ipad/i.test(navigator.userAgent)
          ? 'iPhone / iPad Passkey'
          : 'Browser Passkey';
      if (!created.friendly_name && created.id) {
        await renamePasskey(created.id, defaultName).catch(() => {});
      }
      onNotify('success', 'Passkey registered securely on your device.');
      await loadPasskeys();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not register passkey.';
      setPasskeyError(msg);
      onNotify('error', msg);
    } finally {
      setRegisteringPasskey(false);
    }
  };

  const handleRenamePasskey = async (passkeyId: string) => {
    const cleaned = passkeyNameDraft.trim();
    if (!cleaned) {
      setPasskeyError('Please enter a name for this passkey.');
      return;
    }
    setPasskeyError('');
    try {
      await renamePasskey(passkeyId, cleaned);
      setEditingPasskeyId(null);
      setPasskeyNameDraft('');
      onNotify('success', 'Passkey renamed.');
      await loadPasskeys();
    } catch (err) {
      setPasskeyError(err instanceof Error ? err.message : 'Could not rename passkey.');
    }
  };

  const handleDeletePasskey = async (passkeyId: string) => {
    setPasskeyError('');
    try {
      await deletePasskey(passkeyId);
      setConfirmDeletePasskey(null);
      onNotify('info', 'Passkey removed from your account.');
      await loadPasskeys();
    } catch (err) {
      setConfirmDeletePasskey(null);
      setPasskeyError(err instanceof Error ? err.message : 'Could not remove passkey.');
    }
  };

  const handleLogout = async () => {
    await logout();
    onNavigate('home');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onNavigate('home')}
          aria-label="Go to Home"
          className="shrink-0 cursor-pointer transition-transform hover:scale-105"
        >
          <AppIcon name="settings" className="w-11 h-11 shadow-sm" decorative />
        </button>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0a2240] tracking-tight">
            Settings & Account Security
          </h1>
          <p className="text-sm text-slate-700">
            Manage your account information, password, phone passkeys, and notification preferences.
          </p>
        </div>
      </div>

      {/* Account Overview */}
      <section className="bg-slate-50 border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-bold text-[#0a2240]">{user.email}</p>
          <p className="text-xs text-slate-700 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              Account role:{' '}
              <strong className="uppercase">
                {(isAdmin ? 'admin' : account?.role || 'job_seeker').replace('_', ' ')}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            {user.emailVerified ? (
              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Email verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 text-amber-800 font-semibold">
                <span>Email pending verification</span>
                <button
                  type="button"
                  disabled={resendingVerify}
                  onClick={handleResendVerification}
                  className="underline text-[#1565d8] hover:text-[#0f52b6] cursor-pointer disabled:opacity-60"
                >
                  {resendingVerify ? 'Sending...' : 'Resend verification email'}
                </button>
              </span>
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-white border border-red-300 text-red-700 text-sm font-semibold hover:bg-red-50 cursor-pointer shrink-0"
        >
          <LogOut className="w-4 h-4" />
          Sign Out
        </button>
      </section>

      {/* Account Details */}
      <form
        onSubmit={handleSaveAccount}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-xs"
      >
        <h2 className="font-display text-lg font-bold text-[#0a2240]">Account Details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Full Name / Display Name
            </label>
            <input
              id="set-name"
              type="text"
              required
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="set-phone" className="block text-xs font-semibold text-slate-700 mb-1">
              Phone Number (Uganda)
            </label>
            <input
              id="set-phone"
              type="tel"
              placeholder="+256 7XX XXX XXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="set-location" className="block text-xs font-semibold text-slate-700 mb-1">
              Preferred District
            </label>
            <DistrictSelect
              id="set-location"
              value={location}
              onChange={setLocation}
              className="w-full h-11 px-3 rounded-md border border-slate-300 text-sm bg-white text-slate-900"
            />
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={savingAccount || isSuspended}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-[#0a2240] text-white text-sm font-semibold hover:bg-[#11325c] disabled:opacity-60 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            {savingAccount ? 'Saving...' : 'Save Account Details'}
          </button>
        </div>
      </form>

      {/* Phone & Device Passkeys */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-[#0a2240] inline-flex items-center gap-2">
              <Fingerprint className="w-5 h-5 text-[#1565d8]" />
              Phone & Device Passkeys
            </h2>
            <p className="text-xs text-slate-600 max-w-xl leading-relaxed">
              Sign in faster using your phone&apos;s fingerprint, face unlock, device PIN, or Google
              Password Manager. Passkeys use WebAuthn hardware security—not SMS OTP codes.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loadingPasskeys}
              onClick={loadPasskeys}
              aria-label="Refresh passkeys"
              className="p-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-[#0a2240] cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${loadingPasskeys ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              disabled={
                registeringPasskey ||
                isSuspended ||
                !user.emailVerified ||
                Boolean(passkeyCap && !passkeyCap.supported)
              }
              onClick={handleRegisterPasskey}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#0a2240] text-white text-sm font-bold hover:bg-[#11325c] disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              {registeringPasskey ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Fingerprint className="w-4 h-4" />
              )}
              {registeringPasskey ? 'Registering...' : 'Register Passkey'}
            </button>
          </div>
        </div>

        {!user.emailVerified && (
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
            <span>
              <strong>Verify your email first:</strong> Passkey registration is only available for
              email-confirmed accounts.
            </span>
            <button
              type="button"
              disabled={resendingVerify}
              onClick={handleResendVerification}
              className="px-3 py-1.5 rounded-md bg-amber-700 text-white font-bold hover:bg-amber-800 cursor-pointer shrink-0 whitespace-nowrap"
            >
              {resendingVerify ? 'Sending...' : 'Send Verification Email'}
            </button>
          </div>
        )}

        {passkeyCap && !passkeyCap.supported && (
          <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-300 flex items-start gap-2.5 text-xs text-slate-800">
            <AlertCircle className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" />
            <span>{passkeyCap.reason}</span>
          </div>
        )}

        {passkeyError && (
          <div
            role="alert"
            className="p-3.5 rounded-lg bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-900 leading-relaxed"
          >
            <AlertCircle className="w-4 h-4 text-red-700 shrink-0 mt-0.5" />
            <span>{passkeyError}</span>
          </div>
        )}

        {loadingPasskeys ? (
          <div className="py-4 text-sm text-slate-600 inline-flex items-center gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading registered passkeys...
          </div>
        ) : passkeys.length === 0 ? (
          <div className="p-5 rounded-lg bg-slate-50 border border-dashed border-slate-300 text-center text-sm text-slate-600">
            No passkeys registered on this account yet.
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
            {passkeys.map((pk) => {
              const isEditing = editingPasskeyId === pk.id;
              return (
                <li
                  key={pk.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={passkeyNameDraft}
                          maxLength={120}
                          onChange={(e) => setPasskeyNameDraft(e.target.value)}
                          className="h-9 px-3 rounded-md border border-slate-300 text-sm flex-1 min-w-[180px]"
                          placeholder="Passkey name"
                        />
                        <button
                          type="button"
                          onClick={() => handleRenamePasskey(pk.id)}
                          className="px-3 py-1.5 rounded-md bg-[#1565d8] text-white text-xs font-bold hover:bg-[#0f52b6] cursor-pointer"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingPasskeyId(null);
                            setPasskeyNameDraft('');
                          }}
                          className="px-3 py-1.5 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <>
                        <p className="text-sm font-bold text-[#0a2240] truncate">
                          {pk.friendly_name || 'Registered Device Passkey'}
                        </p>
                        <p className="text-xs text-slate-600 mt-0.5">
                          Added {formatDateShort(pk.created_at)}
                          {pk.last_used_at
                            ? ` · Last used ${formatDateShort(pk.last_used_at)}`
                            : ' · Never used yet'}
                        </p>
                      </>
                    )}
                  </div>
                  {!isEditing && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingPasskeyId(pk.id);
                          setPasskeyNameDraft(pk.friendly_name || 'Registered Device Passkey');
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-slate-300 text-xs font-semibold text-[#0a2240] hover:border-[#1565d8] cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Rename
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeletePasskey(pk)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md border border-red-300 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Password & Security */}
      <form
        onSubmit={handlePasswordChange}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-xs"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#0a2240] inline-flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#1565d8]" />
            Password & Recovery
          </h2>
          <button
            type="button"
            onClick={handleSendResetEmail}
            className="text-xs font-bold text-[#1565d8] hover:underline cursor-pointer"
          >
            Send password reset email instead
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="set-new-pw" className="block text-xs font-semibold text-slate-700 mb-1">
              New Password
            </label>
            <div className="relative">
              <input
                id="set-new-pw"
                type={showNewPw ? 'text' : 'password'}
                minLength={6}
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full h-11 pl-3 pr-11 rounded-md border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowNewPw((v) => !v)}
                aria-label={showNewPw ? 'Hide new password' : 'Show new password'}
                className="absolute right-0 top-0 h-11 w-11 inline-flex items-center justify-center text-slate-500 hover:text-[#0a2240] cursor-pointer"
              >
                {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label htmlFor="set-confirm-pw" className="block text-xs font-semibold text-slate-700 mb-1">
              Confirm New Password
            </label>
            <div className="relative">
              <input
                id="set-confirm-pw"
                type={showConfirmPw ? 'text' : 'password'}
                minLength={6}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full h-11 pl-3 pr-11 rounded-md border border-slate-300 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPw((v) => !v)}
                aria-label={showConfirmPw ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-0 top-0 h-11 w-11 inline-flex items-center justify-center text-slate-500 hover:text-[#0a2240] cursor-pointer"
              >
                {showConfirmPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>
        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={updatingPassword || !newPassword || isSuspended}
            className="px-5 py-2.5 rounded-md bg-[#1565d8] text-white text-sm font-bold hover:bg-[#0f52b6] disabled:opacity-50 cursor-pointer"
          >
            {updatingPassword ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>

      {/* Local Device Preferences */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4 shadow-xs">
        <h2 className="font-display text-lg font-bold text-[#0a2240]">App Preferences</h2>
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={emailAlerts}
            onChange={(e) => setEmailAlerts(e.target.checked)}
            className="mt-1 w-4 h-4 accent-[#1565d8]"
          />
          <div>
            <p className="text-sm font-semibold text-[#0a2240]">Keep in-app alerts prioritized</p>
            <p className="text-xs text-slate-600">Stored locally on this device as your notification preference.</p>
          </div>
        </label>
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={lowBandwidth}
            onChange={(e) => setLowBandwidth(e.target.checked)}
            className="mt-1 w-4 h-4 accent-[#1565d8]"
          />
          <div>
            <p className="text-sm font-semibold text-[#0a2240]">Data-saver display mode</p>
            <p className="text-xs text-slate-600">Designed for slower mobile internet connections across Uganda.</p>
          </div>
        </label>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleSavePreferences}
            className="px-5 py-2.5 rounded-md bg-slate-100 hover:bg-slate-200 text-[#0a2240] text-sm font-semibold cursor-pointer"
          >
            Save Preferences
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(confirmDeletePasskey)}
        title="Remove this passkey?"
        message={
          confirmDeletePasskey
            ? `"${confirmDeletePasskey.friendly_name || 'Registered Device Passkey'}" will be removed and can no longer be used to sign in to your account.`
            : ''
        }
        confirmLabel="Remove Passkey"
        variant="danger"
        onConfirm={() => confirmDeletePasskey && handleDeletePasskey(confirmDeletePasskey.id)}
        onCancel={() => setConfirmDeletePasskey(null)}
      />
    </div>
  );
}
