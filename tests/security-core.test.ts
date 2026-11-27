import { describe, it, expect } from 'vitest';
import { containsProfanity } from '@/lib/security/profanity';
import { generateOpToken, verifyOpToken } from '@/lib/security/op-token';
import { signDeviceId, verifySignedDeviceId } from '@/lib/security/client-cookie';
import { computeExpiresAt, isConfessExpired } from '@/lib/security/burn-logic';
import {
  createConfessSchema,
  createReplySchema,
  studentInputSchema,
  albumInputSchema,
  siteSettingsInputSchema,
} from '@/lib/validations/schemas';

describe('core security & validation utilities', () => {
  it('blocks profanity with punctuation and leetspeak while allowing clean Indonesian phrases', () => {
    expect(containsProfanity('Dasar a.n.j.i.n.g banget')).toBe(true);
    expect(containsProfanity('K0NT0L parah')).toBe(true);
    expect(containsProfanity('b4ngs4t lu')).toBe(true);
    expect(containsProfanity('Semangat ujian praktik besok teman-teman!')).toBe(false);
    expect(containsProfanity('Jangan lupa masuk kelas jam 7 ya, pantau terus')).toBe(false);
  });

  it('generates and verifies OP token hashes in constant time', () => {
    const { rawToken, tokenHash } = generateOpToken('unit-salt');
    expect(rawToken).toHaveLength(64);
    expect(tokenHash).toHaveLength(64);
    expect(verifyOpToken(rawToken, tokenHash, 'unit-salt')).toBe(true);
    expect(verifyOpToken('tampered-token', tokenHash, 'unit-salt')).toBe(false);
    expect(verifyOpToken(rawToken, 'short-invalid-hash', 'unit-salt')).toBe(false);
    expect(verifyOpToken('', tokenHash, 'unit-salt')).toBe(false);
  });

  it('signs and validates cz_cid device cookies and rejects tampered signatures', () => {
    const signed = signDeviceId('dev-123', 'cookie-secret');
    expect(verifySignedDeviceId(signed, 'cookie-secret')).toBe('dev-123');
    expect(verifySignedDeviceId(`${signed}x`, 'cookie-secret')).toBeNull();
    expect(verifySignedDeviceId('dev-123.bad', 'cookie-secret')).toBeNull();
    expect(verifySignedDeviceId('invalid-no-dot', 'cookie-secret')).toBeNull();
    expect(verifySignedDeviceId(undefined, 'cookie-secret')).toBeNull();
  });

  it('computes burn expiry and detects expired timestamps accurately', () => {
    const base = new Date('2026-11-27T00:00:00.000Z');
    expect(computeExpiresAt('none', base)).toBeNull();
    expect(computeExpiresAt('6h', base)?.toISOString()).toBe('2026-11-27T06:00:00.000Z');
    expect(computeExpiresAt('24h', base)?.toISOString()).toBe('2026-11-28T00:00:00.000Z');
    expect(isConfessExpired('2026-11-27T06:00:00.000Z', new Date('2026-11-27T06:00:00.000Z'))).toBe(true);
    expect(isConfessExpired('2026-11-27T06:00:00.000Z', new Date('2026-11-27T05:59:59.000Z'))).toBe(false);
    expect(isConfessExpired(null, base)).toBe(false);
  });

  it('validates confess bounds (to_name 1..50, message 3..400)', () => {
    expect(
      createConfessSchema.safeParse({
        to_name: 'Semua',
        message: 'Terima kasih tumpangan hotspotnya!',
        burn_duration: '24h',
        turnstile_token: 'tok-ok',
      }).success
    ).toBe(true);
    expect(
      createConfessSchema.safeParse({
        to_name: '',
        message: 'x'.repeat(401),
        burn_duration: 'none',
        turnstile_token: 'tok-ok',
      }).success
    ).toBe(false);
  });

  it('validates reply, student, album, and site settings schemas', () => {
    expect(
      createReplySchema.safeParse({
        message: 'Sama-sama bro!',
        turnstile_token: 'tok-ok',
      }).success
    ).toBe(true);
    expect(
      createReplySchema.safeParse({
        message: 'x'.repeat(251),
        turnstile_token: 'tok-ok',
      }).success
    ).toBe(false);

    expect(
      studentInputSchema.safeParse({
        absent_number: 12,
        full_name: 'Budi Santoso',
        nickname: 'Budi',
        role_title: 'Ketua Kelas',
        quote: 'Tetap semangat',
      }).success
    ).toBe(true);
    expect(
      studentInputSchema.safeParse({
        absent_number: 0,
        full_name: '',
        nickname: 'Budi',
      }).success
    ).toBe(false);

    expect(
      albumInputSchema.safeParse({
        title: 'Study Tour Bali',
        slug: 'study-tour-bali',
        category: 'acara',
        event_date: '2026-10-15',
      }).success
    ).toBe(true);
    expect(
      albumInputSchema.safeParse({
        title: 'Study Tour Bali',
        category: 'invalid-cat',
        event_date: '2026-10-15',
      }).success
    ).toBe(false);

    expect(
      siteSettingsInputSchema.safeParse({
        class_name: 'XII PPLG - RPL 1',
        edition_label: 'Cleverzie, edisi 2026/2027',
        tagline: 'Tiga tahun satu ruangan.',
        homeroom_teacher: 'Ibu Siti',
        core_committee_json: [{ role: 'Ketua Kelas', name: 'Budi' }],
        is_confess_open: true,
      }).success
    ).toBe(true);
  });
});
