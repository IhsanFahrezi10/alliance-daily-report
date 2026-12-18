export default function ClassicDecorations() {
  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute top-0 left-0 w-16 h-16 border-r border-b border-brand-primary/20"
        style={{ animation: "decor-pulse-soft 6s ease-in-out infinite" }}
      />
      <div
        className="absolute bottom-0 right-0 w-16 h-16 border-l border-t border-brand-primary/20"
        style={{ animation: "decor-pulse-soft 6s ease-in-out 3s infinite" }}
      />
      <div
        className="absolute top-0 right-0 w-12 h-12 border-l border-b border-brand-primary/15"
        style={{ animation: "decor-pulse-soft 8s ease-in-out 1s infinite" }}
      />
      <div
        className="absolute bottom-0 left-0 w-12 h-12 border-r border-t border-brand-primary/15"
        style={{ animation: "decor-pulse-soft 8s ease-in-out 4s infinite" }}
      />
    </div>
  );
}