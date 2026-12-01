import rawBlogs from "@/lib/blog.json";

export interface BlogEmbed {
  type: string;
  source: string;
}

export interface BlogPost {
  id: number;
  title: string;
  date: string;
  description: string;
  image?: string;
  category: string[];
  embed?: BlogEmbed;
}

type RawBlogPost = Omit<BlogPost, "id"> & { id?: number | string };

export function stripHtml(html: string, maxLength = 160): string {
  const plain = html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength - 3).trim()}...`;
}

export function getAllBlogs(): BlogPost[] {
  const items = rawBlogs as RawBlogPost[];

  // Cek apakah semua item sudah memiliki ID angka valid
  const hasAllNumericIds = items.every(
    (item) => typeof item.id === "number" && !Number.isNaN(item.id)
  );

  if (hasAllNumericIds) {
    return (items as BlogPost[]).sort((a, b) => b.id - a.id);
  }

  // Fallback otomatis jika ada item yang belum dimigrasi: urutkan terlama -> terbaru
  const oldestFirst = [...items].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  return oldestFirst
    .map((post, idx) => ({
      ...post,
      id: typeof post.id === "number" ? post.id : idx + 1,
      category: Array.isArray(post.category) ? post.category : [],
    }))
    .sort((a, b) => b.id - a.id);
}

export function getBlogById(id: string | number): BlogPost | undefined {
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId <= 0) return undefined;
  return getAllBlogs().find((post) => post.id === numId);
}

export function getCategoryCounts(
  blogs: BlogPost[]
): { name: string; count: number }[] {
  const map = new Map<string, number>();
  blogs.forEach((post) => {
    post.category.forEach((cat) => {
      const clean = cat.trim();
      if (clean) map.set(clean, (map.get(clean) || 0) + 1);
    });
  });

  return Array.from(map.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}