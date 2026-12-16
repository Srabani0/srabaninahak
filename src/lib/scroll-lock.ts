import { getLenis } from "@/components/animations/smooth-scroll";

let locks = 0;
let previousOverflow = "";

/**
 * Locks page scrolling while an overlay (mobile menu, modal, command palette) is open and returns
 * the release function. Locks are counted, so overlays can open and close in any order without
 * leaving the page stuck.
 */
export function lockScroll(): () => void {
  if (locks++ === 0) {
    previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    getLenis()?.stop();
  }
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--locks > 0) return;
    document.body.style.overflow = previousOverflow;
    getLenis()?.start();
  };
}
