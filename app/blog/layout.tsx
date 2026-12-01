import type { Metadata } from "next";
import profile from "@/lib/profile.json";

export const metadata: Metadata = {
  title: "Blog & Artikel Terbaru",
  description: `Kumpulan blog, artikel, informasi, trivia, dan aktivitas ${profile.name_global} (${profile.name}) dalam Bahasa Indonesia.`,
  alternates: { canonical: "/blog" },
};

export default function BlogLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}