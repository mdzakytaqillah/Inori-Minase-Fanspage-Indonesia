"use server";
import { put, head } from "@vercel/blob";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import fs from "fs";
import path from "path";

export interface CachedAnime {
  mal_id: number;
  title: string;
  status: string;
  season: string | null;
  year: number | null;
  start_date: string | null;
  end_date: string | null;
  image_url: string;
  genres: Array<{ name: string }>;
}

export interface ScrapedVoiceRole {
  anime: { mal_id: number; title: string; image_url: string };
  character: {
    mal_id: number;
    name: string;
    image_url: string;
    favorites: number;
  };
  role: string;
}

export interface ScrapedPerson {
  mal_id: number;
  name: string;
  image_url: string;
  favorites: number;
  voices: ScrapedVoiceRole[];
}

export interface TopSeiyuu {
  mal_id: number;
  name: string;
  image_url: string;
  character_count: number;
  favorites: number;
}

export interface TopSeiyuuDB {
  min_characters: number;
  target_total: number;
  updated_at: string | null;
  data: TopSeiyuu[];
}

const DEFAULT_TOP_SEIYUU_DB: TopSeiyuuDB = {
  min_characters: 4,
  target_total: 50,
  updated_at: null,
  data: [],
};

// ==========================================
// FUNGSI UTILITAS BLOB (DENGAN DATA CACHE)
// ==========================================
async function fetchBlobDirect<T>(
  filename: string,
  defaultValue: T,
  noStore = false,
): Promise<T> {
  try {
    const blobDetails = await head(filename).catch(() => null);
    if (!blobDetails) return defaultValue;

    const res = await fetch(
      blobDetails.url,
      noStore ? { cache: "no-store" } : undefined,
    );
    if (!res.ok) return defaultValue;
    return (await res.json()) as T;
  } catch {
    return defaultValue;
  }
}

async function readJsonFromBlob<T>(
  filename: string,
  defaultValue: T,
  bypassCache = false,
): Promise<T> {
  if (bypassCache) {
    return fetchBlobDirect(filename, defaultValue, true);
  }

  const cachedReader = unstable_cache(
    async () => fetchBlobDirect(filename, defaultValue, false),
    [`blob-json-${filename}`],
    {
      tags: [filename],
      revalidate: 86400, // Cache selama 24 jam hingga di-revalidate saat sync
    },
  );

  return cachedReader();
}

async function writeJsonToBlob<T>(filename: string, data: T): Promise<void> {
  await put(filename, JSON.stringify(data), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  revalidateTag(filename, "max");
  revalidatePath("/");
  revalidatePath("/voicing");
  revalidatePath("/voicing/stats");
}

// ==========================================
// EXPORTED READERS & WRITERS
// ==========================================

// Khusus halaman Beranda (hanya membaca 1 file agar sangat cepat)
export async function getPersonData(bypassCache = false) {
  return readJsonFromBlob<ScrapedPerson | null>(
    "person_db.json",
    null,
    bypassCache,
  );
}

// Membaca seluruh data secara paralel (Promise.all)
export async function getDashboardData(bypassCache = false) {
  const [animeDB, personDB, topSeiyuuDB] = await Promise.all([
    readJsonFromBlob<Record<number, CachedAnime>>(
      "anime_db.json",
      {},
      bypassCache,
    ),
    readJsonFromBlob<ScrapedPerson | null>("person_db.json", null, bypassCache),
    readJsonFromBlob<TopSeiyuuDB>(
      "topseiyuu_db.json",
      DEFAULT_TOP_SEIYUU_DB,
      bypassCache,
    ),
  ]);

  return { animeDB, personDB, topSeiyuuDB };
}

// Action: Simpan Data Profil & Favorit Karakter Saja
export async function savePersonOnly(person: ScrapedPerson) {
  await writeJsonToBlob("person_db.json", person);
}

// Action: Simpan Data Voice Role + Anime
export async function saveAnimeSync(
  person: ScrapedPerson,
  animeDB: Record<number, CachedAnime>,
) {
  await Promise.all([
    writeJsonToBlob("person_db.json", person),
    writeJsonToBlob("anime_db.json", animeDB),
  ]);
}

// Action: Simpan Data Top Seiyuu
export async function saveTopSeiyuuDB(payload: TopSeiyuuDB) {
  await writeJsonToBlob("topseiyuu_db.json", payload);
}

// Action: Download Data ke folder lib/ lokal
export async function downloadBlobToLocal() {
  if (process.env.NODE_ENV !== "development") {
    throw new Error(
      "Akses ditolak: Hanya dapat dijalankan di mode development.",
    );
  }

  const filesToDownload = [
    "anime_db.json",
    "person_db.json",
    "topseiyuu_db.json",
  ];
  const logsSummary: string[] = [];

  for (const filename of filesToDownload) {
    try {
      const blobDetails = await head(filename).catch(() => null);
      if (!blobDetails) {
        logsSummary.push(
          `⚠️ ${filename} tidak ditemukan di Vercel Blob Store.`,
        );
        continue;
      }

      const res = await fetch(blobDetails.url, { cache: "no-store" });
      if (!res.ok) throw new Error(`Gagal fetch HTTP ${res.status}`);
      const data = await res.json();

      const targetPath = path.join(process.cwd(), "lib", filename);
      fs.writeFileSync(targetPath, JSON.stringify(data, null, 2), "utf-8");
      logsSummary.push(`📥 Berhasil mengunduh dan menyimpan: lib/${filename}`);
    } catch (error) {
      logsSummary.push(`❌ Gagal memproses ${filename}: ${error}`);
    }
  }

  return {
    success: true,
    logs: logsSummary,
  };
}