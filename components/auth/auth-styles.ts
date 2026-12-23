// ── Look shared by the sign-in and new-password cards ─────
export const cardClass =
  "rounded-2xl border border-[#ffe6c4]/70 p-6 flex flex-col gap-4 text-[#eaf6ff] " +                 // edge and text
  "bg-[radial-gradient(90%_100%_at_50%_100%,#1c4664,#0c1c2c)] " +                                  // background
  "shadow-[inset_0_-2px_0_#ffe6c4,0_0_30px_rgba(214,142,40,0.38),0_22px_44px_-20px_rgba(12,28,44,0.7)]"; // shadow

export const headingClass = "font-[family-name:var(--font-poppins)] font-semibold text-xl text-white"; // card title
export const quietClass   = "text-[#a9c3d6] text-sm";                                               // explanations
export const labelClass   = "text-sm font-medium text-[#eaf6ff]";                                    // field names
export const linkClass    = "text-[#5ff0c0] hover:text-white transition-colors cursor-pointer";      // mint links

export const inputClass =
  "rounded-lg border border-[#96c8eb]/50 bg-[#0a1826] px-3 py-2.5 text-sm text-white [color-scheme:dark] " + // dark field, also when autofilled
  "focus:outline-none focus:ring-2 focus:ring-[#5ff0c0]/50 focus:border-[#5ff0c0] transition-all duration-150"; // clear focus

export const btnClass =
  "w-full py-2.5 rounded-full bg-[#00e5a0] hover:bg-[#5ff0c0] text-[#0f172a] font-semibold text-sm " + // StayOps mint, navy words
  "transition-all duration-150 hover:scale-[1.02] cursor-pointer " +                                  // small lift
  "disabled:bg-[#24506a] disabled:text-[#c5dae8] disabled:cursor-not-allowed disabled:hover:scale-100"; // clearly off, still readable

export const errorClass = "text-sm text-red-100 bg-red-950/70 border border-red-400/70 rounded-lg px-3 py-2"; // problem message
