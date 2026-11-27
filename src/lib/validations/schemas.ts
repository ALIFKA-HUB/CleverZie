import { z } from 'zod';

const optionalTrimmedString = (maxLength: number) =>
  z
    .string()
    .trim()
    .max(maxLength, `Maksimal ${maxLength} karakter.`)
    .optional()
    .nullable()
    .transform((val) => {
      if (val === undefined || val === null || val === '') return null;
      return val;
    });

const optionalDateString = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine(
    (val) => !val || /^\d{4}-\d{2}-\d{2}$/.test(val),
    'Format tanggal harus YYYY-MM-DD.'
  )
  .transform((val) => (val ? val : null));

const optionalLinkString = z
  .string()
  .trim()
  .max(200, 'Tautan maksimal 200 karakter.')
  .optional();

/**
 * Payload validation schema for creating a public confess post.
 */
export const createConfessSchema = z.object({
  to_name: z
    .string()
    .trim()
    .min(1, 'Nama tujuan wajib diisi.')
    .max(50, 'Nama tujuan maksimal 50 karakter.'),
  message: z
    .string()
    .trim()
    .min(3, 'Pesan minimal 3 karakter.')
    .max(400, 'Pesan maksimal 400 karakter.'),
  burn_duration: z.enum(['none', '6h', '24h']).default('none'),
  turnstile_token: z
    .string()
    .trim()
    .min(1, 'Verifikasi keamanan wajib diselesaikan.'),
});

/**
 * Payload validation schema for creating a confess reply.
 */
export const createReplySchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, 'Balasan tidak boleh kosong.')
    .max(250, 'Balasan maksimal 250 karakter.'),
  turnstile_token: z
    .string()
    .trim()
    .min(1, 'Verifikasi keamanan wajib diselesaikan.'),
  op_token: z
    .string()
    .trim()
    .min(1)
    .optional()
    .nullable(),
});

/**
 * Validation schema for student profile creation and updates in Admin.
 */
export const studentInputSchema = z.object({
  absent_number: z.coerce
    .number()
    .int('Nomor absen harus bilangan bulat.')
    .positive('Nomor absen harus lebih dari 0.')
    .max(999, 'Nomor absen maksimal 999.'),
  full_name: z
    .string()
    .trim()
    .min(1, 'Nama lengkap wajib diisi.')
    .max(100, 'Nama lengkap maksimal 100 karakter.'),
  nickname: z
    .string()
    .trim()
    .min(1, 'Nama panggilan wajib diisi.')
    .max(50, 'Nama panggilan maksimal 50 karakter.'),
  birth_date: optionalDateString,
  role_title: optionalTrimmedString(60),
  quote: optionalTrimmedString(300),
  social_links_json: z
    .object({
      instagram: optionalLinkString,
      tiktok: optionalLinkString,
      github: optionalLinkString,
      linkedin: optionalLinkString,
      x: optionalLinkString,
      website: optionalLinkString,
    })
    .optional()
    .default({}),
});

/**
 * Validation schema for gallery album creation and updates in Admin.
 */
export const albumInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Judul album wajib diisi.')
    .max(100, 'Judul album maksimal 100 karakter.'),
  slug: z
    .string()
    .trim()
    .min(1, 'Slug album wajib diisi.')
    .max(100, 'Slug album maksimal 100 karakter.')
    .regex(/^[a-z0-9-]+$/, 'Slug hanya boleh berisi huruf kecil, angka, dan tanda hubung.')
    .optional(),
  category: z.enum(['resmi', 'acara', 'random', 'aib']),
  event_date: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal acara harus berformat YYYY-MM-DD.'),
  description: optionalTrimmedString(500),
});

/**
 * Validation schema for site settings updates in Admin.
 */
export const siteSettingsInputSchema = z.object({
  class_name: z
    .string()
    .trim()
    .min(1, 'Nama kelas wajib diisi.')
    .max(80, 'Nama kelas maksimal 80 karakter.'),
  edition_label: z
    .string()
    .trim()
    .min(1, 'Label edisi wajib diisi.')
    .max(80, 'Label edisi maksimal 80 karakter.'),
  tagline: z
    .string()
    .trim()
    .min(1, 'Tagline wajib diisi.')
    .max(300, 'Tagline maksimal 300 karakter.'),
  homeroom_teacher: z
    .string()
    .trim()
    .min(1, 'Nama wali kelas wajib diisi.')
    .max(100, 'Nama wali kelas maksimal 100 karakter.'),
  instagram_url: optionalTrimmedString(200),
  core_committee_json: z
    .array(
      z.object({
        role: z
          .string()
          .trim()
          .min(1, 'Jabatan pengurus wajib diisi.')
          .max(50, 'Jabatan maksimal 50 karakter.'),
        name: z
          .string()
          .trim()
          .min(1, 'Nama pengurus wajib diisi.')
          .max(80, 'Nama pengurus maksimal 80 karakter.'),
      })
    )
    .default([]),
  is_confess_open: z.boolean(),
});

export type CreateConfessInput = z.infer<typeof createConfessSchema>;
export type CreateReplyInput = z.infer<typeof createReplySchema>;
export type StudentInput = z.infer<typeof studentInputSchema>;
export type AlbumInput = z.infer<typeof albumInputSchema>;
export type SiteSettingsInput = z.infer<typeof siteSettingsInputSchema>;
