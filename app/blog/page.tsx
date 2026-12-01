import Link from "next/link";
import { getAllBlogs, getCategoryCounts } from "@/lib/blogHelper";
import ShareButton from "./ShareButton";

interface BlogPageProps {
  searchParams: Promise<{
    category?: string;
    page?: string;
    limit?: string;
  }>;
}

export default async function BlogPage({ searchParams }: BlogPageProps) {
  const params = await searchParams;
  const allBlogs = getAllBlogs();
  const categories = getCategoryCounts(allBlogs);

  const activeCategory = params.category || "ALL";
  const itemsPerPage = [5, 10, 15, 20].includes(Number(params.limit))
    ? Number(params.limit)
    : 5;

  // Filter berdasarkan kategori
  const filteredBlogs =
    activeCategory === "ALL"
      ? allBlogs
      : allBlogs.filter((post) =>
          post.category.some(
            (cat) => cat.toLowerCase() === activeCategory.toLowerCase(),
          ),
        );

  const totalPages = Math.max(1, Math.ceil(filteredBlogs.length / itemsPerPage));
  const currentPage = Math.min(
    Math.max(1, Number(params.page) || 1),
    totalPages,
  );
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentBlogs = filteredBlogs.slice(startIndex, startIndex + itemsPerPage);

  // Helper pembuat URL query
  const buildUrl = (opts: { category?: string; page?: number; limit?: number }) => {
    const q = new URLSearchParams();
    const cat = opts.category ?? activeCategory;
    const pg = opts.page ?? currentPage;
    const lim = opts.limit ?? itemsPerPage;

    if (cat && cat !== "ALL") q.set("category", cat);
    if (pg > 1) q.set("page", String(pg));
    if (lim !== 5) q.set("limit", String(lim));

    const str = q.toString();
    return str ? `/blog?${str}` : "/blog";
  };

  const renderPagination = () => (
    <div className="flex flex-wrap justify-between items-center gap-3 bg-white p-3 md:p-4 rounded-xl shadow-sm border border-gray-100 my-4">
      <span className="text-sm text-gray-500">
        Hal <span className="font-bold text-gray-800">{currentPage}</span> /{" "}
        {totalPages} ({filteredBlogs.length} artikel)
      </span>
      <div className="flex gap-2">
        <Link
          href={buildUrl({ page: 1 })}
          aria-disabled={currentPage === 1}
          className={`px-2.5 py-1.5 text-sm border rounded ${
            currentPage === 1
              ? "pointer-events-none opacity-40 bg-slate-50 text-gray-400"
              : "bg-slate-50 text-gray-700 hover:bg-slate-100"
          }`}
        >
          «
        </Link>
        <Link
          href={buildUrl({ page: Math.max(1, currentPage - 1) })}
          aria-disabled={currentPage === 1}
          className={`px-3 py-1.5 text-sm border rounded ${
            currentPage === 1
              ? "pointer-events-none opacity-40 bg-slate-50 text-gray-400"
              : "bg-slate-50 text-gray-700 hover:bg-slate-100"
          }`}
        >
          Prev
        </Link>
        <Link
          href={buildUrl({ page: Math.min(totalPages, currentPage + 1) })}
          aria-disabled={currentPage === totalPages}
          className={`px-3 py-1.5 text-sm rounded ${
            currentPage === totalPages
              ? "pointer-events-none opacity-40 bg-blue-400 text-white"
              : "bg-blue-600 text-white hover:bg-blue-700"
          }`}
        >
          Next
        </Link>
        <Link
          href={buildUrl({ page: totalPages })}
          aria-disabled={currentPage === totalPages}
          className={`px-2.5 py-1.5 text-sm rounded ${
            currentPage === totalPages
              ? "pointer-events-none opacity-40 bg-blue-400 text-white"
              : "bg-blue-600 text-white hover:bg-blue-700"
          }`}
        >
          »
        </Link>
      </div>
    </div>
  );

  return (
    <div>
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end border-b pb-4 mb-5 gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
            Blog & Artikel
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Blog, trivia konser, dan pembaruan terbaru seputar Inori Minase.
          </p>
        </div>

        {/* Pilihan Jumlah Item per Halaman */}
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <span>Tampilkan:</span>
          {[5, 10, 15, 20].map((num) => (
            <Link
              key={num}
              href={buildUrl({ limit: num, page: 1 })}
              className={`px-2.5 py-1 rounded border font-semibold transition-colors ${
                itemsPerPage === num
                  ? "bg-blue-600 text-white border-blue-600"
                  : "bg-white text-gray-600 border-gray-200 hover:bg-slate-50"
              }`}
            >
              {num}
            </Link>
          ))}
        </div>
      </div>

      {/* FILTER KATEGORI */}
      <div className="flex flex-wrap gap-2 mb-5">
        <Link
          href={buildUrl({ category: "ALL", page: 1 })}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
            activeCategory === "ALL"
              ? "bg-blue-600 text-white shadow-sm"
              : "bg-white text-gray-600 border border-gray-200 hover:bg-blue-50 hover:text-blue-600"
          }`}
        >
          Semua ({allBlogs.length})
        </Link>

        {categories.map((cat) => {
          const isSelected =
            activeCategory.toLowerCase() === cat.name.toLowerCase();
          return (
            <Link
              key={cat.name}
              href={buildUrl({ category: cat.name, page: 1 })}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                isSelected
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-white text-gray-600 border border-gray-200 hover:bg-blue-50 hover:text-blue-600"
              }`}
            >
              {cat.name} ({cat.count})
            </Link>
          );
        })}
      </div>

      {renderPagination()}

      {/* DAFTAR ARTIKEL */}
      {currentBlogs.length === 0 ? (
        <div className="bg-white p-10 rounded-xl border border-gray-100 text-center text-gray-500">
          Belum ada artikel pada kategori <strong>{activeCategory}</strong>.
        </div>
      ) : (
        <div className="grid gap-4">
          {currentBlogs.map((post) => (
            <article
              key={post.id}
              className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 hover:border-blue-200 transition-colors flex flex-col"
            >
              <div className="flex flex-wrap items-center gap-2 mb-2">
                {post.category.map((cat) => (
                  <Link
                    key={cat}
                    href={buildUrl({ category: cat, page: 1 })}
                    className="px-2 py-0.5 bg-blue-50 hover:bg-blue-100 text-blue-600 text-[10px] font-bold uppercase rounded transition-colors"
                  >
                    {cat}
                  </Link>
                ))}
                <time
                  dateTime={post.date}
                  className="text-xs text-gray-400 ml-auto"
                >
                  {new Date(post.date).toLocaleDateString("id-ID", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </time>
              </div>

              <h2 className="text-xl font-bold text-gray-800 mb-2">
                <Link
                  href={`/blog/${post.id}`}
                  className="hover:text-blue-600 transition-colors"
                >
                  {post.title}
                </Link>
              </h2>

              <div
                className="text-gray-600 text-sm line-clamp-3 mb-4 pointer-events-none"
                dangerouslySetInnerHTML={{ __html: post.description }}
              />

              <div className="mt-auto pt-3 border-t border-gray-50 flex items-center justify-between">
                <Link
                  href={`/blog/${post.id}`}
                  className="text-sm font-semibold text-blue-600 hover:text-blue-800"
                >
                  Baca Selengkapnya &rarr;
                </Link>
                <ShareButton blogId={post.id} title={post.title} />
              </div>
            </article>
          ))}
        </div>
      )}

      {renderPagination()}
    </div>
  );
}