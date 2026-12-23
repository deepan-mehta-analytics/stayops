// ── Card hover effect ─────────────────────────────────────
"use client";                                                            // listens to the mouse
import { useEffect } from "react";                                       // start and stop listening

export function CornerLight() {
  useEffect(() => {
    function follow(event: PointerEvent) {
      const card = (event.target as Element).closest?.<HTMLElement>(".panel"); // the card under the mouse
      if (!card) return;                                                 // not over a card
      const box = card.getBoundingClientRect();                          // where the card is
      card.style.setProperty("--mouse-x", `${event.clientX - box.left}px`); // sideways
      card.style.setProperty("--mouse-y", `${event.clientY - box.top}px`);  // up and down
    }
    document.addEventListener("pointermove", follow, { passive: true }); // one listener for every card
    return () => document.removeEventListener("pointermove", follow);    // stop when the console closes
  }, []);
  return null;                                                           // draws nothing itself
}
