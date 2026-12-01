"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

export default function Navigation() {
  const pathname = usePathname();
  const [pendingPath, setPendingPath] = useState<string | null>(null);

  // Hentikan indikator loading segera setelah rute berhasil berpindah
  useEffect(() => {
    setPendingPath(null);
  }, [pathname]);

  // Fungsi pembantu untuk mengecek halaman aktif
  const isActive = (path: string) =>
    path === "/"
      ? pathname === "/"
      : pathname === path || pathname.startsWith(`${path}/`);

  const handleNavClick = (targetPath: string) => {
    if (pathname !== targetPath) {
      setPendingPath(targetPath);
    }
  };

  return (
    <>
      {/* TOP LOADING BAR GLOBAL */}
      {pendingPath && (
        <div
          aria-label="Memuat halaman"
          className="fixed top-0 left-0 right-0 h-1 z-[100] bg-blue-100 overflow-hidden"
        >
          <div className="h-full w-full bg-gradient-to-r from-sky-400 via-blue-600 to-sky-400 animate-pulse" />
        </div>
      )}

      <nav
        className="fixed bottom-0 left-0 w-full bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-800 flex flex-row items-center justify-around h-[72px] z-50
                          md:relative md:w-24 md:h-screen md:flex-col md:border-r md:border-t-0 shadow-sm transition-all"
      >
        <div className="flex flex-row w-full items-center justify-around md:flex-col md:h-full md:justify-center md:pt-24 md:gap-8">
          {/* Nav: Info */}
          <Link
            href="/"
            onClick={() => handleNavClick("/")}
            className={`flex flex-col items-center gap-1 hover:scale-110 transition-all ${
              isActive("/")
                ? "text-blue-600"
                : pendingPath === "/"
                  ? "text-blue-400 animate-pulse"
                  : "text-slate-400 hover:text-blue-600"
            }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-8 h-8"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z" />
            </svg>
            <span className="text-[11px] font-medium">Info</span>
          </Link>

          {/* Nav: Blog */}
          <Link
            href="/blog"
            onClick={() => handleNavClick("/blog")}
            className={`flex flex-col items-center gap-1 hover:scale-110 transition-all ${
              isActive("/blog")
                ? "text-blue-600"
                : pendingPath === "/blog"
                  ? "text-blue-400 animate-pulse"
                  : "text-slate-400 hover:text-blue-600"
            }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-8 h-8"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z" />
            </svg>
            <span className="text-[11px] font-medium">Blog</span>
          </Link>

          {/* Nav: Voicing */}
          <Link
            href="/voicing"
            onClick={() => handleNavClick("/voicing")}
            className={`flex flex-col items-center gap-1 hover:scale-110 transition-all ${
              isActive("/voicing")
                ? "text-blue-600"
                : pendingPath === "/voicing"
                  ? "text-blue-400 animate-pulse"
                  : "text-slate-400 hover:text-blue-600"
            }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-8 h-8"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M12 14c1.66 0 2.99-1.34 2.99-3L15 5c0-1.66-1.34-3-3-3S9 3.34 9 5v6c0 1.66 1.34 3 3 3zm5.3-3c0 3-2.54 5.1-5.3 5.1S6.7 14 6.7 11H5c0 3.41 2.72 6.23 6 6.72V21h2v-3.28c3.28-.48 6-3.3 6-6.72h-1.7z" />
            </svg>
            <span className="text-[11px] font-medium">Voicing</span>
          </Link>

          {/* Nav: Discography */}
          <Link
            href="/discography"
            onClick={() => handleNavClick("/discography")}
            className={`flex flex-col items-center gap-1 hover:scale-110 transition-all ${
              isActive("/discography")
                ? "text-blue-600"
                : pendingPath === "/discography"
                  ? "text-blue-400 animate-pulse"
                  : "text-slate-400 hover:text-blue-600"
            }`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-8 h-8"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 14.5c-2.49 0-4.5-2.01-4.5-4.5S9.51 7.5 12 7.5s4.5 2.01 4.5 4.5-2.01 4.5-4.5 4.5zm0-5.5c-.55 0-1 .45-1 1s.45 1 1 1 1-.45 1-1-.45-1-1-1z" />
            </svg>
            <span className="text-[11px] font-medium">Music</span>
          </Link>
        </div>
      </nav>
    </>
  );
}