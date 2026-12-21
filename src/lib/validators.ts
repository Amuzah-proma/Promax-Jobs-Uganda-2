import { BLUEPRINT_LIMITS } from '../types';

export function clampString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length >= 5 && trimmed.length <= BLUEPRINT_LIMITS.emailMaxLen && BLUEPRINT_LIMITS.emailPattern.test(trimmed);
}

export function isValidUrlOrEmpty(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.length > BLUEPRINT_LIMITS.cvExternalMaxLen) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function getSafeExternalUrl(url: string | undefined | null): string {
  const trimmed = (url || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export function getSafeMailtoHref(email: string | undefined | null): string {
  const trimmed = (email || '').trim();
  if (!trimmed || !isValidEmail(trimmed)) return '';
  return `mailto:${trimmed}`;
}

export function getSafeWhatsAppHref(phone: string | undefined | null): string {
  const raw = (phone || '').trim();
  if (!raw) return '';
  let digits = raw.replace(/\D/g, '');
  if (!digits) return '';
  // Normalize Ugandan local mobile format (e.g. 0743938194 -> 256743938194)
  if (digits.startsWith('0') && digits.length === 10) {
    digits = `256${digits.slice(1)}`;
  }
  if (digits.length < 7 || digits.length > 15) return '';
  return `https://wa.me/${digits}`;
}

export function slugifyCategory(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80);
}

export function isSafeDocumentId(id: string): boolean {
  return id.length >= 1 && id.length <= BLUEPRINT_LIMITS.idMaxLen && BLUEPRINT_LIMITS.idPattern.test(id);
}

export function formatSalary(min: number, max: number, currency: string, showSalary: boolean): string {
  if (!showSalary || (min === 0 && max === 0)) {
    return 'Salary not disclosed';
  }
  const fmt = new Intl.NumberFormat('en-UG', { maximumFractionDigits: 0 });
  if (min > 0 && max > min) {
    return `${currency} ${fmt.format(min)} – ${fmt.format(max)} / month`;
  }
  if (min > 0) {
    return `${currency} ${fmt.format(min)} / month`;
  }
  return `Up to ${currency} ${fmt.format(max)} / month`;
}

export function validateCvFile(file: File): string | null {
  const allowedExtensions = ['.pdf', '.doc', '.docx'];
  const lower = file.name.toLowerCase();
  const hasAllowedExt = allowedExtensions.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) {
    return 'Please choose a PDF, DOC, or DOCX file for your CV.';
  }
  const maxBytes = 5 * 1024 * 1024; // 5 MB
  if (file.size > maxBytes) {
    return 'CV file must be 5 MB or smaller.';
  }
  return null;
}

export function timestampMillis(dateStr: string | null | undefined): number {
  if (!dateStr) return 0;
  const parsed = new Date(dateStr).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function formatRelativeDate(dateLike: string | null | undefined): string {
  if (!dateLike) return 'Recently';
  const date = new Date(dateLike);
  if (Number.isNaN(date.getTime())) return 'Recently';
  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays} days ago`;
  return date.toLocaleDateString('en-UG', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function isUuid(value: string | null | undefined): boolean {
  if (!value) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.trim());
}

export function extractFileNameFromPath(storagePath: string | null | undefined): string {
  if (!storagePath) return '';
  const parts = storagePath.split('/');
  return parts[parts.length - 1] || storagePath;
}

export function formatDateShort(dateStr: string): string {
  if (!dateStr) return 'Open until filled';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-UG', { day: 'numeric', month: 'short', year: 'numeric' });
}
