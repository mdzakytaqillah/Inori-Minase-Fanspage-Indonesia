"use client";

import { useState } from "react";

export default function ShareButton({
  blogId,
  title,
}: {
  blogId: number | string;
  title: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleShare = async () => {
    const url = `${window.location.origin}/blog/${blogId}`;

    if (navigator.share) {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // Fallback ke clipboard jika pengguna membatalkan dialog share
      }
    }

    await navigator.clipboard.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <button
      type="button"
      onClick={handleShare}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-gray-200 bg-slate-50 text-slate-600 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 transition-colors"
      title="Salin tautan artikel"
    >
      {copied ? "✓ Tautan Disalin" : "🔗 Bagikan"}
    </button>
  );
}