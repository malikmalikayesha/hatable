import { ImageResponse } from "next/og";
import { hatabilityLabel } from "@/lib/ai/schemas";
import { getRoast } from "@/lib/store";

export const alt = "Hatable roast score";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Fetches a Google font subset as TTF (the format the OG renderer accepts). */
async function googleFont(family: string, weight: number, text: string): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=${family}:wght@${weight}&text=${encodeURIComponent(text)}`,
    ).then((r) => r.text());
    const src = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    return src ? await fetch(src).then((r) => r.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const roast = await getRoast(id);
  const host = roast ? new URL(roast.url).hostname.replace(/^www\./, "") : "your app";
  const score = roast?.result.hatability ?? 0;
  const verdict = roast?.result.verdict ?? "Get roasted at hatable.";
  const label = hatabilityLabel(score).toUpperCase();
  const vibe = roast?.result.vibe_coded ?? 0;

  const displayText = `${score}/100${label}HATABLE${host}0123456789%VIBE-CODED`;
  const [anton, archivo] = await Promise.all([
    googleFont("Anton", 400, displayText),
    googleFont("Archivo", 700, `“”${verdict}${host}`),
  ]);
  const fonts = [
    anton && { name: "Anton", data: anton, weight: 400 as const, style: "normal" as const },
    archivo && { name: "Archivo", data: archivo, weight: 700 as const, style: "normal" as const },
  ].filter(Boolean) as { name: string; data: ArrayBuffer; weight: 400 | 700; style: "normal" }[];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: "#0d0d0c",
          color: "#f2ede3",
          padding: "56px 64px",
          fontFamily: "Archivo",
          position: "relative",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 28 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontFamily: "Anton", fontSize: 40, letterSpacing: 1 }}>
            <svg width="44" height="44" viewBox="0 0 64 64">
              <path
                d="M32 55C12 41 6 31 6 22C6 14 12 9 19.5 9C25 9 29 12 32 16C35 12 39 9 44.5 9C52 9 58 14 58 22C58 31 52 41 32 55Z"
                fill="#ff3d1f"
              />
              <polyline points="32,15 26.5,25 35,31.5 28.5,41 32,50" fill="none" stroke="#0d0d0c" strokeWidth="4.5" />
            </svg>
            HATABLE
          </div>
          <div style={{ color: "#a39e94" }}>{host}</div>
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: 36, marginTop: 30 }}>
          <div style={{ display: "flex", alignItems: "flex-end", fontFamily: "Anton", color: "#ff3d1f", fontSize: 240, lineHeight: 0.85 }}>
            {score}
            <span style={{ fontSize: 80, color: "#a39e94", marginBottom: 14 }}>/100</span>
          </div>
          <div
            style={{
              display: "flex",
              fontFamily: "Anton",
              fontSize: 50,
              color: "#ff3d1f",
              border: "6px solid #ff3d1f",
              borderRadius: 12,
              padding: "4px 22px",
              transform: "rotate(-7deg)",
              marginBottom: 40,
            }}
          >
            {label}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            marginTop: 34,
            fontSize: verdict.length > 90 ? 38 : 46,
            lineHeight: 1.2,
            borderLeft: "8px solid #ff3d1f",
            paddingLeft: 26,
            maxWidth: 1060,
          }}
        >
          “{verdict}”
        </div>

        <div
          style={{
            position: "absolute",
            left: 64,
            right: 64,
            bottom: 44,
            display: "flex",
            alignItems: "center",
            gap: 18,
            fontFamily: "Anton",
            fontSize: 26,
            color: "#a39e94",
          }}
        >
          VIBE-CODED {vibe}%
          <div style={{ display: "flex", flex: 1, height: 14, background: "#22211e" }}>
            <div style={{ width: `${vibe}%`, background: "#e4ff3c" }} />
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: fonts.length ? fonts : undefined },
  );
}
