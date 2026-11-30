'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ArrowUpRight,
  ChatTeardropText,
  House,
  Images,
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
      <header className="sticky top-0 z-30 h-16 bg-paper/80 backdrop-blur-xl border-b border-hairline/70">
        <div className="max-w-[1360px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="group inline-flex items-baseline gap-2.5 whitespace-nowrap"
          >
            <span className="font-serif italic text-2xl sm:text-[1.7rem] tracking-tight text-ink group-hover:text-accent transition-colors">
              Cleverzie &apos;27
            </span>
            <span className="hidden sm:inline font-mono text-[11px] uppercase tracking-[0.2em] text-ink-muted">
              RPL 1
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-8"
          >
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`relative h-10 inline-flex items-center text-sm transition-colors whitespace-nowrap ${
                    active
                      ? 'text-ink font-medium'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  <span>{item.label}</span>
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-accent"
                    />
                  )}
                </Link>
              );
            })}

            <Link
              href="/confess?compose=1"
              className="h-9 px-4 rounded-full border border-hairline bg-surface/70 text-ink/90 hover:border-ink/60 hover:text-ink transition-colors inline-flex items-center gap-1.5 text-xs font-medium tracking-wide whitespace-nowrap"
            >
              <span>Tulis Confess</span>
              <ArrowUpRight size={14} weight="regular" aria-hidden="true" />
            </Link>
          </nav>

          <div className="md:hidden">
            <Link
              href="/confess?compose=1"
              className="h-9 px-3.5 rounded-full border border-hairline bg-surface/80 text-ink hover:border-ink/60 transition-colors inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap"
            >
              <span>Tulis</span>
              <ArrowUpRight size={13} weight="regular" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </header>

      <nav
        aria-label="Navigasi seluler"
        className="md:hidden fixed bottom-3 inset-x-3 z-30 rounded-2xl bg-surface/90 backdrop-blur-xl border border-hairline/90 shadow-[0_14px_40px_rgba(0,0,0,0.6)]"
      >
        <div className="grid grid-cols-4 h-15">
          {NAV_ITEMS.map((item) => {
            const active = isRouteActive(pathname, item.href);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors ${
                  active ? 'text-accent' : 'text-ink-muted hover:text-ink'
                }`}
              >
                <Icon
                  size={19}
                  weight={active ? 'fill' : 'regular'}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
