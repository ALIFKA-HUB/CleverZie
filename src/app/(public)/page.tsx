import { StageSplitHero } from '@/components/home/StageSplitHero';
import { ColophonLedger } from '@/components/home/ColophonLedger';
import { FeaturedAlbums } from '@/components/home/FeaturedAlbums';
import { ConfessBand } from '@/components/home/ConfessBand';
import { getHomePageData } from '@/lib/public-data';

export default async function HomePage() {
  const {
    settings,
    studentCount,
    albumCount,
    albums,
    recentConfesses,
    burnCount,
  } = await getHomePageData();

  return (
    <>
      <StageSplitHero settings={settings} />
      <ColophonLedger
        settings={settings}
        studentCount={studentCount}
        albumCount={albumCount}
      />
      <FeaturedAlbums albums={albums} />
      <ConfessBand
        confesses={recentConfesses}
        burnCount={burnCount}
        isConfessOpen={settings.is_confess_open}
      />
    </>
  );
}
