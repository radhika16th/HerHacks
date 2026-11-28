const RAIL = [
  { n: 1, title: "Opening", state: "done" },
  { n: 2, title: "Why decks drift", state: "done" },
  { n: 3, title: "Listening in real time", state: "live" },
  { n: 4, title: "Q&A routing", state: "next" },
  { n: 5, title: "Close", state: "next" },
];

const WAVE = [10, 18, 32, 22, 44, 30, 56, 24, 38, 16, 28, 46, 20, 34, 12, 26, 40, 18];

function Rail() {
  return (
    <div className="hidden border-r border-white/10 bg-[#0b1220] p-3 lg:block">
      <p className="mb-3 px-1 font-display text-[10px] uppercase tracking-[0.2em] text-white/35">Deck</p>
      <div className="space-y-1.5">
        {RAIL.map((s) => (
          <div
            key={s.n}
            className={`rounded-md border px-2.5 py-2 transition ${
              s.state === "live"
                ? "border-[#4f46e5] bg-[#4f46e5]/15"
                : "border-white/10 bg-white/[0.02]"
            }`}
          >
            <div className="flex items-center gap-2">
              <span className="font-display text-[10px] tabular-nums text-white/40">
                {String(s.n).padStart(2, "0")}
              </span>
              <span className="truncate text-[11px] text-white/75">{s.title}</span>
            </div>
            <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-white/10">
              <div
                className={s.state === "live" ? "h-full bg-[#10b981]" : "h-full bg-white/25"}
                style={{ width: s.state === "done" ? "100%" : s.state === "live" ? "62%" : "0%" }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Stage() {
  return (
    <div className="relative bg-[#090d16] p-3 sm:p-5">
      <div className="relative aspect-video w-full overflow-hidden rounded-md border border-white/10 bg-gradient-to-br from-[#111a2e] via-[#0d1424] to-[#0a0f1b]">
        <div className="absolute inset-0 flex flex-col justify-center px-[8%]">
          <p className="font-display text-[9px] uppercase tracking-[0.3em] text-[#10b981]">Slide 03</p>
          <h3 className="mt-2 font-display text-[clamp(1rem,3.2vw,2.1rem)] font-semibold leading-tight text-white">
            The room follows your voice
          </h3>
          <div className="mt-4 space-y-2">
            <div className="h-1.5 w-4/5 rounded-full bg-white/15" />
            <div className="h-1.5 w-3/5 rounded-full bg-white/10" />
            <div className="h-1.5 w-2/3 rounded-full bg-white/10" />
          </div>
        </div>

        <div className="absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-md border border-white/15 bg-[#090d16]/85 px-3 py-2 backdrop-blur">
          <div className="flex h-5 items-end gap-[2px]" aria-hidden="true">
            {WAVE.map((h, i) => (
              <span key={i} className="w-[2px] rounded-full bg-[#10b981]" style={{ height: `${h}%` }} />
            ))}
          </div>
          <p className="truncate text-[11px] leading-snug text-white/70">
            …and that&apos;s why the cue sits on the sentence, not the clock.
          </p>
        </div>
      </div>
    </div>
  );
}

function Panel() {
  return (
    <div className="hidden border-l border-white/10 bg-[#0b1220] p-3 lg:block">
      <p className="font-display text-[10px] uppercase tracking-[0.2em] text-white/35">Cue confidence</p>
      <div className="mt-2 flex items-end justify-between">
        <span className="font-display text-2xl font-semibold tabular-nums text-white">86%</span>
        <span className="mb-1 rounded-full bg-[#10b981]/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#10b981]">
          ready
        </span>
      </div>
      <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div className="h-full w-[86%] rounded-full bg-[#10b981]" />
      </div>

      <p className="mt-6 font-display text-[10px] uppercase tracking-[0.2em] text-white/35">Transcript</p>
      <div className="mt-2 space-y-2 text-[11px] leading-relaxed text-white/55">
        <p>So the deck is never ahead of you…</p>
        <p className="text-white/80">…and it&apos;s never dragging behind either.</p>
        <p>Every point gets said before the slide turns.</p>
      </div>

      <p className="mt-6 font-display text-[10px] uppercase tracking-[0.2em] text-white/35">Q&amp;A match</p>
      <div className="mt-2 rounded-md border border-[#4f46e5]/40 bg-[#4f46e5]/10 p-2.5">
        <p className="text-[11px] leading-snug text-white/70">“What about rooms with bad wifi?”</p>
        <p className="mt-2 flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wider text-[#a5b4fc]">
          → Slide 04 · Q&amp;A routing
        </p>
      </div>
    </div>
  );
}

export function StudioMock() {
  return (
    <div className="overflow-hidden rounded-lg border border-white/10 bg-[#0f172a] shadow-[0_40px_120px_-40px_rgba(79,70,229,0.55)]">
      <div className="flex items-center gap-2 border-b border-white/10 px-4 py-2.5">
        <span className="h-2 w-2 rounded-full bg-white/15" />
        <span className="h-2 w-2 rounded-full bg-white/15" />
        <span className="h-2 w-2 rounded-full bg-white/15" />
        <span className="ml-2 font-display text-[10px] uppercase tracking-[0.2em] text-white/40">
          Cueline studio · 24:18
        </span>
        <span className="ml-auto flex items-center gap-1.5 rounded-full bg-[#10b981]/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#10b981]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#10b981]" />
          listening
        </span>
      </div>
      <div className="grid lg:grid-cols-[180px_1fr_220px]">
        <Rail />
        <Stage />
        <Panel />
      </div>
    </div>
  );
}