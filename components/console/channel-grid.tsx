// ── Drawing: which channel earns the money for each home? ─
// The area of a circle is the money. The amount is written beside it.
import { channelLook } from "./channels";                                // colours

export type ChannelRevenue = { home: string; channel: string; revenue: number }; // one circle

export function ChannelGrid({ cells }: { cells: ChannelRevenue[] }) {
  const sum = (match: (cell: ChannelRevenue) => boolean) => cells.filter(match).reduce((total, cell) => total + cell.revenue, 0); // add up
  const byMoney = (names: string[], of: (cell: ChannelRevenue) => string) =>
    [...new Set(names)].sort((a, b) => sum((cell) => of(cell) === b) - sum((cell) => of(cell) === a)); // biggest first
  const homes = byMoney(cells.map((cell) => cell.home), (cell) => cell.home); // rows
  const channels = byMoney(cells.map((cell) => cell.channel), (cell) => cell.channel); // columns
  const most = Math.max(1, ...homes.flatMap((home) => channels.map((channel) => sum((cell) => cell.home === home && cell.channel === channel)))); // the biggest circle

  return (
    <div className="window overflow-x-auto p-4 sm:p-5" tabIndex={0} role="group" aria-label="Revenue for each home and channel">
      <div className="grid min-w-[520px] items-center gap-y-1" style={{ gridTemplateColumns: `10rem repeat(${channels.length}, 1fr)` }}>
        <span />
        {channels.map((channel) => <p key={channel} className="text-center text-sm font-semibold">{channelLook(channel).label}</p>)}
        {homes.map((home) => (
          <div key={home} className="contents">
            <p className="text-sm font-semibold">{home}</p>
            {channels.map((channel) => {
              const revenue = sum((cell) => cell.home === home && cell.channel === channel); // money of this circle
              const size = Math.sqrt(revenue / most) * 56;               // area, not width, follows the money
              return (
                <div key={channel} className="grid h-[62px] grid-cols-2 items-center gap-2 border-t border-white/10">
                  <span className="justify-self-end rounded-full" style={{ width: size, height: size, background: channelLook(channel).colour, boxShadow: `0 0 14px ${channelLook(channel).colour}66` }} />
                  <span className="text-sm">{revenue > 0 ? `$${Math.round(revenue).toLocaleString("en-US")}` : "None"}</span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
