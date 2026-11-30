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
      <header className="sticky top-0 z-30 h-16 bg-paper/90 backdrop-blur-md border-b border-dashed border-hairline">
        <div className="max-w-[1360px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="group inline-flex items-baseline gap-2.5 whitespace-nowrap"
          >
            <span className="font-serif italic text-2xl sm:text-[1.75rem] tracking-tight text-ink group-hover:text-accent transition-colors">
              Cleverzie &apos;27
            </span>
            <span className="hidden sm:inline font-hand text-xl text-accent -rotate-2 motion-reduce:transform-none">
              xii rpl 1
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-5"
          >
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3 py-1.5 rounded-sm text-sm transition-[background-color,color,transform] whitespace-nowrap ${
                    active
                      ? 'bg-[var(--highlight-swipe)] text-ink font-medium -rotate-1 motion-reduce:transform-none'
                      : 'text-ink-muted hover:text-ink hover:bg-subtle/70'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <Link
              href="/confess?compose=1"
              className="ml-2 h-9 px-4 rounded-sm border border-ink bg-surface text-ink shadow-[2px_2px_0_#1D1A17] hover:bg-[var(--sticky-yellow)] hover:translate-x-[1px] hover:translate-y-[1px] hover:shadow-[1px_1px_0_#1D1A17] transition-[background-color,transform,box-shadow] inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap"
            >
              <PencilSimpleLine size={15} weight="regular" aria-hidden="true" />
              <span>Tulis Confess</span>
            </Link>
          </nav>

          <div className="md:hidden">
            <Link
              href="/confess?compose=1"
              className="h-9 px-3.5 rounded-sm border border-ink bg-surface text-ink shadow-[2px_2px_0_#1D1A17] hover:bg-[var(--sticky-yellow)] transition-colors inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap"
            >
              <PencilSimpleLine size={14} weight="regular" aria-hidden="true" />
              <span>Tulis</span>
            </Link>
          </div>
        </div>
      </header>

      <nav
        aria-label="Navigasi seluler"
        className="md:hidden fixed bottom-3 inset-x-3 z-30 rounded-2xl bg-surface/95 backdrop-blur-md border border-hairline shadow-[0_12px_30px_rgba(45,34,22,0.18)]"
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
                <span
                  className={`px-2.5 py-0.5 rounded-sm transition-colors ${
                    active ? 'bg-[var(--highlight-swipe)] text-ink' : ''
                  }`}
                >
                  <Icon
                    size={18}
                    weight={active ? 'fill' : 'regular'}
                    aria-hidden="true"
                  />
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
