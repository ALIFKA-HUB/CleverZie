import { StageSplitHero } from '@/components/home/StageSplitHero';
import { StudentFilmstrip } from '@/components/home/StudentFilmstrip';
import { FeaturedAlbums } from '@/components/home/FeaturedAlbums';
import { ConfessBand } from '@/components/home/ConfessBand';
import { ColophonLedger } from '@/components/home/ColophonLedger';
import { getHomePageData } from '@/lib/public-data';

export default async function HomePage() {
  const {
    settings,
    studentCount,
    students,
    albumCount,
    albums,
    recentConfesses,
    burnCount,
  } = await getHomePageData();

  return (
    <>
      <StageSplitHero
        settings={settings}
        studentCount={studentCount}
        albumCount={albumCount}
      />
      <StudentFilmstrip students={students} totalCount={studentCount} />
      <FeaturedAlbums albums={albums} />
      <ConfessBand
        confesses={recentConfesses}
        burnCount={burnCount}
        isConfessOpen={settings.is_confess_open}
      />
      <ColophonLedger
        settings={settings}
        studentCount={studentCount}
        albumCount={albumCount}
      />
    </>
  );
}
