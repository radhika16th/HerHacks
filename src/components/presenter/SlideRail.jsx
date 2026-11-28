export default function SlideRail({ slides, index, confidence, onJump }) {
  return (
    <aside className="hidden min-h-0 flex-col border-r border-white/10 bg-[#0b1220] lg:flex">
      <div className="flex items-center justify-between px-4 py-3">
        <p className="font-display text-[10px] uppercase tracking-[0.2em] text-white/40">Deck</p>
        <span className="font-display text-[10px] tabular-nums text-white/30">
          {index + 1}/{slides.length}
        </span>
      </div>
      <div className="no-scrollbar min-h-0 flex-1 space-y-1 overflow-y-auto px-2 pb-4">
        {slides.map((slide, i) => {
          const active = i === index;
          const done = i < index;
          return (
            <button
              key={slide.id}
              type="button"
              onClick={() => onJump(i)}
              className={`w-full rounded-md border px-2.5 py-2 text-left transition ${
                active
                  ? "border-[#4f46e5] bg-[#4f46e5]/15"
                  : "border-transparent bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.05]"
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`font-display text-[10px] tabular-nums ${active ? "text-[#a5b4fc]" : "text-white/35"}`}
                >
                  {String(slide.page_number).padStart(2, "0")}
                </span>
                <span className={`truncate text-[11px] ${active ? "text-white" : "text-white/65"}`}>
                  {slide.title}
                </span>
              </div>
              <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className={`h-full rounded-full ${done ? "bg-white/30" : active ? "bg-[#10b981]" : "bg-transparent"}`}
                  style={{ width: done ? "100%" : active ? `${Math.round(confidence * 100)}%` : "0%" }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </aside>
  );
}