import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import fs from "fs";
import path from "path";

interface BlogPostItem {
  id: number;
  title: string;
  date: string;
  description: string;
  image: string;
  category: string[];
  embed: {
    type: string;
    source: string;
  };
}

interface TrackItem {
  title: string;
  lyricist: string[];
  composer: string[];
  arranger: string[];
  note: string;
}

interface DiscButtonItem {
  text: string;
  href: string;
}

interface DiscEntry {
  id: string;
  title: string;
  numbering: string;
  stock_number: string;
  release_date: string;
  image_path: string;
  description: string;
  trackList: TrackItem[];
  additional: string;
  buttons: DiscButtonItem[];
}

interface DiscographyFile {
  single: DiscEntry[];
  album: DiscEntry[];
}

const BLOG_PATH = path.join(process.cwd(), "lib", "blog.json");
const DISCO_PATH = path.join(process.cwd(), "lib", "discography.json");

function isDevMode() {
  return process.env.NODE_ENV === "development";
}

function forbiddenResponse() {
  return NextResponse.json(
    { error: "Hanya tersedia pada local development server." },
    { status: 403 },
  );
}

function readJsonFile<T>(filePath: string): T {
  return JSON.parse(fs.readFileSync(filePath, "utf-8")) as T;
}

function isPrimitive(val: unknown): boolean {
  return (
    val === null ||
    val === undefined ||
    typeof val === "string" ||
    typeof val === "number" ||
    typeof val === "boolean"
  );
}

function formatJsonCompactArrays(
  value: unknown,
  indent = 2,
  level = 0,
): string {
  if (isPrimitive(value)) {
    return value === undefined ? "null" : JSON.stringify(value);
  }

  const currentIndent = " ".repeat(indent * level);
  const nextIndent = " ".repeat(indent * (level + 1));

  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";

    // Jika seluruh isi array adalah nilai primitif (misal category, lyricist, composer, arranger), tulis 1 baris
    if (value.every(isPrimitive)) {
      const inlineItems = value.map((item) =>
        item === undefined ? "null" : JSON.stringify(item),
      );
      return `[${inlineItems.join(", ")}]`;
    }

    // Jika berisi object/nested array, pecah per baris seperti JSON.stringify(..., null, 2)
    const blockItems = value.map(
      (item) =>
        `${nextIndent}${formatJsonCompactArrays(item, indent, level + 1)}`,
    );
    return `[\n${blockItems.join(",\n")}\n${currentIndent}]`;
  }

  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).filter(
      ([, v]) => v !== undefined,
    );
    if (entries.length === 0) return "{}";

    const lines = entries.map(
      ([k, v]) =>
        `${nextIndent}${JSON.stringify(k)}: ${formatJsonCompactArrays(v, indent, level + 1)}`,
    );
    return `{\n${lines.join(",\n")}\n${currentIndent}}`;
  }

  return JSON.stringify(value);
}

function writeJsonFile<T>(filePath: string, data: T): void {
  const formatted = `${formatJsonCompactArrays(data, 2)}\n`;
  fs.writeFileSync(filePath, formatted, "utf-8");
}

function getNowWibIso(): string {
  return new Date(Date.now() + 7 * 60 * 60 * 1000)
    .toISOString()
    .replace(/\.\d{3}Z$/, "+07:00");
}

// ==========================================
// GET: AMBIL SEMUA DATA BLOG & DISCOGRAPHY
// ==========================================
export async function GET() {
  if (!isDevMode()) return forbiddenResponse();

  try {
    const blogs = readJsonFile<BlogPostItem[]>(BLOG_PATH);
    const discography = readJsonFile<DiscographyFile>(DISCO_PATH);
    return NextResponse.json({ blogs, discography });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal membaca data." },
      { status: 500 },
    );
  }
}

// ==========================================
// POST: TAMBAH BLOG / DISCOGRAPHY BARU
// ==========================================
export async function POST(req: Request) {
  if (!isDevMode()) return forbiddenResponse();

  try {
    const body = await req.json();

    if (body.target === "blog") {
      const blogs = readJsonFile<BlogPostItem[]>(BLOG_PATH);
      const maxId = blogs.reduce(
        (max, item) => Math.max(max, Number(item.id) || 0),
        0,
      );

      const newPost: BlogPostItem = {
        id: maxId + 1,
        title: String(body.title || "").trim(),
        date: body.date ? String(body.date).trim() : getNowWibIso(),
        description: String(body.description || ""),
        image: String(body.image || "").trim(),
        category:
          Array.isArray(body.category) && body.category.length > 0
            ? body.category
            : ["Info"],
        embed: {
          type: String(body.embedType || "").trim(),
          source: String(body.embedSource || "").trim(),
        },
      };

      blogs.unshift(newPost);
      writeJsonFile(BLOG_PATH, blogs);
      revalidatePath("/blog");
      revalidatePath(`/blog/${newPost.id}`);
      revalidatePath("/sitemap.xml");

      return NextResponse.json({ success: true, data: newPost });
    }

    if (body.target === "discography") {
      const disco = readJsonFile<DiscographyFile>(DISCO_PATH);
      const bucket: "single" | "album" =
        body.discType === "album" ? "album" : "single";

      const newDisc: DiscEntry = {
        id: String(body.id || "").trim() || String(Date.now()),
        title: String(body.title || "").trim(),
        numbering: String(body.numbering || "").trim(),
        stock_number: String(body.stock_number || "").trim(),
        release_date: String(body.release_date || "").trim(),
        image_path: String(body.image_path || "").trim(),
        description: String(body.description || ""),
        trackList: Array.isArray(body.trackList) ? body.trackList : [],
        additional: String(body.additional || ""),
        buttons: Array.isArray(body.buttons) ? body.buttons : [],
      };

      disco[bucket].unshift(newDisc);
      writeJsonFile(DISCO_PATH, disco);
      revalidatePath("/discography");

      return NextResponse.json({ success: true, data: newDisc });
    }

    return NextResponse.json({ error: "Target tidak valid." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menyimpan data." },
      { status: 500 },
    );
  }
}

// ==========================================
// PUT: EDIT BLOG / DISCOGRAPHY YANG SUDAH ADA
// ==========================================
export async function PUT(req: Request) {
  if (!isDevMode()) return forbiddenResponse();

  try {
    const body = await req.json();

    if (body.target === "blog") {
      const targetId = Number(body.id);
      if (!Number.isInteger(targetId) || targetId <= 0) {
        return NextResponse.json(
          { error: "ID blog tidak valid." },
          { status: 400 },
        );
      }

      const blogs = readJsonFile<BlogPostItem[]>(BLOG_PATH);
      const idx = blogs.findIndex((item) => Number(item.id) === targetId);
      if (idx === -1) {
        return NextResponse.json(
          { error: `Artikel dengan ID #${targetId} tidak ditemukan.` },
          { status: 404 },
        );
      }

      const existing = blogs[idx];
      const updatedPost: BlogPostItem = {
        id: targetId,
        title: String(body.title || "").trim(),
        date: body.date ? String(body.date).trim() : existing.date,
        description: String(body.description || ""),
        image: String(body.image ?? existing.image ?? "").trim(),
        category:
          Array.isArray(body.category) && body.category.length > 0
            ? body.category
            : ["Info"],
        embed: {
          type: String(body.embedType || "").trim(),
          source: String(body.embedSource || "").trim(),
        },
      };

      blogs[idx] = updatedPost;
      writeJsonFile(BLOG_PATH, blogs);
      revalidatePath("/blog");
      revalidatePath(`/blog/${targetId}`);
      revalidatePath("/sitemap.xml");

      return NextResponse.json({ success: true, data: updatedPost });
    }

    if (body.target === "discography") {
      const disco = readJsonFile<DiscographyFile>(DISCO_PATH);
      const originalBucket: "single" | "album" =
        body.originalDiscType === "album" ? "album" : "single";
      const targetBucket: "single" | "album" =
        body.discType === "album" ? "album" : "single";
      const originalId = String(body.originalId || "").trim();

      const idx = disco[originalBucket].findIndex((d) => d.id === originalId);
      if (idx === -1) {
        return NextResponse.json(
          { error: `Rilisan ID "${originalId}" tidak ditemukan.` },
          { status: 404 },
        );
      }

      const updatedDisc: DiscEntry = {
        id: String(body.id || "").trim() || originalId,
        title: String(body.title || "").trim(),
        numbering: String(body.numbering || "").trim(),
        stock_number: String(body.stock_number || "").trim(),
        release_date: String(body.release_date || "").trim(),
        image_path: String(body.image_path || "").trim(),
        description: String(body.description || ""),
        trackList: Array.isArray(body.trackList) ? body.trackList : [],
        additional: String(body.additional || ""),
        buttons: Array.isArray(body.buttons) ? body.buttons : [],
      };

      if (originalBucket === targetBucket) {
        disco[originalBucket][idx] = updatedDisc;
      } else {
        // Jika tipe berubah (misal Single -> Album), pindahkan ke array tujuan
        disco[originalBucket].splice(idx, 1);
        disco[targetBucket].unshift(updatedDisc);
      }

      writeJsonFile(DISCO_PATH, disco);
      revalidatePath("/discography");

      return NextResponse.json({ success: true, data: updatedDisc });
    }

    return NextResponse.json({ error: "Target tidak valid." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal memperbarui data." },
      { status: 500 },
    );
  }
}

// ==========================================
// DELETE: HAPUS BLOG / DISCOGRAPHY
// ==========================================
export async function DELETE(req: Request) {
  if (!isDevMode()) return forbiddenResponse();

  try {
    const body = await req.json();

    if (body.target === "blog") {
      const targetId = Number(body.id);
      const blogs = readJsonFile<BlogPostItem[]>(BLOG_PATH);
      const nextBlogs = blogs.filter((item) => Number(item.id) !== targetId);

      if (nextBlogs.length === blogs.length) {
        return NextResponse.json(
          { error: `Artikel ID #${targetId} tidak ditemukan.` },
          { status: 404 },
        );
      }

      writeJsonFile(BLOG_PATH, nextBlogs);
      revalidatePath("/blog");
      revalidatePath(`/blog/${targetId}`);
      revalidatePath("/sitemap.xml");

      return NextResponse.json({ success: true });
    }

    if (body.target === "discography") {
      const disco = readJsonFile<DiscographyFile>(DISCO_PATH);
      const bucket: "single" | "album" =
        body.discType === "album" ? "album" : "single";
      const targetId = String(body.id || "").trim();

      const beforeLen = disco[bucket].length;
      disco[bucket] = disco[bucket].filter((d) => d.id !== targetId);

      if (disco[bucket].length === beforeLen) {
        return NextResponse.json(
          { error: `Rilisan ID "${targetId}" tidak ditemukan.` },
          { status: 404 },
        );
      }

      writeJsonFile(DISCO_PATH, disco);
      revalidatePath("/discography");

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: "Target tidak valid." }, { status: 400 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Gagal menghapus data." },
      { status: 500 },
    );
  }
}