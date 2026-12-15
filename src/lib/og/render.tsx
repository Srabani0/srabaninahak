import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ImageResponse } from "next/og";

import { getSiteSettings } from "@/db/queries/settings";
import { isCloudinaryUrl } from "@/lib/cloudinary/loader";
import { siteUrl } from "@/lib/site";

export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

const HEX = /^#[0-9a-f]{6}$/i;

let fontsPromise: Promise<{ name: string; data: Buffer; weight: 400 | 600 | 700; style: "normal" }[]> | null = null;
function loadFonts() {
  const dir = join(process.cwd(), "assets", "fonts");
  fontsPromise ??= Promise.all([
    readFile(join(dir, "syne-latin-700-normal.woff")),
    readFile(join(dir, "syne-latin-400-normal.woff")),
    readFile(join(dir, "caveat-latin-600-normal.woff")),
  ]).then(([syneBold, syneRegular, caveat]) => [
    { name: "Syne", data: syneBold, weight: 700 as const, style: "normal" as const },
    { name: "Syne", data: syneRegular, weight: 400 as const, style: "normal" as const },
    { name: "Caveat", data: caveat, weight: 600 as const, style: "normal" as const },
  ]);
  return fontsPromise;
}

export interface OgInput {
  /** Handwritten kicker, e.g. "case study". */
  kicker: string;
  title: string;
  subtitle?: string | null;
  /** Small chip on the right, e.g. "National level". */
  badge?: string | null;
  /** Real screenshot. When given (and reachable) it fills the card, with the title on a strip below. */
  imageUrl?: string | null;
}

/** 1200×630 JPEG of a Cloudinary image as a data URI; null when it isn't Cloudinary or can't be fetched. */
async function loadShot(url: string | null | undefined): Promise<string | null> {
  if (!url || !isCloudinaryUrl(url)) return null;
  const [base, rest] = url.split("/upload/", 2) as [string, string];
  try {
    const res = await fetch(`${base}/upload/c_fill,g_north,w_1200,h_630,f_jpg,q_80/${rest}`);
    if (!res.ok) return null;
    return `data:image/jpeg;base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

/**
 * Branded "sketch → code" Open Graph card: paper, dot grid, ink card with offset shadow,
 * handwritten kicker and a hand-drawn underline in the admin-chosen accent colour.
 */
export async function renderOgImage({ kicker, title, subtitle, badge, imageUrl }: OgInput): Promise<ImageResponse> {
  const [fonts, settings, shot] = await Promise.all([loadFonts(), getSiteSettings().catch(() => null), loadShot(imageUrl)]);
  const accent = settings?.accentColor && HEX.test(settings.accentColor) ? settings.accentColor : "#FF5A3C";
  const owner = settings?.ownerName?.replace(/\s*\[.*?\]\s*/g, " ").trim() || "Srabani";
  const host = siteUrl.replace(/^https?:\/\//, "");
  const titleSize = title.length > 60 ? 54 : title.length > 36 ? 66 : 80;

  if (shot) {
    return new ImageResponse(
      (
        <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", backgroundColor: "#1A1A1A", fontFamily: "Syne" }}>
          {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- satori markup, never reaches the DOM */}
          <img src={shot} width={1200} height={630} style={{ position: "absolute", top: 0, left: 0 }} />
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "26px 48px", backgroundColor: "#FFFDF8", borderTop: `10px solid ${accent}`, color: "#1A1A1A" }}>
            <span style={{ display: "flex", fontSize: title.length > 30 ? 40 : 52, fontWeight: 700, letterSpacing: -1 }}>{title}</span>
            <span style={{ display: "flex", fontSize: 24, color: "#5B5750" }}>by {owner}</span>
          </div>
        </div>
      ),
      { ...OG_SIZE, fonts },
    );
  }

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          padding: 56,
          backgroundColor: "#F6F1E7",
          backgroundImage: "radial-gradient(circle, rgba(26,26,26,0.16) 1.6px, transparent 1.6px)",
          backgroundSize: "28px 28px",
          fontFamily: "Syne",
          color: "#1A1A1A",
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "48px 56px",
            backgroundColor: "#FFFDF8",
            border: "4px solid #1A1A1A",
            borderRadius: 36,
            boxShadow: "14px 14px 0 0 #1A1A1A",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontFamily: "Caveat", fontSize: 46, color: accent }}>{kicker}</span>
              {badge ? (
                <span
                  style={{
                    display: "flex",
                    fontSize: 20,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: 2,
                    padding: "8px 18px",
                    borderRadius: 999,
                    border: "3px solid #1A1A1A",
                    backgroundColor: accent,
                  }}
                >
                  {badge}
                </span>
              ) : null}
            </div>
            <div style={{ display: "flex", fontSize: titleSize, fontWeight: 700, lineHeight: 1.02, letterSpacing: -1.5, marginTop: 12, maxWidth: 1000 }}>{title}</div>
            <svg width="420" height="22" viewBox="0 0 420 22" style={{ marginTop: 14 }}>
              <path d="M4 14 C 90 4, 180 8, 250 10 S 370 14, 416 6" fill="none" stroke={accent} strokeWidth="7" strokeLinecap="round" />
            </svg>
            {subtitle ? <div style={{ display: "flex", fontSize: 28, fontWeight: 400, color: "#5B5750", marginTop: 18, maxWidth: 960, lineHeight: 1.3 }}>{subtitle.length > 140 ? `${subtitle.slice(0, 137)}…` : subtitle}</div> : null}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 24 }}>
            <span style={{ display: "flex", fontWeight: 700 }}>
              {owner}
              <span style={{ color: accent, marginLeft: 6 }}>✶</span>
            </span>
            <span style={{ display: "flex", color: "#5B5750" }}>{host}</span>
          </div>
        </div>
      </div>
    ),
    { ...OG_SIZE, fonts },
  );
}
