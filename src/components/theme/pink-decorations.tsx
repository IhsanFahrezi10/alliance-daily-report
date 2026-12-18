const FLOATING = [
  { emoji: "💕", top: "8%", left: "6%", delay: "0s", duration: "12s", size: 22 },
  { emoji: "✨", top: "15%", right: "10%", delay: "1.5s", duration: "10s", size: 18 },
  { emoji: "🌸", top: "45%", left: "4%", delay: "2s", duration: "14s", size: 20 },
  { emoji: "💗", bottom: "20%", right: "8%", delay: "0.8s", duration: "13s", size: 24 },
  { emoji: "✨", bottom: "8%", left: "12%", delay: "3s", duration: "11s", size: 16 },
  { emoji: "🌷", top: "65%", right: "5%", delay: "2.5s", duration: "15s", size: 20 },
];

export default function PinkDecorations() {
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
            animation: `decor-float-pink ${f.duration} ease-in-out ${f.delay} infinite`,
          }}
        >
          {f.emoji}
        </div>
      ))}
      <div
        className="absolute top-4 right-4 text-lg"
        style={{ animation: "decor-twinkle 3s ease-in-out infinite" }}
      >
        ✨
      </div>
      <div
        className="absolute bottom-4 left-4 text-lg"
        style={{ animation: "decor-twinkle 3s ease-in-out 1.5s infinite" }}
      >
        ✨
      </div>
    </div>
  );
}