// Stacked layers, each twice as blurry and starting lower than the last. The strongest ones smear
// content sideways into a glow, so it looks like it melts along the bottom edge.
const LAYERS = [
  { blur: "backdrop-blur-[0.5px]", from: 0, to: 30 },
  { blur: "backdrop-blur-[1px]", from: 12, to: 44 },
  { blur: "backdrop-blur-[2px]", from: 24, to: 58 },
  { blur: "backdrop-blur-[4px]", from: 36, to: 70 },
  { blur: "backdrop-blur-[8px]", from: 48, to: 82 },
  { blur: "backdrop-blur-[16px]", from: 58, to: 92 },
  { blur: "backdrop-blur-[32px]", from: 68, to: 100 },
  { blur: "backdrop-blur-[64px]", from: 78, to: 110 },
];

// Fixed to the bottom of the screen. The body's bottom padding in layout.tsx keeps the end of the
// page clear of all but its faint top edge.
export function BottomBlur() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 bottom-0 z-20 h-36 sm:h-52">
      {LAYERS.map(({ blur, from, to }) => {
        // Eased stops, so no layer has a visible start or end.
        const at = (t: number) => `${from + (to - from) * t}%`;
        const mask = `linear-gradient(to bottom, transparent ${at(0)}, rgb(0 0 0 / 0.16) ${at(0.25)}, rgb(0 0 0 / 0.5) ${at(0.5)}, rgb(0 0 0 / 0.84) ${at(0.75)}, black ${at(1)})`;
        return <div key={from} className={`absolute inset-0 ${blur}`} style={{ maskImage: mask, WebkitMaskImage: mask }} />;
      })}
    </div>
  );
}
