import type { Student, StudentSocialLinks } from '@/types/database';
import { getSafeExternalUrl, normalizeSocialUrl } from '@/lib/url-safety';

export interface ResolvedStudentPhotos {
  formal: string | null;
  candid: string | null;
  hasDistinctCandid: boolean;
}

export function resolveStudentPhotos(
  formalUrl: string | null,
  candidUrl: string | null
): ResolvedStudentPhotos {
  const formal = formalUrl || null;
  const candid = candidUrl || formal;
  const hasDistinctCandid = Boolean(candidUrl && candidUrl !== formal);

  return {
    formal,
    candid,
    hasDistinctCandid,
  };
}

export function filterStudents(students: Student[], query: string): Student[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return students;

  return students.filter(
    (student) =>
      student.full_name.toLowerCase().includes(normalized) ||
      student.nickname.toLowerCase().includes(normalized)
  );
}

export function formatAbsentNumber(absentNumber: number): string {
  return `#${String(absentNumber).padStart(2, '0')}`;
}

export function formatBirthDate(birthDate: string | null): string | null {
  if (!birthDate) return null;
  const parsed = new Date(`${birthDate}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);
}

const SOCIAL_LABELS: Record<keyof StudentSocialLinks, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  github: 'GitHub',
  linkedin: 'LinkedIn',
  x: 'X',
  website: 'Website',
};

export function extractSafeSocialLinks(
  links: StudentSocialLinks | null | undefined
): Array<{ key: keyof StudentSocialLinks; label: string; url: string }> {
  if (!links) return [];
  const keys = Object.keys(SOCIAL_LABELS) as Array<keyof StudentSocialLinks>;
  const result: Array<{
    key: keyof StudentSocialLinks;
    label: string;
    url: string;
  }> = [];

  for (const key of keys) {
    const safeUrl =
      key === 'linkedin'
        ? getSafeExternalUrl(links[key])
        : normalizeSocialUrl(links[key], key);
    if (safeUrl) {
      result.push({
        key,
        label: SOCIAL_LABELS[key],
        url: safeUrl,
      });
    }
  }

  return result;
}
