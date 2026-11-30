import { SpiralSpine } from '@/components/scrapbook/SpiralSpine';
import { ClassQuoteNote } from '@/components/scrapbook/ClassQuoteNote';
import {
  StageSplitHero,
  type HeroCollagePhoto,
} from '@/components/home/StageSplitHero';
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

  const collagePhotos: HeroCollagePhoto[] = albums
    .filter((album) => Boolean(album.cover_photo_url))
    .slice(0, 2)
    .map((album) => ({
      url: album.cover_photo_url as string,
      caption: album.title,
    }));

  return (
    <SpiralSpine>
      <StageSplitHero
        settings={settings}
        studentCount={studentCount}
        albumCount={albumCount}
        collagePhotos={collagePhotos}
      />
      <StudentFilmstrip
        students={students}
        totalCount={studentCount}
        footerSlot={<ClassQuoteNote students={students} />}
      />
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
    </SpiralSpine>
  );
}
