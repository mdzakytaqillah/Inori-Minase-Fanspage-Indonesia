import type { Metadata } from "next";
import discography from "@/lib/discography.json";
import profile from "@/lib/profile.json";

export const metadata: Metadata = {
  title: "Diskografi",
  description: `Daftar lengkap diskografi ${profile.name_global} (${profile.name}): seluruh rilisan album, single, daftar lagu (tracklist), kredit komposer, pengaransemen & penulis lirik, serta riwayat konser LIVE.`,
  alternates: { canonical: "/discography" },
};

export default function DiscographyLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const allReleases = [
    ...discography.album.map((d) => ({ ...d, releaseType: "AlbumRelease" })),
    ...discography.single.map((d) => ({ ...d, releaseType: "SingleRelease" })),
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Diskografi Lengkap ${profile.name_global}`,
    numberOfItems: allReleases.length,
    itemListElement: allReleases.map((disc, idx) => ({
      "@type": "ListItem",
      position: idx + 1,
      item: {
        "@type": "MusicAlbum",
        name: disc.title,
        albumReleaseType: disc.releaseType,
        datePublished: disc.release_date,
        image: disc.image_path || undefined,
        byArtist: {
          "@type": "Person",
          name: profile.name_global,
        },
        numTracks: disc.trackList.length,
        track: disc.trackList.map((t, tIdx) => ({
          "@type": "MusicRecording",
          position: tIdx + 1,
          name: t.title,
        })),
      },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {children}
    </>
  );
}