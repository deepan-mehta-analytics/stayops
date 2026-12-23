// ── Photos at the top of the landing page ─────────────────
import Image from "next/image";                                          // resized for each screen

const HOMES = [                                                          // one label for each photo
  { label: "Beach villas", position: "left-[16.6%]" },
  { label: "Mountain cabins", position: "left-[50%]" },
  { label: "City apartments", position: "left-[83.3%]" },
];

export function PropertyBanner() {
  return (
    <div className="relative h-44 overflow-hidden sm:h-72">
      <Image src="/banner-properties.png" alt="A beach villa, a mountain cabin and a city apartment" fill priority sizes="100vw" className="object-cover object-center" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#c3cdd5] to-transparent sm:h-24" /> {/* soft change into the page */}
      {HOMES.map(({ label, position }) => (
        <span key={label} className={`absolute bottom-4 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#0c1c2c]/85 px-2.5 py-1 text-[11px] font-medium text-white sm:bottom-8 sm:px-3 sm:text-sm ${position}`}>{label}</span>
      ))}
    </div>
  );
}
