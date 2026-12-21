export interface PasskeyCapability {
  supported: boolean;
  platformAuthenticatorAvailable: boolean;
  reason?: string;
}

/**
 * Checks whether the current browser/device supports WebAuthn passkeys
 * (e.g. Android biometrics, device PIN, or Google Password Manager).
 */
export async function detectPasskeySupport(): Promise<PasskeyCapability> {
  if (typeof window === 'undefined') {
    return {
      supported: false,
      platformAuthenticatorAvailable: false,
      reason: 'Passkeys require a supported browser on your phone or computer.',
    };
  }

  if (!window.isSecureContext) {
    return {
      supported: false,
      platformAuthenticatorAvailable: false,
      reason:
        'Passkeys require a secure HTTPS connection. Open Promax Jobs Uganda over HTTPS to use passkeys.',
    };
  }

  if (
    typeof window.PublicKeyCredential === 'undefined' ||
    typeof navigator === 'undefined' ||
    !navigator.credentials ||
    typeof navigator.credentials.create !== 'function' ||
    typeof navigator.credentials.get !== 'function'
  ) {
    return {
      supported: false,
      platformAuthenticatorAvailable: false,
      reason:
        'Your current browser does not support passkeys. Please use an up-to-date Chrome, Safari, Edge, or Android browser, or sign in with your email and password or Google.',
    };
  }

  let platformAvailable = false;
  try {
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      platformAvailable =
        await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
  } catch {
    platformAvailable = false;
  }

  return {
    supported: true,
    platformAuthenticatorAvailable: platformAvailable,
  };
}

/**
 * Converts Supabase / WebAuthn passkey errors into clear, actionable messages.
 */
export function formatPasskeyError(err: unknown): string {
  const rawMessage = err instanceof Error ? err.message : String(err || '');
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const lower = `${code} ${rawMessage}`.toLowerCase();

  if (
    lower.includes('error_ceremony_aborted') ||
    lower.includes('aborterror') ||
    lower.includes('cancelled') ||
    lower.includes('canceled')
  ) {
    return 'Passkey prompt was cancelled. Tap the button again when you are ready.';
  }

  if (lower.includes('webauthn_challenge_expired') || lower.includes('challenge expired')) {
    return 'The passkey request expired before it was completed. Please try again.';
  }

  if (
    lower.includes('not enabled') ||
    lower.includes('feature_disabled') ||
    lower.includes('404') ||
    lower.includes('passkey_disabled') ||
    lower.includes('not found')
  ) {
    return 'Passkeys are not yet enabled in your Supabase Auth project settings. Enable Passkeys/WebAuthn in Supabase Dashboard → Authentication → Providers/Settings and confirm your relying party domain matches this app URL.';
  }

  if (lower.includes('rp id') || lower.includes('relying party') || lower.includes('domain')) {
    return 'Passkey domain configuration mismatch. Ensure your Supabase WebAuthn Relying Party ID / domain matches the deployed Promax Jobs Uganda hostname.';
  }

  if (
    lower.includes('securityerror') ||
    lower.includes('notallowederror') && lower.includes('feature') ||
    lower.includes('publickey-credentials')
  ) {
    return 'Passkeys may be blocked inside an embedded preview frame or restricted browser context. Open this app directly in a full HTTPS browser tab (such as Chrome on Android), or sign in with email and password or Google.';
  }

  if (lower.includes('invalidstateerror') || lower.includes('already registered')) {
    return 'A passkey for this account is already registered on this device.';
  }

  if (lower.includes('notallowederror')) {
    return 'No passkey was selected or device authentication was declined. Please try again, or use email and password or Google.';
  }

  if (lower.includes('failed to fetch') || lower.includes('networkerror')) {
    return 'Network error reaching Supabase. Check your internet connection and try again.';
  }

  return rawMessage || 'Could not complete passkey authentication. Please try email and password or Google.';
}
