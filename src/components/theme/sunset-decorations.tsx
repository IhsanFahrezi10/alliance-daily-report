const FLOATING = [
  { emoji: "🌅", top: "8%", right: "6%", delay: "0s", duration: "10s", size: 22 },
  { emoji: "☀️", top: "20%", left: "5%", delay: "2s", duration: "14s", size: 18 },
  { emoji: "🔥", bottom: "20%", right: "5%", delay: "1s", duration: "12s", size: 16 },
];

export default function SunsetDecorations() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute -top-20 -right-20 w-[440px] h-[440px] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(251,146,60,0.16) 0%, rgba(239,68,68,0.06) 50%, transparent 70%)",
          animation: "decor-drift-x 12s ease-in-out infinite",
        }}
      />
      <div
        className="absolute -bottom-24 -left-16 w-[380px] h-[380px] rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(234,179,8,0.12) 0%, rgba(249,115,22,0.06) 50%, transparent 70%)",
          animation: "decor-drift-x 15s ease-in-out 4s infinite reverse",
        }}
      />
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
            animation: `decor-float-fade ${f.duration} ease-out ${f.delay} infinite`,
          }}
        >
          {f.emoji}
        </div>
      ))}
    </div>
  );
}