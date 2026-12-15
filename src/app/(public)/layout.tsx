import { Analytics } from "@vercel/analytics/next";

import { CustomCursor } from "@/components/animations/custom-cursor";
import { ExperienceProvider } from "@/components/animations/experience-provider";
import { InkTransition } from "@/components/animations/ink-transition";
import { SmoothScroll } from "@/components/animations/smooth-scroll";
import { CommandPaletteHost } from "@/components/features/command-palette/host";
import { EasterEggs } from "@/components/features/easter-eggs";
import { PageViewTracker } from "@/components/features/page-view-tracker";
import { SoundEffects } from "@/components/features/sound";
import { Footer } from "@/components/layout/footer";
import { Navbar } from "@/components/layout/navbar";
import { WhatsAppFab } from "@/components/layout/whatsapp-fab";
import { getNavigation } from "@/db/queries/sections";
import { getLastUpdated, getSiteSettings } from "@/db/queries/settings";

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const [settings, lastUpdated, nav] = await Promise.all([getSiteSettings(), getLastUpdated(), getNavigation()]);
  const ownerName = settings?.ownerName ?? "Srabani";

  return (
    <ExperienceProvider>
      <SmoothScroll />
      <Navbar ownerName={ownerName} main={nav.main} more={nav.more} />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer
        main={nav.main}
        more={nav.more}
        lastUpdated={lastUpdated}
        settings={{
          ownerName,
          email: settings?.email ?? "",
          socials: settings?.socials ?? [],
          availabilityNote: settings?.availabilityNote ?? "",
        }}
      />
      {settings?.showWhatsappFab && <WhatsAppFab number={settings.whatsappNumber} message={settings.whatsappMessage} />}
      <InkTransition />
      <CustomCursor />
      <CommandPaletteHost />
      <SoundEffects />
      <EasterEggs />
      <PageViewTracker />
      {/* Vercel Web Analytics (cookieless; public pages only, never /admin). */}
      <Analytics />
    </ExperienceProvider>
  );
}
