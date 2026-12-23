// ── Card beside whatever the visitor points at ────────────
"use client";                                                            // follows the mouse and the keyboard
import { useEffect, useState } from "react";                             // what is shown now

type Box = { left: number; top: number; bottom: number };                // place on the screen
const placeOf = (element: Element): Box => {                              // measured now
  const row = (element.closest("[data-card-outside]") ?? element).getBoundingClientRect(); // never cover the rest of this row
  return { left: element.getBoundingClientRect().left, top: row.top, bottom: row.bottom };
};

export function useHoverCard<Choice>() {
  const [shown, setShown] = useState<{ choice: Choice; element: Element; box: Box } | null>(null); // nothing at first

  useEffect(() => {
    if (!shown) return;                                                  // nothing to look after
    const move = () => setShown((now) => now && { ...now, box: placeOf(now.element) }); // stay beside it
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setShown(null); }; // Escape closes
    window.addEventListener("scroll", move, true);                       // any scrolling area
    window.addEventListener("keydown", close);
    return () => {
      window.removeEventListener("scroll", move, true);                  // tidy up
      window.removeEventListener("keydown", close);
    };
  }, [shown]);

  const show = (choice: Choice) => (event: { currentTarget: Element }) =>
    setShown({ choice, element: event.currentTarget, box: placeOf(event.currentTarget) }); // open beside it
  const hide = () => setShown(null);                                     // close
  const pointAt = (choice: Choice) => ({                                 // mouse, keyboard and touch
    onPointerEnter: show(choice), onFocus: show(choice), onClick: show(choice), onPointerLeave: hide, onBlur: hide,
  });
  return { shown, pointAt };
}

export function HoverCard({ box, title, colour, facts }: { box: Box; title: string; colour: string; facts: string[] }) {
  const above = box.bottom + 210 > window.innerHeight;                   // no room below
  return (
    <div
      aria-hidden                                                        // the button already says the same words
      className="pointer-events-none fixed z-50 w-72 rounded-xl border-2 bg-[#0c1c2c] p-3.5 text-left text-sm font-normal leading-relaxed text-[#eaf6ff]"
      style={{
        left: Math.max(8, Math.min(box.left, window.innerWidth - 304)),  // inside the screen
        ...(above ? { bottom: window.innerHeight - box.top + 10 } : { top: box.bottom + 10 }),
        borderColor: colour, boxShadow: `0 0 30px -4px ${colour}, 0 20px 40px -14px #000`,
      }}
    >
      <p className="mb-1 text-base font-semibold">{title}</p>
      <ul className="list-disc space-y-0.5 pl-4">{facts.map((fact) => <li key={fact}>{fact}</li>)}</ul>
    </div>
  );
}
