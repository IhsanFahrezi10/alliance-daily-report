const FLOATING = [
  { emoji: "🌿", top: "10%", left: "5%", delay: "0s", duration: "14s", size: 20 },
  { emoji: "🍃", top: "20%", right: "8%", delay: "2s", duration: "12s", size: 18 },
  { emoji: "🌱", top: "50%", left: "3%", delay: "1s", duration: "16s", size: 16 },
  { emoji: "🍀", bottom: "25%", right: "6%", delay: "3s", duration: "13s", size: 20 },
  { emoji: "🌿", bottom: "10%", left: "10%", delay: "0.5s", duration: "15s", size: 18 },
  { emoji: "🍃", top: "70%", right: "4%", delay: "2.5s", duration: "11s", size: 16 },
];

export default function ForestDecorations() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
      {FLOATING.map((f, i) => (
        <div
          key={i}
          className="absolute leading-none"
          style={{
            top: f.top,
            left: f.left,
            right: f.right,
            bottom: f.bottom,
            fontSize: f.size,
            opacity: 0,
            animation: `decor-float ${f.duration} ease-in-out ${f.delay} infinite`,
          }}
        >
          {f.emoji}
        </div>
      ))}
      <div
        className="absolute top-3 left-3 text-xl"
        style={{ animation: "decor-sway 5s ease-in-out infinite" }}
      >
        🌿
      </div>
      <div
        className="absolute bottom-3 right-3 text-xl"
        style={{ animation: "decor-sway 7s ease-in-out 2s infinite reverse" }}
      >
        🍃
      </div>
    </div>
  );
}