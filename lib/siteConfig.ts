export function getSiteUrl(): string {
  // 1. Prioritas utama jika custom domain sudah diatur di Vercel Env
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "");
  }
  // 2. Otomatis pakai domain produksi aktif bawaan Vercel
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  // 3. Fallback untuk preview deployment Vercel
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }
  // 4. Fallback lokal saat development
  return "http://localhost:3000";
}