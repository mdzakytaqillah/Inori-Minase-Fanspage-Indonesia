"use client";

import { useEffect } from "react";
import type { BlogEmbed } from "@/lib/blogHelper";

declare global {
  interface Window {
    twttr?: { widgets: { load: () => void } };
    instgrm?: { Embeds: { process: () => void } };
  }
}

export default function EmbedRenderer({ embed }: { embed: BlogEmbed }) {
  useEffect(() => {
    if (!embed?.source) return;

    if (embed.type === "tiktok-embed") {
      // Hapus script lama agar TikTok memproses ulang blockquote baru
      const existing = document.getElementById("tiktok-script");
      if (existing) existing.remove();
      const script = document.createElement("script");
      script.id = "tiktok-script";
      script.src = "https://www.tiktok.com/embed.js";
      script.async = true;
      document.body.appendChild(script);
    }

    if (embed.type === "twitter-tweet") {
      if (!document.getElementById("twitter-script")) {
        const script = document.createElement("script");
        script.id = "twitter-script";
        script.src = "https://platform.twitter.com/widgets.js";
        script.async = true;
        document.body.appendChild(script);
      } else if (window.twttr) {
        window.twttr.widgets.load();
      }
    }

    if (embed.type === "instagram-media") {
      if (!document.getElementById("instagram-script")) {
        const script = document.createElement("script");
        script.id = "instagram-script";
        script.src = "https://www.instagram.com/embed.js";
        script.async = true;
        document.body.appendChild(script);
      } else if (window.instgrm) {
        window.instgrm.Embeds.process();
      }
    }
  }, [embed]);

  if (!embed?.source) return null;

  switch (embed.type) {
    case "youtube-embed":
      return (
        <div className="aspect-video w-full rounded-lg overflow-hidden shadow-sm">
          <iframe
            width="100%"
            height="100%"
            src={embed.source}
            title="YouTube video embed"
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
      );

    case "facebook-embed": {
      const fbUrl = `https://www.facebook.com/plugins/video.php?height=314&href=${encodeURIComponent(embed.source)}`;
      return (
        <div className="w-full flex justify-center bg-white rounded-lg overflow-hidden shadow-sm">
          <iframe
            src={fbUrl}
            width="560"
            height="314"
            title="Facebook video embed"
            style={{ border: "none", overflow: "hidden" }}
            scrolling="no"
            frameBorder="0"
            allowFullScreen
            allow="autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share"
          />
        </div>
      );
    }

    case "tiktok-embed": {
      const tiktokVideoId = embed.source.split("?")[0].split("/").pop();
      return (
        <div className="w-full flex justify-center">
          <blockquote
            className="tiktok-embed"
            cite={embed.source}
            data-video-id={tiktokVideoId}
            style={{ maxWidth: "605px", minWidth: "325px" }}
          >
            <section />
          </blockquote>
        </div>
      );
    }

    case "twitter-tweet":
      return (
        <div className="w-full flex justify-center">
          <blockquote className="twitter-tweet">
            <a href={embed.source}>{embed.source}</a>
          </blockquote>
        </div>
      );

    case "instagram-media":
      return (
        <div className="w-full flex justify-center">
          <blockquote
            className="instagram-media"
            data-instgrm-permalink={embed.source}
            data-instgrm-version="14"
            style={{
              background: "#FFF",
              border: "0",
              borderRadius: "3px",
              boxShadow: "0 0 1px 0 rgba(0,0,0,0.5),0 1px 10px 0 rgba(0,0,0,0.15)",
              margin: "1px",
              maxWidth: "540px",
              minWidth: "326px",
              padding: "0",
              width: "99.375%",
            }}
          >
            <div style={{ padding: "16px" }}>
              <a
                href={embed.source}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-500 font-bold text-sm block text-center py-8"
              >
                Lihat postingan ini di Instagram
              </a>
            </div>
          </blockquote>
        </div>
      );

    default:
      return (
        <a
          href={embed.source}
          target="_blank"
          rel="noopener noreferrer"
          className="text-blue-600 hover:underline inline-flex items-center gap-2 font-medium"
        >
          Buka Tautan Media &rarr;
        </a>
      );
  }
}