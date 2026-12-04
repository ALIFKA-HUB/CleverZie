export type SocialPlatform = 'instagram' | 'tiktok' | 'github' | 'x' | 'website';

const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;
const DANGEROUS_SCHEME_REGEX = /^(javascript|data|vbscript|file):/i;
const EXPLICIT_SCHEME_REGEX = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//;
const HANDLE_REGEX = /^[A-Za-z0-9._-]{1,64}$/;

const SOCIAL_CANONICAL_PREFIX: Record<
  Exclude<SocialPlatform, 'website'>,
  string
> = {
  instagram: 'https://instagram.com/',
  tiktok: 'https://www.tiktok.com/@',
  github: 'https://github.com/',
  x: 'https://x.com/',
};

export function getSafeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function normalizeSocialUrl(
  raw: string | null | undefined,
  platform: SocialPlatform
): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (CONTROL_CHAR_REGEX.test(trimmed) || DANGEROUS_SCHEME_REGEX.test(trimmed)) {
    return null;
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return getSafeExternalUrl(trimmed);
  }

  if (EXPLICIT_SCHEME_REGEX.test(trimmed)) {
    return null;
  }

  const hasNoSpaces = !/\s/.test(trimmed);
  const looksLikeDomainPath =
    trimmed.includes('.') &&
    trimmed.includes('/') &&
    !trimmed.startsWith('@') &&
    hasNoSpaces;
  const looksLikeWebsite =
    platform === 'website' &&
    trimmed.includes('.') &&
    !trimmed.startsWith('@') &&
    hasNoSpaces;

  if (looksLikeDomainPath || looksLikeWebsite) {
    return getSafeExternalUrl(`https://${trimmed}`);
  }

  if (platform === 'website') {
    return null;
  }

  const handle = trimmed.replace(/^@/, '').replace(/\/+$/, '');
  if (!HANDLE_REGEX.test(handle)) {
    return null;
  }

  return `${SOCIAL_CANONICAL_PREFIX[platform]}${handle}`;
}
