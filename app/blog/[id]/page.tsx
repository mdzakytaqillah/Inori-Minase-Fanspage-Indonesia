import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import profile from "@/lib/profile.json";
import { getAllBlogs, getBlogById, stripHtml } from "@/lib/blogHelper";
import { getSiteUrl } from "@/lib/siteConfig";
import EmbedRenderer from "../EmbedRenderer";
import ShareButton from "../ShareButton";

const SITE_URL = getSiteUrl();

export async function generateStaticParams() {
  return getAllBlogs().map((post) => ({ id: String(post.id) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const post = getBlogById(id);

  if (!post) {
    return { title: "Artikel Tidak Ditemukan" };
  }

  const cleanDesc = stripHtml(post.description, 160);

  return {
    title: post.title,
    description: cleanDesc,
    keywords: [
      ...post.category,
      profile.name_global,
      profile.name,
      profile.nickname_romanized,
    ],
    alternates: {
      canonical: `/blog/${post.id}`,
    },
    openGraph: {
      type: "article",
      locale: "id_ID",
      url: `${SITE_URL}/blog/${post.id}`,
      title: post.title,
      description: cleanDesc,
      publishedTime: post.date,
      tags: post.category,
      images: post.image ? [{ url: post.image }] : undefined,
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const numericId = Number(id);

  if (!Number.isInteger(numericId) || numericId <= 0) {
    notFound();
  }

  const allBlogs = getAllBlogs();
  const currentIndex = allBlogs.findIndex((p) => p.id === numericId);

  if (currentIndex === -1) {
    notFound();
  }

  const post = allBlogs[currentIndex];
  const newerPost = currentIndex > 0 ? allBlogs[currentIndex - 1] : null;
  const olderPost =
    currentIndex < allBlogs.length - 1 ? allBlogs[currentIndex + 1] : null;

  const formattedDate = new Date(post.date).toLocaleDateString("id-ID", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // JSON-LD BlogPosting
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: stripHtml(post.description, 200),
    datePublished: post.date,
    inLanguage: "id-ID",
    articleSection: post.category.join(", "),
    url: `${SITE_URL}/blog/${post.id}`,
    author: {
      "@type": "Organization",
      name: `${profile.name_global} Fanspage Indonesia`,
    },
    about: {
      "@type": "Person",
      name: profile.name_global,
      alternateName: profile.name,
    },
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* Breadcrumb & Tombol Kembali */}
      <div className="flex items-center justify-between">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-800"
        >
          &larr; Kembali ke Daftar Blog
        </Link>
        <ShareButton blogId={post.id} title={post.title} />
      </div>

      {/* Konten Utama Artikel */}
      <article className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-2 mb-3">
          {post.category.map((cat) => (
            <Link
              key={cat}
              href={`/blog?category=${encodeURIComponent(cat)}`}
              className="px-2.5 py-0.5 bg-blue-50 text-blue-600 hover:bg-blue-100 text-xs font-bold uppercase rounded"
            >
              {cat}
            </Link>
          ))}
        </div>

        <h1 className="text-2xl md:text-3xl font-extrabold text-gray-800 mb-2 leading-snug">
          {post.title}
        </h1>

        <time dateTime={post.date} className="text-sm text-gray-400 block mb-6">
          {formattedDate}
        </time>

        <div
          className="prose prose-sm md:prose-base prose-blue text-gray-700 max-w-none leading-relaxed text-justify space-y-3"
          dangerouslySetInnerHTML={{ __html: post.description }}
        />

        {post.embed && post.embed.source && (
          <div className="mt-8 p-4 bg-slate-50 rounded-xl border border-slate-100">
            <h2 className="text-xs font-bold text-gray-500 mb-3 uppercase tracking-wider">
              Media Terlampir
            </h2>
            <EmbedRenderer embed={post.embed} />
          </div>
        )}
      </article>

      {/* Navigasi Artikel Sebelumnya & Berikutnya */}
      <nav className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {newerPost ? (
          <Link
            href={`/blog/${newerPost.id}`}
            className="bg-white p-4 rounded-xl border border-gray-100 hover:border-blue-300 transition-colors"
          >
            <span className="text-[11px] font-bold uppercase text-gray-400 block mb-1">
              &larr; Artikel Lebih Baru
            </span>
            <span className="font-bold text-sm text-gray-800 line-clamp-1">
              {newerPost.title}
            </span>
          </Link>
        ) : (
          <div />
        )}

        {olderPost && (
          <Link
            href={`/blog/${olderPost.id}`}
            className="bg-white p-4 rounded-xl border border-gray-100 hover:border-blue-300 transition-colors sm:text-right"
          >
            <span className="text-[11px] font-bold uppercase text-gray-400 block mb-1">
              Artikel Sebelumnya &rarr;
            </span>
            <span className="font-bold text-sm text-gray-800 line-clamp-1">
              {olderPost.title}
            </span>
          </Link>
        )}
      </nav>
    </div>
  );
}