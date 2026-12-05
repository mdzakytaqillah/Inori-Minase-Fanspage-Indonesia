// app/opengraph-image.tsx
import { ImageResponse } from "next/og";
import profile from "@/lib/profile.json";

export const alt = `${profile.name_global} Fanspage Indonesia`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background:
            "linear-gradient(135deg, #eff6ff 0%, #dbeafe 50%, #38bdf8 100%)",
          color: "#0f172a",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              padding: "10px 22px",
              borderRadius: "999px",
              background: "#0284c7",
              color: "#ffffff",
              fontSize: "24px",
              fontWeight: 700,
            }}
          >
            Fanspage & Ensiklopedia Indonesia
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "76px",
              fontWeight: 900,
              lineHeight: 1.1,
              color: "#0f172a",
            }}
          >
            {profile.name_global}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "40px",
              fontWeight: 700,
              color: "#0369a1",
            }}
          >
            {`${profile.name} • ${profile.nickname}`}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "26px",
              color: "#334155",
              marginTop: "8px",
            }}
          >
            Profil & Perjalanan Karir • Daftar Karakter Anime • Diskografi & Konser LIVE • Blog
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "2px solid rgba(15, 23, 42, 0.12)",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#1e293b",
            fontWeight: 600,
          }}
        >
          <span>{`${profile.name_global} Fanspage Indonesia`}</span>
          <span>Bahasa Indonesia</span>
        </div>
      </div>
    ),
    { ...size },
  );
}