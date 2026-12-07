export function sanitizeHref(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('tel:') ||
    trimmed.startsWith('mailto:')
  ) {
    return trimmed;
  }
  return '';
}

export function sanitizeImageSrc(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) return trimmed;
  if (trimmed.startsWith('http://res.cloudinary.com/')) {
    return `https://${trimmed.slice('http://'.length)}`;
  }
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) {
    return trimmed;
  }
  if (/^data:image\/(png|jpeg|jpg|webp);base64,/.test(trimmed)) {
    return trimmed;
  }
  return '';
}

export function appendCacheBuster(url: string, token: string | number): string {
  if (!url || url.startsWith('data:') || url.startsWith('blob:')) return url;
  try {
    const parsed = new URL(url, typeof window !== 'undefined' ? window.location.origin : 'https://localhost');
    parsed.searchParams.set('cb', String(token));
    return url.startsWith('/') ? `${parsed.pathname}${parsed.search}` : parsed.toString();
  } catch {
    const sep = url.includes('?') ? '&' : '?';
    return `${url}${sep}cb=${encodeURIComponent(String(token))}`;
  }
}

export function sanitizeMapEmbedUrl(url: string | undefined | null): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'www.google.com' ||
        parsed.hostname === 'maps.google.com' ||
        parsed.hostname === 'google.com')
    ) {
      return parsed.toString();
    }
  } catch {
    return '';
  }
  return '';
}

export function formatPhoneForTel(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

export function formatWhatsAppUrl(whatsappNumber: string, text?: string): string {
  const digits = whatsappNumber.replace(/\D/g, '') || '923027246428';
  const base = `https://wa.me/${digits}`;
  if (!text) return base;
  return `${base}?text=${encodeURIComponent(text)}`;
}
