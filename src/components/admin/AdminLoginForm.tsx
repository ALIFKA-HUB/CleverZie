'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { LockKey, SpinnerGap, WarningCircle } from '@phosphor-icons/react';
import { signInAdmin } from '@/actions/auth';

export function AdminLoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const result = await signInAdmin({ email, password });
      if (!result.ok) {
        setError(result.error ?? 'Gagal masuk ke dashboard admin.');
        setLoading(false);
        return;
      }

      router.push('/admin/siswa');
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk ke dashboard admin.'
      );
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error ? (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-[#B83822]/40 bg-[#FDF3F1] px-3.5 py-2.5 text-sm text-[#B83822]"
        >
          <WarningCircle size={18} weight="regular" className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      <div>
        <label
          htmlFor="admin-email"
          className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
        >
          Email Pengurus
        </label>
        <input
          id="admin-email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="admin@cleverzie.id"
          className="h-11 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
        />
      </div>

      <div>
        <label
          htmlFor="admin-password"
          className="mb-1.5 block text-sm font-medium text-[#1F1C1A]"
        >
          Kata Sandi
        </label>
        <input
          id="admin-password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Masukkan kata sandi"
          className="h-11 w-full rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] px-3 text-sm text-[#1F1C1A]"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[#B83822] px-4 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#992B18] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? (
          <>
            <SpinnerGap size={18} weight="regular" className="animate-spin" />
            <span>Memverifikasi...</span>
          </>
        ) : (
          <>
            <LockKey size={18} weight="regular" />
            <span>Masuk ke Dashboard</span>
          </>
        )}
      </button>
    </form>
  );
}
