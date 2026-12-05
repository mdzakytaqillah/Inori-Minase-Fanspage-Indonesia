import type { Metadata } from "next";
import profile from "@/lib/profile.json";
import { getSiteUrl } from "@/lib/siteConfig";

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  title: "Riwayat Konser LIVE (LIVE Concerts)",
  description: `Arsip lengkap riwayat konser LIVE ${profile.name_global} (${profile.name}), meliputi jadwal, lokasi venue, daftar setlist lagu, serta rilisan Blu-ray dan audio.`,
  alternates: {
    canonical: "/discography/live",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: `${SITE_URL}/discography/live`,
    title: `Riwayat Konser LIVE | ${profile.name_global} Fanspage Indonesia`,
    description: `Daftar lengkap konser LIVE ${profile.name_global} (${profile.name}), setlist lagu, jadwal, dan rilisan Blu-ray.`,
  },
};

export default function LiveHistoryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Riwayat Konser LIVE ${profile.name_global}`,
    url: `${SITE_URL}/discography/live`,
    inLanguage: "id-ID",
    description: `Arsip lengkap konser dan tur LIVE ${profile.name_global} (${profile.name}) beserta daftar setlist lagu.`,
    about: {
      "@type": "Person",
      name: profile.name_global,
      alternateName: [profile.name, profile.nickname_romanized],
    },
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