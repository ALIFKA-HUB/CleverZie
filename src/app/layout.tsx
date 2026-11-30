import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const bricolage = localFont({
  src: './fonts/bricolage-grotesque-latin-variable.woff2',
  weight: '400 800',
  variable: '--font-bricolage',
  display: 'swap',
});

const caveat = localFont({
  src: './fonts/caveat-latin-variable.woff2',
  weight: '400 700',
  variable: '--font-caveat',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

export const metadata: Metadata = {
  title: "Cleverzie '27 - Scrapbook Digital XII PPLG - RPL 1",
  description:
    'Scrapbook digital, direktori 34 siswa, galeri foto, dan mading confess kelas XII PPLG - RPL 1 angkatan 2026/2027.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${bricolage.variable} ${caveat.variable} ${plusJakarta.variable}`}
    >
      <body className="min-h-[100dvh] bg-paper text-ink font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
