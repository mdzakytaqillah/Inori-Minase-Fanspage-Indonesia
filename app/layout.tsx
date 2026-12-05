import type { Metadata } from "next";
import Link from "next/link";
import Navigation from "./navigation";
import { ReactNode } from "react";
import profile from "@/lib/profile.json";
import { getSiteUrl } from "@/lib/siteConfig";
import "./globals.css";

const SITE_URL = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    template: `%s | ${profile.name_global} Fanspage Indonesia`,
    default: `${profile.name_global} Fanspage Indonesia – Profil, Daftar Karakter Anime, Diskografi & Konser`,
  },
  description: `Ensiklopedia dan portal penggemar ${profile.name_global} (${profile.name} / ${profile.nickname_romanized}) berbahasa Indonesia. Berisi profil lengkap, perjalanan karir, daftar karakter anime (Seiyuu), diskografi lagu, arsip konser LIVE, dan blog.`,
  keywords: [
    profile.name,
    profile.nickname,
    profile.name_global,
    profile.name_romanized,
    profile.nickname_romanized,
    "Inori Minase Indonesia",
    "Inori Minase Fanspage",
    "Daftar Karakter Inori Minase",
    "Diskografi Inori Minase",
    "Ensiklopedia Seiyuu",
    "Voice Actress",
    "Seiyuu",
    "Penyanyi Jepang",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    url: SITE_URL,
    siteName: `${profile.name_global} Fanspage Indonesia`,
    title: `${profile.name_global} Fanspage Indonesia`,
    description: `Ensiklopedia penggemar ${profile.name_global} (${profile.name}) berbahasa Indonesia: profil, daftar peran anime, diskografi, konser LIVE, dan blog.`,
  },
  twitter: {
    card: "summary_large_image",
    title: `${profile.name_global} Fanspage Indonesia`,
    description: `Portal ensiklopedia ${profile.name_global} (${profile.name}) berbahasa Indonesia.`,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  verification: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
  ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
  : undefined,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <body className="flex h-screen overflow-hidden font-sans">
        <Navigation />

        {/* AREA KONTEN UTAMA */}
        <div className="flex-1 flex flex-col h-screen overflow-hidden">
          <header className="flex-none h-16 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-b border-gray-200 dark:border-slate-800 flex items-center px-6 z-40">
            <Link
              href="/"
              className="text-xl font-bold text-blue-600 tracking-tight hover:opacity-80 transition-opacity"
            >
              {profile.name_global} Fanspage Indonesia
            </Link>
          </header>

          <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-28 md:pb-8">
            <div className="max-w-6xl mx-auto">{children}</div>
          </main>
        </div>
      </body>
    </html>
  );
}