'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChatTeardropText,
  House,
  Images,
  PencilSimpleLine,
  UsersThree,
} from '@phosphor-icons/react';

const NAV_ITEMS = [
  { href: '/', label: 'Beranda', icon: House },
  { href: '/siswa', label: 'Siswa', icon: UsersThree },
  { href: '/galeri', label: 'Galeri', icon: Images },
  { href: '/confess', label: 'Confess', icon: ChatTeardropText },
] as const;

function isRouteActive(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function PublicNavbar() {
  const pathname = usePathname() ?? '/';

  return (
    <>
      <header className="sticky top-0 z-30 h-16 bg-paper/95 backdrop-blur-md border-b border-hairline">
        <div className="max-w-[1360px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="font-serif text-xl sm:text-2xl text-ink border-b border-hairline pb-0.5 hover:border-accent transition-colors whitespace-nowrap"
          >
            Cleverzie &apos;27
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`h-11 inline-flex items-center text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                    active
                      ? 'border-accent text-ink'
                      : 'border-transparent text-ink-muted hover:text-ink'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <Link
              href="/confess?compose=1"
              className="h-11 px-4 rounded-lg bg-accent text-accent-ink hover:bg-accent-hover transition-colors inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap"
            >
              <PencilSimpleLine size={18} weight="regular" aria-hidden="true" />
              <span>Tulis Confess</span>
            </Link>
          </nav>

          <div className="md:hidden">
            <Link
              href="/confess?compose=1"
              className="h-11 px-3.5 rounded-lg bg-accent text-accent-ink hover:bg-accent-hover transition-colors inline-flex items-center gap-1.5 text-sm font-medium whitespace-nowrap"
            >
              <PencilSimpleLine size={16} weight="regular" aria-hidden="true" />
              <span>Tulis</span>
            </Link>
          </div>
        </div>
      </header>

      <nav
        aria-label="Navigasi seluler"
        className="md:hidden fixed bottom-0 inset-x-0 z-30 bg-surface/95 backdrop-blur-md border-t border-hairline"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 text-xs font-medium transition-colors ${
                  active ? 'text-accent' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Icon size={20} weight="regular" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
