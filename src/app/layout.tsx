import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';

const instrumentSerif = localFont({
  src: [
    {
      path: './fonts/instrument-serif-latin-regular.woff2',
      weight: '400',
      style: 'normal',
    },
    {
      path: './fonts/instrument-serif-latin-italic.woff2',
      weight: '400',
      style: 'italic',
    },
  ],
  variable: '--font-instrument-serif',
  display: 'swap',
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: "Cleverzie '27 - Arsip Digital XII PPLG - RPL 1",
  description:
    'Digital Yearbook, Galeri Foto, dan Confess Hub kelas XII PPLG - RPL 1 angkatan 2026/2027.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${instrumentSerif.variable} ${plusJakarta.variable} ${jetbrainsMono.variable}`}
    >
      <body className="min-h-[100dvh] bg-paper text-ink font-sans antialiased selection:bg-accent selection:text-accent-ink">
        {children}
      </body>
    </html>
  );
}
