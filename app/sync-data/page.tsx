"use client";

import { useState, useCallback, useEffect } from "react";
import Link from "next/link";
import {
  getDashboardData,
  saveAnimeSync,
  savePersonOnly,
  saveTopSeiyuuDB,
  downloadBlobToLocal,
  TopSeiyuu,
} from "@/lib/syncBlob";
import { scrapePerson, fetchAnimeMAL, getTopPeopleIds, scrapeCharacterFavorites } from "@/lib/getDataMAL";
import profile from "@/lib/profile.json";

type AdminTab = "sync" | "blog" | "discography";

interface TrackInput {
  title: string;
  lyricist: string;
  composer: string;
  arranger: string;
  note: string;
}

interface ButtonInput {
  text: string;
  href: string;
}

interface ExistingBlog {
  id: number;
  title: string;
  date: string;
  description: string;
  image?: string;
  category: string[];
  embed?: { type: string; source: string };
}

interface ExistingDisc {
  id: string;
  title: string;
  numbering: string;
  stock_number: string;
  release_date: string;
  image_path: string;
  description: string;
  trackList: {
    title: string;
    lyricist: string[];
    composer: string[];
    arranger: string[];
    note: string;
  }[];
  additional: string;
  buttons: ButtonInput[];
}

interface DiscWithType extends ExistingDisc {
  discType: "single" | "album";
}

export default function SyncDataDashboard() {
  const isDev = process.env.NODE_ENV === "development";

  const [activeTab, setActiveTab] = useState<AdminTab>("sync");
  const [logs, setLogs] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // State Tab Sync MAL
  const [animeId, setAnimeId] = useState<string>("");
  const [charId, setCharId] = useState<string>("");
  const [MIN_CHARACTERS, setMinCharacters] = useState<number>(4);
  const [TARGET_TOTAL, setTargetTotal] = useState<number>(50);

  // State Konten Eksisting
  const [existingBlogs, setExistingBlogs] = useState<ExistingBlog[]>([]);
  const [existingDiscs, setExistingDiscs] = useState<DiscWithType[]>([]);
  const [blogSearch, setBlogSearch] = useState("");
  const [discSearch, setDiscSearch] = useState("");

  // State Form Blog (Tambah & Edit)
  const [editingBlogId, setEditingBlogId] = useState<number | null>(null);
  const [blogTitle, setBlogTitle] = useState("");
  const [blogDate, setBlogDate] = useState("");
  const [blogCategories, setBlogCategories] = useState("Info");
  const [blogImage, setBlogImage] = useState("");
  const [blogDescription, setBlogDescription] = useState("");
  const [blogEmbedType, setBlogEmbedType] = useState("");
  const [blogEmbedSource, setBlogEmbedSource] = useState("");
  const [blogStatus, setBlogStatus] = useState<string | null>(null);

  // State Form Diskografi (Tambah & Edit)
  const [editingDisc, setEditingDisc] = useState<{
    originalId: string;
    originalDiscType: "single" | "album";
  } | null>(null);
  const [discType, setDiscType] = useState<"single" | "album">("single");
  const [discId, setDiscId] = useState("");
  const [discTitle, setDiscTitle] = useState("");
  const [discNumbering, setDiscNumbering] = useState("");
  const [discStockNumber, setDiscStockNumber] = useState("");
  const [discReleaseDate, setDiscReleaseDate] = useState("");
  const [discImagePath, setDiscImagePath] = useState("");
  const [discDescription, setDiscDescription] = useState("");
  const [discAdditional, setDiscAdditional] = useState("");
  const [tracks, setTracks] = useState<TrackInput[]>([
    { title: "", lyricist: "", composer: "", arranger: "", note: "" },
  ]);
  const [buttons, setButtons] = useState<ButtonInput[]>([
    { text: "DIGITAL", href: "" },
  ]);
  const [discStatus, setDiscStatus] = useState<string | null>(null);

  const loadLocalContents = useCallback(async () => {
    if (!isDev) return;
    try {
      const res = await fetch("/api/local-admin/content", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();

      const blogs: ExistingBlog[] = Array.isArray(data.blogs) ? data.blogs : [];
      setExistingBlogs(blogs.sort((a, b) => Number(b.id) - Number(a.id)));

      const singles: DiscWithType[] = (data.discography?.single || []).map(
        (d: ExistingDisc) => ({ ...d, discType: "single" as const }),
      );
      const albums: DiscWithType[] = (data.discography?.album || []).map(
        (d: ExistingDisc) => ({ ...d, discType: "album" as const }),
      );
      setExistingDiscs(
        [...singles, ...albums].sort(
          (a, b) =>
            new Date(b.release_date).getTime() -
            new Date(a.release_date).getTime(),
        ),
      );
    } catch (err) {
      console.error("Gagal memuat konten lokal:", err);
    }
  }, [isDev]);

  useEffect(() => {
    if (activeTab === "blog" || activeTab === "discography") {
      loadLocalContents();
    }
  }, [activeTab, loadLocalContents]);

  if (!isDev) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="p-8 bg-white rounded-2xl shadow-sm text-center border border-red-100 max-w-md">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 text-2xl">
            🔒
          </div>
          <h1 className="text-2xl font-black text-red-600 mb-2">
            Akses Ditolak
          </h1>
          <p className="text-slate-600 font-medium leading-relaxed">
            Halaman Dashboard Admin ini dikunci dan hanya dapat diakses saat
            aplikasi berjalan pada mode{" "}
            <code className="bg-slate-100 px-2 py-0.5 rounded text-slate-800">
              development
            </code>
            .
          </p>
          <Link
            href="/"
            className="mt-6 inline-block text-sky-600 font-bold hover:underline"
          >
            ← Kembali ke Beranda
          </Link>
        </div>
      </div>
    );
  }

  const addLog = (message: string) => {
    const time = new Date().toLocaleTimeString("id-ID", { hour12: false });
    const formattedMessage = `[${time}] ${message}`;
    setLogs((prev) => [...prev, formattedMessage]);
  };

  const clearLogs = () => setLogs([]);

  // ==========================================
  // HANDLERS TAB 1: SYNC MAL & BLOB
  // ==========================================

  // 1. DOWNLOAD BACKUP KE LOKAL
  const handleDownloadToLocal = async () => {
    setIsLoading(true);
    addLog(
      "⏳ Memulai proses pengunduhan seluruh basis data dari Vercel Blob...",
    );

    try {
      const result = await downloadBlobToLocal();

      result.logs.forEach((logMessage) => {
        addLog(logMessage);
      });

      addLog("🎉 Proses download selesai!");
    } catch (error) {
      addLog(`❌ Terjadi kesalahan: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  // 2. SYNC PROFIL & FAVORIT SELURUH KARAKTER
  const handleSyncPersonOnly = async () => {
    setIsLoading(true);
    addLog(
      `⏳ Memulai sync profil & jumlah favorit seluruh karakter ${profile.name_global}...`,
    );

    try {
      const person = await scrapePerson(profile.seiyuu_MALid);
      if (!person) {
        throw new Error("Gagal mengambil data profil dari MyAnimeList.");
      }

      const uniqueCharCount = new Set(
        person.voices.map((v) => v.character.mal_id),
      ).size;

      addLog(
        `✅ Berhasil menarik data: ${person.favorites.toLocaleString()} favorit Seiyuu & ${uniqueCharCount} karakter unik.`,
      );
      addLog(`⏳ Menyimpan person_db.json ke Vercel Blob...`);

      await savePersonOnly(person);
      addLog(`🎉 Data profil & favorit karakter berhasil diperbarui!`);
    } catch (error: unknown) {
      addLog(`❌ Gagal sync profil & karakter: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  // 3. SYNC MANUAL 1 KARAKTER (UPDATE FAVORITES)
  const handleSyncSingleCharacter = async () => {
    const id = parseInt(charId, 10);
    if (isNaN(id)) {
      addLog("⚠️ Peringatan: ID Karakter tidak valid.");
      return;
    }

    setIsLoading(true);
    addLog(`⏳ Mengambil jumlah favorit terbaru untuk Karakter ID: ${id}...`);

    try {
      const { personDB } = await getDashboardData(true);
      if (!personDB) {
        throw new Error("person_db.json masih kosong.");
      }

      const result = await scrapeCharacterFavorites(id);
      if (!result) {
        throw new Error("Karakter tidak ditemukan di MyAnimeList.");
      }

      let matched = 0;
      personDB.voices = personDB.voices.map((v) => {
        if (v.character.mal_id === id) {
          matched++;
          return {
            ...v,
            character: { ...v.character, favorites: result.favorites },
          };
        }
        return v;
      });

      if (matched === 0) {
        throw new Error(
          `Karakter ID ${id} (${result.name}) tidak ada di riwayat peran person_db.json.`,
        );
      }

      await savePersonOnly(personDB);
      addLog(
        `✅ Berhasil memperbarui ${result.name}: ❤️ ${result.favorites.toLocaleString()} favorit (pada ${matched} entri anime).`,
      );
      setCharId("");
    } catch (error: unknown) {
      addLog(`❌ Gagal sync Karakter ID ${id}: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  // 4. SYNC MANUAL 1 ANIME
  const handleSyncManual = async () => {
    const id = parseInt(animeId, 10);
    if (isNaN(id)) {
      addLog("⚠️ Peringatan: ID Anime tidak valid.");
      return;
    }
    setIsLoading(true);
    addLog(`⏳ Memulai sync manual untuk Anime ID: ${id}...`);

    try {
      const { animeDB, personDB } = await getDashboardData(true);
      if (!personDB)
        throw new Error(
          "Data Person kosong. Lakukan Sync Semua Anime terlebih dahulu.",
        );

      const isExist = personDB.voices.some((v) => v.anime.mal_id === id);
      if (!isExist) throw new Error("Anime ini tidak ada dalam riwayat peran.");

      addLog(`🔄 Menarik data dari Official MAL API...`);
      const animeData = await fetchAnimeMAL(id);

      if (animeData) {
        animeDB[id] = animeData;
        addLog(`⏳ Menyimpan ke Vercel Blob...`);
        await saveAnimeSync(personDB, animeDB);
        addLog(`✅ Berhasil! Anime '${animeData.title}' tersimpan.`);
        setAnimeId("");
      } else {
        throw new Error("Data tidak ditemukan di MAL.");
      }
    } catch (error: unknown) {
      addLog(`❌ Gagal sync Anime ID ${id}: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  // 5. SYNC TOP SEIYUU
  const handleSyncTopSeiyuuData = async () => {
    setIsLoading(true);
    addLog(
      `⏳ Memulai proses scraping Top ${TARGET_TOTAL} Seiyuu (Min. Peran: ${MIN_CHARACTERS})...`,
    );
    addLog(
      `ℹ️ Proses ini mengeksekusi banyak halaman, mohon tunggu beberapa saat.`,
    );

    try {
      const validSeiyuu: TopSeiyuu[] = [];
      let limit = 0;

      while (validSeiyuu.length < TARGET_TOTAL) {
        addLog(`🔄 Mengambil tabel peringkat halaman ${limit / 50 + 1}...`);
        const ids = await getTopPeopleIds(limit);
        if (ids.length === 0) {
          addLog(
            "⚠️ Tidak ada lagi data seiyuu yang ditemukan di MyAnimeList.",
          );
          break;
        }

        for (const id of ids) {
          if (validSeiyuu.length >= TARGET_TOTAL) break;

          const person = await scrapePerson(id);
          if (person) {
            const charCount = new Set(
              person.voices.map((v) => v.character.mal_id),
            ).size;

            if (charCount >= MIN_CHARACTERS) {
              validSeiyuu.push({
                mal_id: person.mal_id,
                name: person.name,
                image_url: person.image_url,
                favorites: person.favorites,
                character_count: charCount,
              });
              addLog(
                `  ✅ [LOLOS] ${person.name} (${validSeiyuu.length}/${TARGET_TOTAL}) - ${person.favorites} Fav. - Memiliki peran sebanyak ${charCount} karakter`,
              );
            } else if (charCount == 0) {
              addLog(
                `  ❌ [SKIP] ${person.name} bukan seiyuu dan tidak pernah memiliki peran karakter.`,
              );
            } else {
              addLog(
                `  ❌ [SKIP] ${person.name} bukan seiyuu - Hanya memiliki peran sebanyak ${charCount} karakter.`,
              );
            }
          }
          await new Promise((resolve) => setTimeout(resolve, 1500));
        }
        limit += 50;
      }

      addLog(`⏳ Menyimpan database Top Seiyuu ke Vercel Blob...`);
      await saveTopSeiyuuDB({
        min_characters: MIN_CHARACTERS,
        target_total: TARGET_TOTAL,
        updated_at: new Date().toISOString(),
        data: validSeiyuu,
      });
      addLog(
        `🎉 Sinkronisasi Top ${TARGET_TOTAL} Seiyuu (min. ${MIN_CHARACTERS} karakter) selesai!`,
      );
    } catch (error: unknown) {
      addLog(`❌ Gagal sync Top Seiyuu: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  // 6. SYNC SEMUA ANIME
  const handleSyncAllAnime = async () => {
    setIsLoading(true);
    addLog(`⏳ Memulai sync SEMUA data anime & profil...`);

    try {
      const { animeDB } = await getDashboardData(true);

      addLog(
        `🔄 Menarik profil & peran ${profile.name_global} (ID: ${profile.seiyuu_MALid}) dari MAL...`,
      );
      const person = await scrapePerson(profile.seiyuu_MALid);
      if (!person)
        throw new Error(
          `Gagal menarik data profile ID:${profile.seiyuu_MALid} dari MAL.`,
        );

      const uniqueAnimeIds = Array.from(
        new Set(person.voices.map((v) => v.anime.mal_id)),
      );
      addLog(`✅ Ditemukan ${uniqueAnimeIds.length} judul anime terkait.`);

      let updatedCount = 0;

      for (let i = 0; i < uniqueAnimeIds.length; i++) {
        const id = uniqueAnimeIds[i];
        const existing = animeDB[id];

        if (
          existing &&
          existing.status !== "currently_airing" &&
          existing.status !== "not_yet_aired"
        ) {
          continue; // Skip anime yang sudah selesai tayang dan sudah tersimpan, hanya melakukan fetch data anime baru / ongoing / upcoming
        }

        addLog(
          `🔄 [${i + 1}/${uniqueAnimeIds.length}] Menarik Data Anime ID: ${id}...`,
        );
        const animeData = await fetchAnimeMAL(id);

        if (animeData) {
          animeDB[id] = animeData;
          updatedCount++;
          addLog(`  ✅ Berhasil ditarik: ${animeData.title}`);
        }

        // Jeda waktu agar tidak spam API MAL
        await new Promise((resolve) => setTimeout(resolve, 800));
      }

      addLog(
        `⏳ Menyimpan profil terbaru & ${updatedCount} anime ke Vercel Blob...`,
      );
      await saveAnimeSync(person, animeDB);
      addLog(`🎉 Data peran anime berhasil disimpan.`);
    } catch (error: unknown) {
      addLog(`❌ Terjadi kesalahan sistem: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================
  // HANDLERS TAB 2: KELOLA BLOG
  // ==========================================
  const resetBlogForm = () => {
    setEditingBlogId(null);
    setBlogTitle("");
    setBlogDate("");
    setBlogCategories("Info");
    setBlogImage("");
    setBlogDescription("");
    setBlogEmbedType("");
    setBlogEmbedSource("");
  };

  // 7. SELEKSI BLOG
  const handleSelectBlogToEdit = (post: ExistingBlog) => {
    setEditingBlogId(post.id);
    setBlogTitle(post.title || "");
    setBlogDate(post.date || "");
    setBlogCategories((post.category || []).join(", "));
    setBlogImage(post.image || "");
    // Ubah <br> menjadi baris baru agar nyaman diedit di textarea
    setBlogDescription(
      (post.description || "").replace(/\s*<br\s*\/?>\s*/gi, "\n"),
    );
    setBlogEmbedType(post.embed?.type || "");
    setBlogEmbedSource(post.embed?.source || "");
    setBlogStatus(`✏️ Sedang mengedit Artikel #${post.id}: "${post.title}"`);
  };

  // 8. SIMPAN BLOG KE lib/blog.json
  const handleSubmitBlog = async (e: React.FormEvent) => {
    e.preventDefault();
    setBlogStatus(null);

    if (!blogTitle.trim() || !blogDescription.trim()) {
      setBlogStatus("❌ Judul dan isi artikel wajib diisi.");
      return;
    }

    const isEditing = editingBlogId !== null;
    setIsLoading(true);
    try {
      const res = await fetch("/api/local-admin/content", {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "blog",
          ...(isEditing ? { id: editingBlogId } : {}),
          title: blogTitle.trim(),
          date: blogDate.trim() || undefined,
          image: blogImage.trim(),
          category: blogCategories
            .split(",")
            .map((c) => c.trim())
            .filter(Boolean),
          description: blogDescription.replace(/\r?\n/g, " <br> "),
          embedType: blogEmbedType,
          embedSource: blogEmbedSource.trim(),
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan blog.");

      setBlogStatus(
        isEditing
          ? `✅ Artikel #${json.data.id} berhasil diperbarui!`
          : `✅ Artikel baru tersimpan dengan ID #${json.data.id} (/blog/${json.data.id})!`,
      );
      resetBlogForm();
      await loadLocalContents();
    } catch (err) {
      setBlogStatus(`❌ ${err instanceof Error ? err.message : err}`);
    } finally {
      setIsLoading(false);
    }
  };

  // 9. HAPUS BLOG
  const handleDeleteBlog = async (post: ExistingBlog) => {
    if (!confirm(`Yakin ingin menghapus Artikel #${post.id} "${post.title}"?`))
      return;

    setIsLoading(true);
    try {
      const res = await fetch("/api/local-admin/content", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ target: "blog", id: post.id }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menghapus artikel.");

      if (editingBlogId === post.id) resetBlogForm();
      setBlogStatus(`🗑️ Artikel #${post.id} telah dihapus.`);
      await loadLocalContents();
    } catch (err) {
      setBlogStatus(`❌ ${err instanceof Error ? err.message : err}`);
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================
  // HANDLERS TAB 3: KELOLA DISCOGRAPHY
  // ==========================================
  const resetDiscForm = () => {
    setEditingDisc(null);
    setDiscType("single");
    setDiscId("");
    setDiscTitle("");
    setDiscNumbering("");
    setDiscStockNumber("");
    setDiscReleaseDate("");
    setDiscImagePath("");
    setDiscDescription("");
    setDiscAdditional("");
    setTracks([
      { title: "", lyricist: "", composer: "", arranger: "", note: "" },
    ]);
    setButtons([{ text: "DIGITAL", href: "" }]);
  };

  // 10. SELEKSI DISCOGRAPHY
  const handleSelectDiscToEdit = (disc: DiscWithType) => {
    setEditingDisc({
      originalId: disc.id,
      originalDiscType: disc.discType,
    });
    setDiscType(disc.discType);
    setDiscId(disc.id || "");
    setDiscTitle(disc.title || "");
    setDiscNumbering(disc.numbering || "");
    setDiscStockNumber(disc.stock_number || "");
    setDiscReleaseDate(disc.release_date || "");
    setDiscImagePath(disc.image_path || "");
    setDiscDescription(disc.description || "");
    setDiscAdditional(disc.additional || "");
    setTracks(
      disc.trackList && disc.trackList.length > 0
        ? disc.trackList.map((t) => ({
            title: t.title || "",
            lyricist: (t.lyricist || []).join(", "),
            composer: (t.composer || []).join(", "),
            arranger: (t.arranger || []).join(", "),
            note: t.note || "",
          }))
        : [{ title: "", lyricist: "", composer: "", arranger: "", note: "" }],
    );
    setButtons(
      disc.buttons && disc.buttons.length > 0
        ? disc.buttons.map((b) => ({ text: b.text || "", href: b.href || "" }))
        : [{ text: "DIGITAL", href: "" }],
    );
    setDiscStatus(
      `✏️ Sedang mengedit ${disc.discType.toUpperCase()}: "${disc.title}" (ID: ${disc.id})`,
    );
  };

  // 11. SIMPAN DISCOGRAPHY KE lib/discography.json
  const handleSubmitDisc = async (e: React.FormEvent) => {
    e.preventDefault();
    setDiscStatus(null);

    if (!discTitle.trim() || !discReleaseDate) {
      setDiscStatus("❌ Judul rilisan dan tanggal rilis wajib diisi.");
      return;
    }

    const splitNames = (val: string) =>
      val
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);

    const formattedTracks = tracks
      .filter((t) => t.title.trim())
      .map((t) => ({
        title: t.title.trim(),
        lyricist: splitNames(t.lyricist),
        composer: splitNames(t.composer),
        arranger: splitNames(t.arranger),
        note: t.note.trim(),
      }));

    const formattedButtons = buttons.filter(
      (b) => b.text.trim() && b.href.trim(),
    );

    const isEditing = editingDisc !== null;
    setIsLoading(true);
    try {
      const res = await fetch("/api/local-admin/content", {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "discography",
          ...(isEditing ? editingDisc : {}),
          discType,
          id: discId.trim(),
          title: discTitle.trim(),
          numbering: discNumbering.trim(),
          stock_number: discStockNumber.trim(),
          release_date: discReleaseDate,
          image_path: discImagePath.trim(),
          description: discDescription,
          additional: discAdditional,
          trackList: formattedTracks,
          buttons: formattedButtons,
        }),
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menyimpan diskografi.");

      setDiscStatus(
        isEditing
          ? `✅ Rilisan "${json.data.title}" berhasil diperbarui!`
          : `✅ ${discType.toUpperCase()} "${json.data.title}" berhasil ditambahkan!`,
      );
      resetDiscForm();
      await loadLocalContents();
    } catch (err) {
      setDiscStatus(`❌ ${err instanceof Error ? err.message : err}`);
    } finally {
      setIsLoading(false);
    }
  };

  // 12. HAPUS DISCOGRAPHY
  const handleDeleteDisc = async (disc: DiscWithType) => {
    if (
      !confirm(
        `Yakin ingin menghapus ${disc.discType.toUpperCase()} "${disc.title}"?`,
      )
    )
      return;

    setIsLoading(true);
    try {
      const res = await fetch("/api/local-admin/content", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          target: "discography",
          discType: disc.discType,
          id: disc.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Gagal menghapus rilisan.");

      if (editingDisc?.originalId === disc.id) resetDiscForm();
      setDiscStatus(`🗑️ Rilisan "${disc.title}" telah dihapus.`);
      await loadLocalContents();
    } catch (err) {
      setDiscStatus(`❌ ${err instanceof Error ? err.message : err}`);
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================
  // FILTER DATA
  // ==========================================

  const filteredBlogs = existingBlogs.filter(
    (b) =>
      b.title.toLowerCase().includes(blogSearch.toLowerCase()) ||
      String(b.id).includes(blogSearch.trim()),
  );

  const filteredDiscs = existingDiscs.filter(
    (d) =>
      d.title.toLowerCase().includes(discSearch.toLowerCase()) ||
      d.numbering.toLowerCase().includes(discSearch.toLowerCase()) ||
      d.id.includes(discSearch.trim()),
  );

  // ==========================================
  // PAGES
  // ==========================================

  return (
    <div className="space-y-6 pb-10">
      {/* HEADER */}
      <div className="flex flex-col md:flex-row items-start md:items-end justify-between border-b pb-5 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800 dark:text-gray-100">
            Administrator Dashboard
          </h1>
          <p className="text-slate-500 font-medium mt-1">
            Pusat kontrol sinkronisasi data MyAnimeList ke Vercel Blob & pengelolaan konten lokal (Blog / Diskografi).
          </p>
        </div>
        <Link
          href="/"
          className="px-5 py-2.5 bg-slate-200 text-slate-700 hover:bg-slate-300 font-bold rounded-xl text-sm transition-colors"
        >
          Kembali ke Web
        </Link>
      </div>

      {/* TAB NAVIGASI */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActiveTab("sync")}
          className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
            activeTab === "sync"
              ? "bg-sky-600 text-white shadow-sm"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          🔄 Sync MAL & Blob
        </button>
        <button
          onClick={() => setActiveTab("blog")}
          className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
            activeTab === "blog"
              ? "bg-sky-600 text-white shadow-sm"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          📝 Kelola Blog
        </button>
        <button
          onClick={() => setActiveTab("discography")}
          className={`px-4 py-2.5 rounded-xl text-sm font-bold transition-colors ${
            activeTab === "discography"
              ? "bg-sky-600 text-white shadow-sm"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          💿 Kelola Diskografi
        </button>
      </div>

      {/* ================= TAB 1: SYNC MAL ================= */}
      {activeTab === "sync" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="space-y-5 lg:col-span-1">
            {/* Sync Profil & Favorit Karakter */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-rose-100">
              <h2 className="text-base font-bold text-slate-800 mb-1">
                Sync Profil & Favorit Karakter
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Memperbarui jumlah favorit seluruh karakter dan profil{" "}
                {profile.name_global} dalam 1 kali permintaan tanpa mengulang
                sync anime.
              </p>
              <button
                onClick={handleSyncPersonOnly}
                disabled={isLoading}
                className="w-full py-2.5 bg-rose-600 hover:bg-rose-700 disabled:bg-slate-300 text-white font-bold rounded-xl text-sm transition-colors"
              >
                Update Favorit Semua Karakter
              </button>
            </div>

            {/* Sync Semua Anime */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
              <h2 className="text-base font-bold text-slate-800 mb-1">
                Sync Semua Anime
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Menarik peran terbaru sekaligus memperbarui data anime baru /
                sedang tayang / akan datang.
              </p>
              <button
                onClick={handleSyncAllAnime}
                disabled={isLoading}
                className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 disabled:bg-slate-300 text-white font-bold rounded-xl text-sm transition-colors"
              >
                Mulai Sync Semua Anime
              </button>
            </div>

            {/* Sync Top Seiyuu */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
              <h2 className="text-base font-bold text-slate-800 mb-1">
                Sync Top {TARGET_TOTAL} Seiyuu
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Memicu scraper untuk memperbarui daftar peringkat Seiyuu dari MAL
                (Syarat minimal memiliki {MIN_CHARACTERS} peran karakter berbeda).
                Proses memakan waktu cukup lama.
              </p>
              <div className="grid grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase">
                    Target Total
                  </label>
                  <input
                    type="number"
                    value={TARGET_TOTAL}
                    onChange={(e) =>
                      setTargetTotal(
                        Math.max(1, parseInt(e.target.value, 10) || 1),
                      )
                    }
                    disabled={isLoading}
                    className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-400 uppercase">
                    Min. Karakter
                  </label>
                  <input
                    type="number"
                    value={MIN_CHARACTERS}
                    onChange={(e) =>
                      setMinCharacters(
                        Math.max(1, parseInt(e.target.value, 10) || 1),
                      )
                    }
                    disabled={isLoading}
                    className="w-full mt-1 px-3 py-2 bg-slate-50 border border-slate-200 text-slate-800 font-bold rounded-lg text-sm"
                  />
                </div>
              </div>
              <button
                onClick={handleSyncTopSeiyuuData}
                disabled={isLoading}
                className="w-full py-2.5 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 text-white font-bold rounded-xl text-sm transition-colors"
              >
                Mulai Sync Top Seiyuu
              </button>
            </div>

            {/* Sync Manual 1 Anime & 1 Karakter */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-800 mb-2">
                  Sync Manual (Anime / Karakter)
                </h2>
                <p className="text-xs text-slate-500 mb-4">
                  Tarik dan sinkronkan data secara spesifik hanya untuk 1 judul Anime / 1 Karakter.
                </p>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={animeId}
                    onChange={(e) => setAnimeId(e.target.value)}
                    placeholder="MAL Anime ID (Misal: 28725)"
                    disabled={isLoading}
                    className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800"
                  />
                  <button
                    onClick={handleSyncManual}
                    disabled={isLoading || !animeId}
                    className="px-4 py-2 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-300 text-white font-bold rounded-lg text-xs"
                  >
                    Sync Anime
                  </button>
                </div>
              </div>

              <div className="flex gap-2">
                <input
                  type="number"
                  value={charId}
                  onChange={(e) => setCharId(e.target.value)}
                  placeholder="MAL Character ID"
                  disabled={isLoading}
                  className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800"
                />
                <button
                  onClick={handleSyncSingleCharacter}
                  disabled={isLoading || !charId}
                  className="px-4 py-2 bg-pink-600 hover:bg-pink-700 disabled:bg-slate-300 text-white font-bold rounded-lg text-xs"
                >
                  Sync Char
                </button>
              </div>
            </div>

            {/* Backup ke Lokal */}
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100">
              <h2 className="text-base font-bold text-slate-800 mb-1">
                Backup Data ke Lokal
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Mengunduh data JSON terupdate dari Vercel Blob dan menyimpannya ke dalam folder lokal{" "}
                <code>lib/</code>.
              </p>
              <button
                onClick={handleDownloadToLocal}
                disabled={isLoading}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white font-bold rounded-xl text-sm transition-colors"
              >
                Download Data
              </button>
            </div>
          </div>

          {/* PANEL TERMINAL KANAN */}
          <div className="lg:col-span-2 bg-slate-900 rounded-2xl overflow-hidden shadow-xl border border-slate-800 flex flex-col min-h-[600px]">
            <div className="bg-slate-950 px-5 py-3 flex justify-between items-center border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="flex gap-1.5">
                  <div className="w-3 h-3 rounded-full bg-red-500" />
                  <div className="w-3 h-3 rounded-full bg-yellow-500" />
                  <div className="w-3 h-3 rounded-full bg-green-500" />
                </div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest ml-2">
                  Terminal Logs
                </span>
              </div>
              <button
                onClick={clearLogs}
                disabled={isLoading}
                className="text-xs font-bold text-slate-400 hover:text-white disabled:opacity-50"
              >
                Clear Logs
              </button>
            </div>

            <div className="p-5 overflow-y-auto flex-1 font-mono text-sm space-y-1.5">
              {logs.length === 0 ? (
                <span className="text-slate-600">
                  Menunggu eksekusi sinkronisasi...
                </span>
              ) : (
                logs.map((log, idx) => {
                  let colorClass = "text-green-400";
                  if (log.includes("❌")) colorClass = "text-red-400 font-bold";
                  if (log.includes("✅")) colorClass = "text-sky-400";
                  if (
                    log.includes("⏳") ||
                    log.includes("ℹ️") ||
                    log.includes("🔄")
                  )
                    colorClass = "text-yellow-400";

                  return (
                    <div
                      key={idx}
                      className={`${colorClass} break-words leading-relaxed`}
                    >
                      {log}
                    </div>
                  );
                })
              )}
              {isLoading && (
                <div className="text-slate-500 animate-pulse mt-2">
                  _ Sedang berjalan...
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================= TAB 2: KELOLA BLOG ================= */}
      {activeTab === "blog" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* DAFTAR ARTIKEL EKSISTING */}
          <div className="lg:col-span-5 bg-white p-5 rounded-2xl shadow-sm border border-slate-100 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-800">
                Daftar Artikel ({existingBlogs.length})
              </h2>
              <button
                type="button"
                onClick={() => {
                  resetBlogForm();
                  setBlogStatus(null);
                }}
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg"
              >
                + Artikel Baru
              </button>
            </div>

            <input
              type="text"
              value={blogSearch}
              onChange={(e) => setBlogSearch(e.target.value)}
              placeholder="Cari judul atau ID artikel..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
            />

            <div className="max-h-[540px] overflow-y-auto space-y-2 pr-1">
              {filteredBlogs.map((post) => (
                <div
                  key={post.id}
                  className={`p-3 rounded-xl border transition-colors ${
                    editingBlogId === post.id
                      ? "bg-blue-50 border-blue-400"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[11px] font-bold text-blue-600">
                        #{post.id}
                      </span>{" "}
                      <span className="text-[11px] text-slate-400">
                        • {post.date?.slice(0, 10)}
                      </span>
                      <p className="text-sm font-bold text-slate-800 line-clamp-1">
                        {post.title}
                      </p>
                    </div>
                    <div className="flex gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSelectBlogToEdit(post)}
                        className="px-2.5 py-1 bg-white border border-slate-200 hover:border-blue-400 text-blue-600 text-xs font-bold rounded-lg"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteBlog(post)}
                        className="px-2 py-1 bg-white border border-slate-200 hover:border-red-400 text-red-500 text-xs font-bold rounded-lg"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* FORM TAMBAH / EDIT BLOG */}
          <form
            onSubmit={handleSubmitBlog}
            className="lg:col-span-7 bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  {editingBlogId !== null
                    ? `Edit Artikel #${editingBlogId}`
                    : "Tambah Artikel Blog Baru"}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perubahan langsung tersimpan ke <code>lib/blog.json</code>.
                </p>
              </div>
              {editingBlogId !== null && (
                <button
                  type="button"
                  onClick={() => {
                    resetBlogForm();
                    setBlogStatus(null);
                  }}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-lg"
                >
                  Batal Edit
                </button>
              )}
            </div>

            {blogStatus && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-700">
                {blogStatus}
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                Judul Artikel *
              </label>
              <input
                type="text"
                value={blogTitle}
                onChange={(e) => setBlogTitle(e.target.value)}
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  Kategori (pisah koma)
                </label>
                <input
                  type="text"
                  value={blogCategories}
                  onChange={(e) => setBlogCategories(e.target.value)}
                  placeholder="Info, Music, LIVE"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  Tanggal ISO (Kosongkan = Sekarang WIB)
                </label>
                <input
                  type="text"
                  value={blogDate}
                  onChange={(e) => setBlogDate(e.target.value)}
                  placeholder="2026-12-02T18:30:00+07:00"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                URL Gambar Thumbnail (Opsional)
              </label>
              <input
                type="text"
                value={blogImage}
                onChange={(e) => setBlogImage(e.target.value)}
                placeholder="https://..."
                className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                Isi Artikel *
              </label>
              <textarea
                rows={8}
                value={blogDescription}
                onChange={(e) => setBlogDescription(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  Tipe Embed
                </label>
                <select
                  value={blogEmbedType}
                  onChange={(e) => setBlogEmbedType(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800"
                >
                  <option value="">Tanpa Embed</option>
                  <option value="youtube-embed">YouTube Embed</option>
                  <option value="twitter-tweet">Twitter / X</option>
                  <option value="instagram-media">Instagram</option>
                  <option value="tiktok-embed">TikTok</option>
                  <option value="facebook-embed">Facebook Video</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  URL Embed
                </label>
                <input
                  type="url"
                  value={blogEmbedSource}
                  onChange={(e) => setBlogEmbedSource(e.target.value)}
                  placeholder="https://www.youtube.com/embed/..."
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 text-white font-bold rounded-xl text-sm"
            >
              {editingBlogId !== null
                ? `Simpan Perubahan Artikel #${editingBlogId}`
                : "Simpan Artikel Baru"}
            </button>
          </form>
        </div>
      )}

      {/* ================= TAB 3: KELOLA DISCOGRAPHY ================= */}
      {activeTab === "discography" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* DAFTAR RILISAN EKSISTING */}
          <div className="lg:col-span-5 bg-white p-5 rounded-2xl shadow-sm border border-slate-100 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-slate-800">
                Daftar Rilisan ({existingDiscs.length})
              </h2>
              <button
                type="button"
                onClick={() => {
                  resetDiscForm();
                  setDiscStatus(null);
                }}
                className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-lg"
              >
                + Rilisan Baru
              </button>
            </div>

            <input
              type="text"
              value={discSearch}
              onChange={(e) => setDiscSearch(e.target.value)}
              placeholder="Cari judul, numbering, atau ID..."
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
            />

            <div className="max-h-[640px] overflow-y-auto space-y-2 pr-1">
              {filteredDiscs.map((disc) => (
                <div
                  key={`${disc.discType}-${disc.id}`}
                  className={`p-3 rounded-xl border transition-colors ${
                    editingDisc?.originalId === disc.id &&
                    editingDisc?.originalDiscType === disc.discType
                      ? "bg-purple-50 border-purple-400"
                      : "bg-slate-50 border-slate-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span
                          className={`px-1.5 py-0.5 text-[10px] font-bold uppercase rounded ${
                            disc.discType === "album"
                              ? "bg-purple-100 text-purple-700"
                              : "bg-teal-100 text-teal-700"
                          }`}
                        >
                          {disc.discType}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {disc.numbering} • {disc.release_date}
                        </span>
                      </div>
                      <p className="text-sm font-bold text-slate-800 line-clamp-1">
                        {disc.title}
                      </p>
                    </div>
                    <div className="flex gap-1.5 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => handleSelectDiscToEdit(disc)}
                        className="px-2.5 py-1 bg-white border border-slate-200 hover:border-purple-400 text-purple-600 text-xs font-bold rounded-lg"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteDisc(disc)}
                        className="px-2 py-1 bg-white border border-slate-200 hover:border-red-400 text-red-500 text-xs font-bold rounded-lg"
                      >
                        Hapus
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* FORM TAMBAH / EDIT DISCOGRAPHY */}
          <form
            onSubmit={handleSubmitDisc}
            className="lg:col-span-7 bg-white p-6 rounded-2xl shadow-sm border border-slate-100 space-y-4"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  {editingDisc
                    ? `Edit Rilisan (ID: ${editingDisc.originalId})`
                    : "Tambah Rilisan Diskografi Baru"}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Perubahan langsung tersimpan ke{" "}
                  <code>lib/discography.json</code>.
                </p>
              </div>
              {editingDisc && (
                <button
                  type="button"
                  onClick={() => {
                    resetDiscForm();
                    setDiscStatus(null);
                  }}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold rounded-lg"
                >
                  Batal Edit
                </button>
              )}
            </div>

            {discStatus && (
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-sm font-medium text-slate-700">
                {discStatus}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  Jenis *
                </label>
                <select
                  value={discType}
                  onChange={(e) =>
                    setDiscType(e.target.value as "single" | "album")
                  }
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800"
                >
                  <option value="single">SINGLE</option>
                  <option value="album">ALBUM</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  Numbering
                </label>
                <input
                  type="text"
                  value={discNumbering}
                  onChange={(e) => setDiscNumbering(e.target.value)}
                  placeholder="15th Single / 5th ALBUM"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  Tanggal Rilis *
                </label>
                <input
                  type="date"
                  value={discReleaseDate}
                  onChange={(e) => setDiscReleaseDate(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  Judul Rilisan *
                </label>
                <input
                  type="text"
                  value={discTitle}
                  onChange={(e) => setDiscTitle(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  Stock Number
                </label>
                <input
                  type="text"
                  value={discStockNumber}
                  onChange={(e) => setDiscStockNumber(e.target.value)}
                  placeholder="KICM-XXXX"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  URL Gambar Cover
                </label>
                <input
                  type="url"
                  value={discImagePath}
                  onChange={(e) => setDiscImagePath(e.target.value)}
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  ID Rilisan
                </label>
                <input
                  type="text"
                  value={discId}
                  onChange={(e) => setDiscId(e.target.value)}
                  placeholder="Kosong = otomatis"
                  className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  Deskripsi / Info Edisi (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={discDescription}
                  onChange={(e) => setDiscDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">
                  Additional / Bonus Blu-ray (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={discAdditional}
                  onChange={(e) => setDiscAdditional(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800"
                />
              </div>
            </div>

            {/* TRACKLIST DINAMIS */}
            <div className="space-y-3 pt-2 border-t">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold text-slate-700">
                  Daftar Lagu ({tracks.length})
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setTracks([
                      ...tracks,
                      {
                        title: "",
                        lyricist: "",
                        composer: "",
                        arranger: "",
                        note: "",
                      },
                    ])
                  }
                  className="px-3 py-1 bg-slate-800 text-white text-xs font-bold rounded-lg"
                >
                  + Tambah Lagu
                </button>
              </div>

              {tracks.map((track, idx) => (
                <div
                  key={idx}
                  className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2"
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-400">
                      Track #{idx + 1}
                    </span>
                    {tracks.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setTracks(tracks.filter((_, i) => i !== idx))
                        }
                        className="text-xs text-red-500 font-bold hover:underline"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={track.title}
                      onChange={(e) =>
                        setTracks(
                          tracks.map((t, i) =>
                            i === idx ? { ...t, title: e.target.value } : t,
                          ),
                        )
                      }
                      placeholder="Judul Lagu"
                      className="px-3 py-2 bg-white border rounded-lg text-xs text-slate-800"
                    />
                    <input
                      type="text"
                      value={track.note}
                      onChange={(e) =>
                        setTracks(
                          tracks.map((t, i) =>
                            i === idx ? { ...t, note: e.target.value } : t,
                          ),
                        )
                      }
                      placeholder="Catatan (OP/ED Anime)"
                      className="px-3 py-2 bg-white border rounded-lg text-xs text-slate-800"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      value={track.lyricist}
                      onChange={(e) =>
                        setTracks(
                          tracks.map((t, i) =>
                            i === idx ? { ...t, lyricist: e.target.value } : t,
                          ),
                        )
                      }
                      placeholder="Lyricist (pisah koma)"
                      className="px-3 py-2 bg-white border rounded-lg text-xs text-slate-800"
                    />
                    <input
                      type="text"
                      value={track.composer}
                      onChange={(e) =>
                        setTracks(
                          tracks.map((t, i) =>
                            i === idx ? { ...t, composer: e.target.value } : t,
                          ),
                        )
                      }
                      placeholder="Composer (pisah koma)"
                      className="px-3 py-2 bg-white border rounded-lg text-xs text-slate-800"
                    />
                    <input
                      type="text"
                      value={track.arranger}
                      onChange={(e) =>
                        setTracks(
                          tracks.map((t, i) =>
                            i === idx ? { ...t, arranger: e.target.value } : t,
                          ),
                        )
                      }
                      placeholder="Arranger (pisah koma)"
                      className="px-3 py-2 bg-white border rounded-lg text-xs text-slate-800"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* TAUTAN TOMBOL DINAMIS */}
            <div className="space-y-2 pt-2 border-t">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold text-slate-700">
                  Tautan Tombol
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setButtons([...buttons, { text: "", href: "" }])
                  }
                  className="px-3 py-1 bg-slate-800 text-white text-xs font-bold rounded-lg"
                >
                  + Tambah Tautan
                </button>
              </div>
              {buttons.map((btn, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    value={btn.text}
                    onChange={(e) =>
                      setButtons(
                        buttons.map((b, i) =>
                          i === idx ? { ...b, text: e.target.value } : b,
                        ),
                      )
                    }
                    placeholder="Label (misal: DIGITAL)"
                    className="w-1/3 px-3 py-2 bg-slate-50 border rounded-lg text-xs text-slate-800"
                  />
                  <input
                    type="url"
                    value={btn.href}
                    onChange={(e) =>
                      setButtons(
                        buttons.map((b, i) =>
                          i === idx ? { ...b, href: e.target.value } : b,
                        ),
                      )
                    }
                    placeholder="https://..."
                    className="flex-1 px-3 py-2 bg-slate-50 border rounded-lg text-xs text-slate-800"
                  />
                  {buttons.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setButtons(buttons.filter((_, i) => i !== idx))
                      }
                      className="px-2.5 text-xs text-red-500 font-bold"
                    >
                      ✕
                    </button>
                  )}
                </div>
              ))}
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-3 bg-purple-600 hover:bg-purple-700 disabled:bg-slate-300 text-white font-bold rounded-xl text-sm"
            >
              {editingDisc
                ? "Simpan Perubahan Rilisan"
                : "Simpan Rilisan Baru"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}