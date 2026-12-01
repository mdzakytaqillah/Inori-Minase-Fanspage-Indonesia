import data from "@/lib/info.json";
import profileData from "@/lib/profile.json";
import { getDashboardData } from "@/lib/syncBlob";
import { getSiteUrl } from "@/lib/siteConfig";

// Cache halaman selama 1 jam (ISR) agar navigasi ke beranda terasa instan
export const revalidate = 3600;

interface AgencyOrLabel {
  name: string;
  year_start: number;
  year_end: number | null;
}

interface ProfileData {
  name: string;
  name_romanized: string;
  nickname: string;
  nickname_romanized: string;
  name_global: string;
  birthday: string;
  height: string;
  blood_type: string;
  agency: AgencyOrLabel[];
  label_music: AgencyOrLabel[];
}

const profile: ProfileData = profileData;

// Helper tanggal hari ini berdasarkan zona waktu WIB (Asia/Jakarta)
function getTodayWIB(): Date {
  const wibString = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Jakarta",
  });
  const [y, m, d] = wibString.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export default async function ProfilePage() {
  const { personDB } = await getDashboardData();
  const imageUrl = personDB?.image_url || "";

  // Logika Hitung Mundur Ulang Tahun (Akurat terhadap WIB)
  const today = getTodayWIB();
  const currentYear = today.getFullYear();
  const [bYear, bMonth, bDay] = profile.birthday.split("-").map(Number);

  let nextBday = new Date(currentYear, bMonth - 1, bDay);
  if (today > nextBday) {
    nextBday = new Date(currentYear + 1, bMonth - 1, bDay);
  }

  const diffTime = nextBday.getTime() - today.getTime();
  const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
  const isBdaySeason = diffDays <= 90 && diffDays >= 0;

  // Hitung Umur
  let age = currentYear - bYear;
  if (
    today.getMonth() < bMonth - 1 ||
    (today.getMonth() === bMonth - 1 && today.getDate() < bDay)
  ) {
    age--;
  }

  // Format Tanggal Lahir
  const formattedBirthday = new Date(bYear, bMonth - 1, bDay).toLocaleDateString(
    "id-ID",
    {
      year: "numeric",
      month: "long",
      day: "numeric",
    },
  );

  const currentAgencies = profile.agency.filter((a) => a.year_end === null);
  const pastAgencies = profile.agency.filter((a) => a.year_end !== null);
  const currentLabels = profile.label_music.filter((l) => l.year_end === null);
  const pastLabels = profile.label_music.filter((l) => l.year_end !== null);

  const officialLinks = data.official_links.reduce<
    Record<string, typeof data.official_links>
  >((acc, link) => {
    acc[link.type] = acc[link.type] || [];
    acc[link.type].push(link);
    return acc;
  }, {});

  // Structured Data (JSON-LD)
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: `${profile.name_global} Fanspage Indonesia`,
        url: getSiteUrl(),
        inLanguage: "id-ID",
        description: `Ensiklopedia penggemar ${profile.name_global} (${profile.name}) berbahasa Indonesia.`,
      },
      {
        "@type": "Person",
        name: profile.name_global,
        alternateName: [
          profile.name,
          profile.name_romanized,
          profile.nickname,
          profile.nickname_romanized,
        ],
        birthDate: profile.birthday,
        jobTitle: ["Voice Actress (Seiyuu)", "Singer"],
        image: imageUrl || undefined,
        affiliation: currentAgencies.map((a) => ({
          "@type": "Organization",
          name: a.name,
        })),
        sameAs: data.official_links.map((l) => l.url),
      },
    ],
  };

  return (
    <div className="space-y-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* SECTION 1: PROFILE */}
      <section className="bg-white p-6 md:p-8 rounded-2xl shadow-sm border border-gray-100 flex flex-col md:flex-row gap-8 items-center md:items-start">
        <div className="relative h-40 md:h-48 shadow-md border-4 border-sky-50 flex-shrink-0 bg-slate-100">
          {imageUrl && (
            <img
              src={imageUrl}
              alt={`${profile.name_global} (${profile.name})`}
              className="w-full h-full object-cover"
            />
          )}
        </div>

        <div className="flex-1 text-center md:text-left space-y-4">
          <div>
            <h1 className="text-3xl font-extrabold text-gray-800">
              {profile.name}
            </h1>
            <h2 className="text-xl font-bold text-sky-600">
              {profile.name_romanized}
            </h2>
            <p className="text-sm text-gray-500 font-medium mt-1">
              Panggilan: {profile.nickname} / {profile.nickname_romanized}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
              <span className="block text-xs font-bold text-gray-400 uppercase">
                Tanggal Lahir
              </span>
              <span className="font-semibold text-gray-800 block">
                {formattedBirthday} ({age} Tahun)
              </span>
              {isBdaySeason && (
                <span className="mt-1 text-xs font-bold text-pink-500 bg-pink-50 px-2 py-1 rounded inline-block animate-pulse">
                  🎉{" "}
                  {diffDays === 0
                    ? "Hari ini Ulang Tahun!"
                    : `${diffDays} Hari menuju Ulang Tahun`}
                </span>
              )}
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
              <span className="block text-xs font-bold text-gray-400 uppercase">
                Fisik
              </span>
              <span className="font-semibold text-gray-800">
                {profile.height} • Gol. Darah {profile.blood_type}
              </span>
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
              <span className="block text-xs font-bold text-gray-400 uppercase">
                Agensi
              </span>
              {currentAgencies.map((agency, idx) => (
                <p key={idx} className="font-semibold text-gray-800 block">
                  {agency.name} ({agency.year_start} - Sekarang)
                </p>
              ))}
              {pastAgencies.map((pastAgency, idx) => (
                <p key={idx} className="text-xs text-gray-500">
                  {pastAgency.name} ({pastAgency.year_start} -{" "}
                  {pastAgency.year_end})
                </p>
              ))}
            </div>

            <div className="bg-slate-50 p-3 rounded-lg border border-slate-100">
              <span className="block text-xs font-bold text-gray-400 uppercase">
                Label Musik
              </span>
              {currentLabels.map((label, idx) => (
                <div key={idx}>
                  <p className="font-semibold text-gray-800 block">
                    {label.name}
                  </p>
                  <p className="text-xs text-gray-500">
                    ({label.year_start} - Sekarang)
                  </p>
                </div>
              ))}
              {pastLabels.map((pastLabel, idx) => (
                <p key={idx} className="text-xs text-gray-500">
                  {pastLabel.name} ({pastLabel.year_start} -{" "}
                  {pastLabel.year_end})
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: STORY (TIMELINE) */}
      <section>
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              fill="currentColor"
              viewBox="0 0 16 16"
            >
              <path d="M8 3.5a.5.5 0 0 0-1 0V9a.5.5 0 0 0 .252.434l3.5 2a.5.5 0 0 0 .496-.868L8 8.71V3.5z" />
              <path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16zm7-8A7 7 0 1 1 1 8a7 7 0 0 1 14 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
            Perjalanan Karir
          </h2>
        </div>

        <div className="relative border-l-2 border-blue-200 ml-3 md:ml-4 space-y-10">
          {data.story.map((st, idx) => (
            <div key={idx} className="relative pl-6 md:pl-8">
              <div className="absolute w-5 h-5 bg-blue-600 rounded-full -left-[11px] top-1 border-4 border-slate-50 shadow-sm"></div>

              <div className="bg-white p-5 md:p-6 rounded-xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                <span className="inline-block px-3 py-1 bg-blue-50 text-blue-700 font-extrabold text-sm rounded-md mb-3">
                  {st.year === "0" ? "Awal Mula" : st.year}
                </span>
                <p
                  className="text-gray-600 leading-relaxed text-sm md:text-base text-justify"
                  dangerouslySetInnerHTML={{ __html: st.description }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 3: OFFICIAL LINKS */}
      <section>
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-6 border-b pb-2">
          Tautan Resmi
        </h2>
        <div className="space-y-6">
          {Object.keys(officialLinks).map((type) => (
            <div
              key={type}
              className="bg-white p-5 rounded-xl shadow-sm border border-gray-100"
            >
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">
                {type}
              </h3>
              <div className="flex flex-wrap gap-3">
                {officialLinks[type].map((link, idx) => (
                  <a
                    key={idx}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 bg-slate-50 text-slate-700 hover:bg-blue-600 hover:text-white border border-gray-200 rounded-lg text-sm font-medium transition-colors"
                  >
                    {link.name}
                  </a>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 4: COMMUNITY LINKS */}
      <section>
        <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100 mb-6 border-b pb-2">
          Tautan Komunitas
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {data.community_links.map((link, idx) => (
            <div
              key={idx}
              className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex flex-col h-full"
            >
              <span className="text-[10px] uppercase font-bold text-blue-500 mb-1">
                {link.type}
              </span>
              <h3 className="font-bold text-gray-800 text-lg mb-2">
                {link.name}
              </h3>
              <p className="text-sm text-gray-500 mb-4 flex-1">
                {link.description}
              </p>

              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-auto w-full text-center px-4 py-2 bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-lg text-sm font-medium transition-colors"
              >
                Kunjungi Portal
              </a>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}