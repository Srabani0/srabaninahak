import { whatsappLink } from "@/lib/utils";
import { SocialIcon } from "./social-icon";

/** Floating WhatsApp button (hideable from admin settings). */
export function WhatsAppFab({ number, message }: { number: string; message: string }) {
  if (!number.replace(/\D/g, "")) return null;
  return (
    <a
      href={whatsappLink(number, message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      data-cursor="Open"
      className="no-print fixed bottom-4 right-4 z-40 grid size-12 place-items-center rounded-full border-2 border-fg bg-[#25D366] text-[#0b1f10] shadow-ink transition-transform hover:-translate-y-0.5 hover:rotate-6 sm:bottom-8 sm:right-8 sm:size-14"
    >
      <SocialIcon platform="whatsapp" className="size-6" />
    </a>
  );
}
