const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function toPersianDigits(input: string | number): string {
  return String(input).replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] ?? d);
}

export function formatToman(amount: number, withUnit = true): string {
  const safe = Math.round(Number.isFinite(amount) ? amount : 0);
  const formatted = Math.abs(safe).toLocaleString('en-US');
  const signed = safe < 0 ? `−${formatted}` : formatted;
  const fa = toPersianDigits(signed.replace(/,/g, '٬'));
  return withUnit ? `${fa} تومان` : fa;
}

export function formatNumberFa(value: number): string {
  const safe = Math.round(Number.isFinite(value) ? value : 0);
  return toPersianDigits(safe.toLocaleString('en-US').replace(/,/g, '٬'));
}

export function formatJalaliDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  } catch {
    return toPersianDigits(date.toLocaleDateString('fa-IR'));
  }
}

export function formatJalaliDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    const d = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
    const t = new Intl.DateTimeFormat('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).format(date);
    return `${d} - ساعت ${t}`;
  } catch {
    return toPersianDigits(date.toLocaleString('fa-IR'));
  }
}

export function formatShortJalaliDay(isoDateKey: string): string {
  const date = new Date(`${isoDateKey}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDateKey;
  try {
    return new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
      month: 'numeric',
      day: 'numeric',
    }).format(date);
  } catch {
    return isoDateKey;
  }
}

export function sanitizeImageUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  // Allow safe relative paths
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  // Allow standard web image URLs only (block javascript:, data:, vbscript:)
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return '';
  } catch {
    return '';
  }
}

export function normalizeSearchText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u200c/g, ' ');
}
