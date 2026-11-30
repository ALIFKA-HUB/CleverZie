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
      <header className="sticky top-0 z-30 h-16 bg-paper border-b border-dashed border-hairline">
        <div className="max-w-[1360px] mx-auto h-full px-4 sm:px-6 lg:px-10 flex items-center justify-between gap-4">
          <Link
            href="/"
            aria-label="Beranda Cleverzie '27"
            className="group inline-flex items-baseline gap-2.5 whitespace-nowrap"
          >
            <span className="font-display font-bold text-xl sm:text-2xl tracking-[-0.02em] text-ink group-hover:text-accent transition-colors">
              Cleverzie &apos;27
            </span>
            <span className="hidden sm:inline font-hand text-xl text-accent -rotate-2 motion-reduce:transform-none">
              xii rpl 1
            </span>
          </Link>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-4"
          >
            {NAV_ITEMS.map((item) => {
              const active = isRouteActive(pathname, item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3 py-1.5 rounded-sm text-sm font-medium transition-[background-color,color,transform] whitespace-nowrap ${
                    active
                      ? 'bg-[var(--color-highlight)] text-ink -rotate-1 motion-reduce:transform-none'
                      : 'text-ink-muted hover:text-ink hover:bg-subtle/75'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <Link
              href="/confess?compose=1"
              className="btn-quiet-zine ml-2 !min-h-[40px] !px-4"
            >
              <PencilSimpleLine size={16} weight="regular" aria-hidden="true" />
              <span>Tulis Confess</span>
            </Link>
          </nav>

          <div className="md:hidden">
            <Link
              href="/confess?compose=1"
              className="btn-quiet-zine !min-h-[40px] !px-3.5"
            >
              <PencilSimpleLine size={15} weight="regular" aria-hidden="true" />
              <span>Tulis</span>
            </Link>
          </div>
        </div>
      </header>

      <nav
        aria-label="Navigasi seluler"
        className="md:hidden fixed bottom-3 inset-x-3 z-30 rounded-2xl bg-surface border border-hairline dock-shadow"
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
                <span
                  className={`px-2.5 py-0.5 rounded-sm transition-colors ${
                    active ? 'bg-[var(--color-highlight)] text-ink' : ''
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
