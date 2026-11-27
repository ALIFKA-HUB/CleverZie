'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowSquareOut,
  ChatTeardropText,
  Images,
  List,
  SignOut,
  SlidersHorizontal,
  Users,
  X,
} from '@phosphor-icons/react';
import { signOutAdmin } from '@/actions/auth';

interface AdminSidebarProps {
  adminEmail?: string;
}

const NAV_ITEMS = [
  { href: '/admin/siswa', label: 'Siswa', icon: Users },
  { href: '/admin/galeri', label: 'Galeri & Album', icon: Images },
  { href: '/admin/confess', label: 'Moderasi Confess', icon: ChatTeardropText },
  { href: '/admin/settings', label: 'Pengaturan Web', icon: SlidersHorizontal },
] as const;

export function AdminSidebar({ adminEmail }: AdminSidebarProps) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isRouteActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const navContent = (
    <div className="flex h-full flex-col justify-between">
      <div>
        <div className="border-b border-[#E5E2DC] px-5 py-5">
          <Link
            href="/admin/siswa"
            onClick={() => setMobileOpen(false)}
            className="block text-lg font-semibold tracking-tight text-[#1F1C1A]"
          >
            Cleverzie Admin
          </Link>
          <p className="mt-1 text-xs text-[#5C554F]">
            Panel pengurus arsip kelas
          </p>
        </div>

        <nav className="space-y-1 px-3 py-4" aria-label="Menu admin">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isRouteActive(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#B83822] text-[#FAF7F2]'
                    : 'text-[#1F1C1A] hover:bg-[#F8F7F5]'
                }`}
              >
                <Icon size={18} weight="regular" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-[#E5E2DC] px-3 py-4">
        {adminEmail ? (
          <p className="truncate px-3 text-xs text-[#5C554F]" title={adminEmail}>
            {adminEmail}
          </p>
        ) : null}

        <Link
          href="/"
          className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-medium text-[#1F1C1A] transition-colors hover:bg-[#F8F7F5]"
        >
          <ArrowSquareOut size={18} weight="regular" aria-hidden="true" />
          <span>Lihat Web Publik</span>
        </Link>

        <form action={signOutAdmin}>
          <button
            type="submit"
            className="flex h-10 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-sm font-medium text-[#B83822] transition-colors hover:bg-[#FDF3F1]"
          >
            <SignOut size={18} weight="regular" aria-hidden="true" />
            <span>Keluar</span>
          </button>
        </form>
      </div>
    </div>
  );

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-[#E5E2DC] bg-[#FFFFFF] px-4 lg:hidden">
        <Link
          href="/admin/siswa"
          className="text-base font-semibold text-[#1F1C1A]"
        >
          Cleverzie Admin
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label={mobileOpen ? 'Tutup menu admin' : 'Buka menu admin'}
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E5E2DC] bg-[#FFFFFF] text-[#1F1C1A] transition-colors hover:bg-[#F8F7F5]"
        >
          {mobileOpen ? (
            <X size={20} weight="regular" aria-hidden="true" />
          ) : (
            <List size={20} weight="regular" aria-hidden="true" />
          )}
        </button>
      </header>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <button
            type="button"
            aria-label="Tutup latar belakang menu"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-[#1F1C1A]/40"
          />
          <aside className="relative z-50 w-72 max-w-[85vw] border-r border-[#E5E2DC] bg-[#FFFFFF]">
            {navContent}
          </aside>
        </div>
      ) : null}

      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-[100dvh] lg:w-64 lg:shrink-0 lg:flex-col lg:border-r lg:border-[#E5E2DC] lg:bg-[#FFFFFF]">
        {navContent}
      </aside>
    </>
  );
}
