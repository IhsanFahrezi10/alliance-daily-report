const STARS = [
  { emoji: "✦", top: "8%", left: "12%", delay: "0s", duration: "4s", size: 14 },
  { emoji: "⭐", top: "15%", right: "15%", delay: "1s", duration: "6s", size: 12 },
  { emoji: "✦", top: "40%", left: "6%", delay: "2s", duration: "5s", size: 10 },
  { emoji: "🌙", top: "12%", right: "6%", delay: "0.5s", duration: "8s", size: 20 },
  { emoji: "✦", bottom: "30%", right: "12%", delay: "1.5s", duration: "4.5s", size: 12 },
  { emoji: "⭐", bottom: "15%", left: "8%", delay: "3s", duration: "5.5s", size: 10 },
  { emoji: "✦", top: "60%", right: "8%", delay: "2.5s", duration: "3.5s", size: 8 },
  { emoji: "✦", top: "75%", left: "15%", delay: "0.8s", duration: "6s", size: 10 },
];

export default function MidnightDecorations() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
      {STARS.map((s, i) => (
        <div
          key={i}
          className="absolute leading-none"
          style={{
            top: s.top,
            left: s.left,
            right: s.right,
            bottom: s.bottom,
            fontSize: s.size,
            animation: `decor-twinkle ${s.duration} ease-in-out ${s.delay} infinite`,
          }}
        >
          {s.emoji}
        </div>
      ))}
      <div
        className="absolute -top-32 -right-32 w-96 h-96 rounded-full"
        style={{
          background: "radial-gradient(circle, rgba(124,58,237,0.16) 0%, transparent 70%)",
          animation: "decor-glow 8s ease-in-out infinite",
        }}
      />
      <div
        className="absolute -bottom-32 -left-32 w-80 h-80 rounded-full"
        style={{
          background: "radial-gradient(circle, rgba(167,139,250,0.12) 0%, transparent 70%)",
          animation: "decor-glow 10s ease-in-out 3s infinite",
        }}
      />
    </div>
  );
}