import { createClient, SupabaseClient } from '@supabase/supabase-js';

export const DEFAULT_SUPABASE_URL = 'https://kmtdcwdtefvznlklkpfi.supabase.co';

// Public legacy anon key for this project. Safe for browser use when RLS is enabled.
// Environment variables may override this value during builds.
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImttdGRjd2R0ZWZ2em5sa2xrcGZpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc2OTYxMTMsImV4cCI6MjExMzI3MjExM30.grz4DVkrEv748dTPrTI_bqui-h420FzfuSEPtPReffQ';

function stripQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

/**
 * Normalizes a Supabase project URL down to its bare origin (e.g.
 * https://kmtdcwdtefvznlklkpfi.supabase.co), stripping any accidental trailing
 * slashes, /auth/v1, /rest/v1, /storage/v1, query strings, or hash fragments
 * that would cause @supabase/supabase-js to emit malformed URLs such as
 * /auth/v1/auth/v1/signup ("Invalid path specified in request URL").
 */
export function normalizeSupabaseUrl(raw: string): { url: string; error: string | null } {
  const cleaned = stripQuotes(raw);
  if (!cleaned) {
    return { url: DEFAULT_SUPABASE_URL, error: null };
  }
  if (cleaned.includes('MY_SUPABASE') || cleaned.includes('YOUR_PROJECT_REF')) {
    return { url: DEFAULT_SUPABASE_URL, error: null };
  }

  let candidate = cleaned;
  if (!/^https?:\/\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    const isLocalhost =
      parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocalhost)) {
      return {
        url: '',
        error: 'VITE_SUPABASE_URL must use https:// (for example https://kmtdcwdtefvznlklkpfi.supabase.co).',
      };
    }

    // Handle accidental dashboard URL paste like https://supabase.com/dashboard/project/<ref>
    if (parsed.hostname === 'supabase.com') {
      const match = parsed.pathname.match(/\/project\/([a-z0-9]+)/i);
      if (match?.[1]) {
        return { url: `https://${match[1]}.supabase.co`, error: null };
      }
      return {
        url: '',
        error:
          'VITE_SUPABASE_URL appears to be a Supabase dashboard link. Use your API URL: https://kmtdcwdtefvznlklkpfi.supabase.co',
      };
    }

    return { url: parsed.origin, error: null };
  } catch {
    return {
      url: '',
      error:
        'VITE_SUPABASE_URL is invalid. Use your bare Supabase project URL: https://kmtdcwdtefvznlklkpfi.supabase.co',
    };
  }
}

function normalizePublicKey(raw: string): string {
  return stripQuotes(raw);
}

function isServiceOrSecretKey(key: string): boolean {
  const lower = key.toLowerCase();
  if (lower.startsWith('sb_secret_') || lower.includes('service_role')) {
    return true;
  }
  // Check JWT payload role claim if key looks like a 3-part JWT (without exposing key contents)
  const parts = key.split('.');
  if (parts.length === 3) {
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      const decoded = JSON.parse(atob(base64)) as { role?: string };
      if (decoded.role === 'service_role') {
        return true;
      }
    } catch {
      // Non-JWT or unparseable segment; rely on string checks above
    }
  }
  return false;
}

const viteEnv = (import.meta as { env?: Record<string, string | undefined> }).env ?? {};
const rawEnvUrl = viteEnv.VITE_SUPABASE_URL || '';
const rawEnvKey =
  viteEnv.VITE_SUPABASE_PUBLISHABLE_KEY ||
  viteEnv.VITE_SUPABASE_ANON_KEY ||
  DEFAULT_SUPABASE_ANON_KEY;

const normalizedUrlResult = normalizeSupabaseUrl(rawEnvUrl);
const rawAnonKey = normalizePublicKey(rawEnvKey);

const hasPlaceholderKey =
  !rawAnonKey ||
  rawAnonKey.includes('MY_SUPABASE') ||
  rawAnonKey.includes('YOUR_SUPABASE') ||
  rawAnonKey.includes('YOUR_ANON');

const hasUnsafeKey = Boolean(rawAnonKey) && isServiceOrSecretKey(rawAnonKey);

export const supabaseUrl = normalizedUrlResult.url;

export const supabaseConfigError: string | null = normalizedUrlResult.error
  ? normalizedUrlResult.error
  : hasUnsafeKey
  ? 'A private Supabase secret/service_role key was detected in frontend configuration. Remove it immediately and use only the public publishable/anon key.'
  : hasPlaceholderKey
  ? 'Supabase publishable key is missing. Add VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY) in AI Studio Secrets for project https://kmtdcwdtefvznlklkpfi.supabase.co, then reload.'
  : null;

export const isSupabaseConfigured = !supabaseConfigError && Boolean(supabaseUrl && rawAnonKey);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error(
      supabaseConfigError ||
        'Supabase is not configured. Add VITE_SUPABASE_PUBLISHABLE_KEY (or VITE_SUPABASE_ANON_KEY) for https://kmtdcwdtefvznlklkpfi.supabase.co.'
    );
  }
  return supabase;
}

export const CV_STORAGE_BUCKET = 'candidate-cvs';

export interface CvUploadResult {
  fileName: string;
  storagePath: string;
  uploadedToCloud: boolean;
  notice?: string;
}

function generateUniqueFileToken(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '');
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
}

function getSafeCvExtension(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.pdf')) return '.pdf';
  if (lower.endsWith('.docx')) return '.docx';
  if (lower.endsWith('.doc')) return '.doc';
  return '.pdf';
}

export async function uploadCvToStorage(uid: string, file: File): Promise<CvUploadResult> {
  const client = requireSupabase();
  const cleanUid = uid.replace(/[^a-zA-Z0-9-]/g, '');
  if (!cleanUid) {
    return {
      fileName: file.name.slice(0, 180),
      storagePath: '',
      uploadedToCloud: false,
      notice: 'Invalid user identifier for CV upload.',
    };
  }

  const ext = getSafeCvExtension(file.name);
  const rawBase = file.name.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
  const uniqueName = `${rawBase ? `${rawBase}_` : 'cv_'}${generateUniqueFileToken()}${ext}`;
  const storagePath = `${cleanUid}/${uniqueName}`;

  const contentType =
    file.type ||
    (ext === '.pdf'
      ? 'application/pdf'
      : ext === '.docx'
      ? 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : 'application/msword');

  const { error } = await client.storage.from(CV_STORAGE_BUCKET).upload(storagePath, file, {
    contentType,
    upsert: false,
  });

  if (error) {
    return {
      fileName: file.name.slice(0, 180),
      storagePath: '',
      uploadedToCloud: false,
      notice: `CV upload failed (${error.message}). Ensure you are signed in, not suspended, and the private "${CV_STORAGE_BUCKET}" bucket policies allow uploading to your folder.`,
    };
  }

  return {
    fileName: uniqueName,
    storagePath,
    uploadedToCloud: true,
  };
}

export async function getCvSignedUrl(storagePath: string): Promise<string | null> {
  if (!storagePath || !supabase) return null;
  const trimmed = storagePath.trim();
  if (!trimmed || trimmed.includes('..') || trimmed.startsWith('/')) {
    return null;
  }
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  const { data, error } = await supabase.storage
    .from(CV_STORAGE_BUCKET)
    .createSignedUrl(trimmed, 300);
  if (error || !data?.signedUrl) {
    return null;
  }
  return data.signedUrl;
}
