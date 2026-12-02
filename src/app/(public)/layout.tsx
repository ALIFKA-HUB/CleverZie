import { PaperGrainOverlay } from '@/components/layout/PaperGrainOverlay';
import { PublicNavbar } from '@/components/layout/PublicNavbar';
import { PublicFooter } from '@/components/layout/PublicFooter';
import { SpiralSpine } from '@/components/scrapbook/SpiralSpine';
import { getSiteSettings } from '@/lib/public-data';

export default async function PublicLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();

  return (
    <div className="min-h-[100dvh] flex flex-col scrapbook-paper text-ink">
      <a href="#main-content" className="skip-link">
        Lewati ke konten utama
      </a>
      <PaperGrainOverlay />
      <PublicNavbar />
      <main id="main-content" className="flex-1 pb-24 md:pb-0">
        <SpiralSpine>{children}</SpiralSpine>
      </main>
      <PublicFooter
        editionLabel={settings.edition_label}
        instagramUrl={settings.instagram_url}
        hasStandInMedia={!settings.hero_image_url}
      />
    </div>
  );
}
