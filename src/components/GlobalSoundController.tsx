"use client";

import { useEffect } from "react";
import { playUiClick } from "@/lib/jarvis-sfx";

/**
 * Delegated minimalistic UI micro-sound listener across reasonable interactive elements.
 * Automatically silenced when the 3D Nothing Ear case is closed!
 */
export default function GlobalSoundController() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const interactive = target.closest(
        'button, a[href], [role="tab"], [role="button"], summary, input[type="checkbox"]',
      ) as HTMLElement | null;

      if (!interactive) return;
      if (interactive.hasAttribute("disabled") || interactive.getAttribute("aria-disabled") === "true") {
        return;
      }
      if (interactive.dataset.sfx === "custom" || interactive.dataset.sfx === "none") {
        return;
      }

      playUiClick();
    };

    document.addEventListener("click", onClick, { passive: true });
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
