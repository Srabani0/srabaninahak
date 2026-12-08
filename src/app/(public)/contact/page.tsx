import { ArrowUpRight, Mail } from "lucide-react";
import type { Metadata } from "next";

import { Magnetic } from "@/components/animations/magnetic";
import { Reveal } from "@/components/animations/reveal";
import { SocialIcon } from "@/components/layout/social-icon";
import { ContactForm } from "@/components/sections/contact/contact-form";
import { PageHeader } from "@/components/sections/page-header";
import { buttonVariants } from "@/components/ui/button";
import { CopyButton } from "@/components/ui/copy-button";
import { getSiteSettings } from "@/db/queries/settings";
import { cn, whatsappLink } from "@/lib/utils";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Contact", alternates: { canonical: "/contact" }, description: "Send a message, email or WhatsApp — I read every note." };

const availability = {
  open: { label: "Available for new work", dot: "bg-teal" },
  limited: { label: "Limited availability", dot: "bg-[#f59e0b]" },
  busy: { label: "Currently booked", dot: "bg-[#d93a1f]" },
} as const;

/** Contact form (saved to the admin inbox + emailed via Resend) beside direct email/WhatsApp channels. */
export default async function ContactPage() {
  const s = await getSiteSettings();
  if (!s) return null;
  const status = availability[s.availability];

  return (
    <>
      <PageHeader index="12" eyebrow="say hello" title="Let's talk" description="Have an idea, a role, or a rough sketch? I read every message.">
        <p className="inline-flex items-center gap-2.5 rounded-full border-2 border-fg bg-surface px-4 py-2 text-sm font-medium shadow-ink-sm">
          <span className={cn("size-2.5 rounded-full", status.dot)} aria-hidden />
          {status.label}
          {s.availabilityNote && <span className="text-muted">— {s.availabilityNote}</span>}
        </p>
      </PageHeader>

      <section className="container-page grid items-start gap-8 py-20 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]" aria-labelledby="write-heading">
        <div>
          <h2 id="write-heading" className="mb-6 font-hand text-3xl text-accent-ink">
            leave a note ✎
          </h2>
          <ContactForm ownerWhatsapp={s.whatsappNumber} ownerWhatsappMessage={s.whatsappMessage} />
        </div>

        <div className="grid gap-6 lg:pt-14">
          <Reveal className="flex flex-col rounded-[2rem] border-2 border-fg bg-surface p-7 shadow-ink">
            <Mail className="size-7" aria-hidden />
            <h2 className="mt-4 text-2xl font-bold">Email</h2>
            <p className="mt-1 text-sm text-muted">Best for project details and attachments.</p>
            <p className="mt-4 break-all font-display text-lg font-semibold">{s.email}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Magnetic>
                <a href={`mailto:${s.email}`} data-cursor="Open" className={buttonVariants({ size: "sm" })}>
                  Write an email <ArrowUpRight aria-hidden />
                </a>
              </Magnetic>
              <CopyButton value={s.email} label="Copy email" />
            </div>
          </Reveal>

          {s.whatsappNumber && (
            <Reveal delay={0.1} className="flex flex-col rounded-[2rem] border-2 border-fg bg-[#25D366]/15 p-7 shadow-ink">
              <SocialIcon platform="whatsapp" className="size-7" />
              <h2 className="mt-4 text-2xl font-bold">WhatsApp</h2>
              <p className="mt-1 text-sm text-muted">Quickest for a short chat — opens with a message ready to send.</p>
              <div className="mt-6">
                <Magnetic>
                  <a href={whatsappLink(s.whatsappNumber, s.whatsappMessage)} target="_blank" rel="noopener noreferrer" data-cursor="Open" className={buttonVariants({ variant: "ink", size: "sm" })}>
                    <SocialIcon platform="whatsapp" className="size-4" /> Chat on WhatsApp
                  </a>
                </Magnetic>
              </div>
            </Reveal>
          )}
        </div>
      </section>

      {s.socials.length > 0 && (
        <section className="container-page" aria-labelledby="elsewhere">
          <h2 id="elsewhere" className="font-hand text-3xl text-accent-ink">
            find me elsewhere
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-3">
            {s.socials.map((so) => (
              <li key={so.url}>
                <a href={so.url} target="_blank" rel="noopener noreferrer" data-cursor="Open" className="group flex items-center justify-between rounded-2xl border-2 border-fg px-5 py-4 font-semibold transition-colors hover:bg-fg hover:text-bg">
                  <span className="flex items-center gap-3">
                    <SocialIcon platform={so.platform} className="size-5" /> {so.label}
                  </span>
                  <ArrowUpRight className="size-5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
