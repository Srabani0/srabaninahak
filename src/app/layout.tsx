import type { Metadata, Viewport } from "next";
import { Caveat, Inter, JetBrains_Mono, Syne } from "next/font/google";

import { ThemeProvider } from "@/components/layout/theme-provider";
import { getSiteSettings } from "@/db/queries/settings";
import { siteUrl } from "@/lib/site";
import { SITE_DEFAULTS } from "@/lib/site-config";
import { cn } from "@/lib/utils";
import "./globals.css";

const syne = Syne({ subsets: ["latin"], variable: "--font-syne", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", display: "swap" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains", display: "swap", preload: false });

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * Runs before first paint: decides whether motion is on (OS reduced-motion + stored recruiter mode)
 * so CSS "before" states never flash. If React hasn't hydrated within 3s (slow or failed JS), motion
 * is switched off so nothing stays hidden. Static string — no user input.
 */
const motionBootScript = `(function(){try{var d=document.documentElement,m=localStorage.getItem("sp:experience-mode"),r=matchMedia("(prefers-reduced-motion: reduce)").matches;d.dataset.mode=m==="recruiter"?"recruiter":"explorer";d.dataset.motion=!r&&m!=="recruiter"?"on":"off";setTimeout(function(){if(!d.dataset.hydrated)d.dataset.motion="off";},3000);}catch(e){}})();`;

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const name = settings?.ownerName || SITE_DEFAULTS.ownerName;
  const title = settings?.seo.title || `${name} — UI/UX Designer & Full-Stack Developer`;
  const description = settings?.seo.description || SITE_DEFAULTS.description;
  return {
    metadataBase: new URL(siteUrl),
    title: { default: title, template: `%s · ${name}` },
    description,
    applicationName: name,
    authors: [{ name, url: siteUrl }],
    creator: name,
    keywords: settings?.seo.keywords,
    openGraph: { type: "website", locale: "en_IN", siteName: name, title, description, url: siteUrl },
    twitter: { card: "summary_large_image", title, description },
    robots: { index: true, follow: true },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F6F1E7" },
    { media: "(prefers-color-scheme: dark)", color: "#0E1116" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getSiteSettings();
  // Admin-editable accent → CSS variable. Validated as a strict hex colour to avoid CSS injection.
  const accent = settings?.accentColor && HEX.test(settings.accentColor) ? settings.accentColor : null;

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn(syne.variable, inter.variable, caveat.variable, jetbrains.variable)}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionBootScript }} />
        {accent && <style>{`:root{--accent:${accent}}`}</style>}
      </head>
      <body className="paper-grain">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
