import { Loader2, Sparkles } from "lucide-react";
import SlideStage from "@/components/presenter/SlideStage";
import TranscriptPanel from "@/components/presenter/TranscriptPanel";

const PILL = {
  idle: { label: "paused", className: "bg-white/10 text-white/50" },
  checking: { label: "reading", className: "bg-[#f59e0b]/15 text-[#fbbf24]" },
  hold: { label: "still on this slide", className: "bg-white/10 text-white/60" },
  ready: { label: "advancing", className: "bg-[#10b981]/15 text-[#10b981]" },
  end: { label: "last slide", className: "bg-white/10 text-white/50" },
};

function Bars({ active }) {
  return (
    <div className="flex h-4 items-end gap-[2px]" aria-hidden="true">
      {[10, 16, 24, 14, 20, 12].map((height, i) => (
        <span
          key={i}
          className={`w-[3px] rounded-full ${active ? "animate-pulse bg-[#10b981]" : "bg-white/15"}`}
          style={{ height: `${height}px`, animationDelay: `${i * 120}ms` }}
        />
      ))}
    </div>
  );
}

export default function CuePanel({ cue, match, nextSlide, pdfUrl, listening, mode, lines, interim, threshold = 0.6 }) {
  const pill = PILL[cue.status] ?? PILL.idle;
  const percent = Math.round((cue.confidence ?? 0) * 100);

  return (
    <aside className="hidden min-h-0 flex-col gap-4 border-l border-white/10 bg-[#0b1220] p-4 lg:flex">
      <div>
        <div className="flex items-center justify-between">
          <p className="font-display text-[10px] uppercase tracking-[0.2em] text-white/40">Cue confidence</p>
          <Bars active={listening} />
        </div>
        <div className="mt-2 flex items-end justify-between">
          <span className="font-display text-3xl font-semibold tabular-nums leading-none text-white">
            {percent}%
          </span>
          <span className={`mb-0.5 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${pill.className}`}>
            {pill.label}
          </span>
        </div>
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-full rounded-full transition-all duration-500 ${cue.status === "ready" ? "bg-[#10b981]" : "bg-[#4f46e5]"}`}
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-2 text-[11px] leading-snug text-white/40">
          {cue.status === "checking" ? (
            <span className="flex items-center gap-1.5">
              <Loader2 className="h-3 w-3 animate-spin" /> Reading the room…
            </span>
          ) : (
            cue.reason || `Advances at ${Math.round(threshold * 100)}% or higher.`
          )}
        </p>
      </div>

      {mode === "qa" && (
        <div className="rounded-md border border-[#4f46e5]/40 bg-[#4f46e5]/10 p-3">
          <p className="flex items-center gap-1.5 font-display text-[10px] uppercase tracking-[0.2em] text-[#a5b4fc]">
            <Sparkles className="h-3 w-3" /> Q&amp;A match
          </p>
          {match?.question && (
            <p className="mt-2 border-l-2 border-white/15 pl-2 text-[11px] italic leading-snug text-white/45">
              “{match.question}”
            </p>
          )}
          {!match && <p className="mt-2 text-[11px] text-white/45">Waiting for a question…</p>}
          {match?.status === "checking" && (
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-white/45">
              <Loader2 className="h-3 w-3 animate-spin" /> Finding the slide…
            </p>
          )}
          {match?.status === "done" && (
            <>
              <p className="mt-2 text-[12px] font-medium text-white">
                {match.title ?? "No slide fits"}
              </p>
              <p className="mt-1 text-[11px] leading-snug text-white/50">
                {match.title
                  ? `${Math.round((match.confidence ?? 0) * 100)}% match · ${match.reason}`
                  : match.reason}
              </p>
            </>
          )}
        </div>
      )}

      <div>
        <p className="font-display text-[10px] uppercase tracking-[0.2em] text-white/40">Next up</p>
        {nextSlide ? (
          <>
            <SlideStage
              url={pdfUrl}
              page={nextSlide.page_number}
              className="mt-2 aspect-video w-full"
              placeholder="Next slide"
            />
            <p className="mt-1.5 truncate text-[11px] text-white/50">{nextSlide.title}</p>
          </>
        ) : (
          <p className="mt-2 rounded-md border border-dashed border-white/15 px-3 py-6 text-center text-[11px] text-white/35">
            End of deck
          </p>
        )}
      </div>

      <div className="flex min-h-0 flex-1 flex-col border-t border-white/10 pt-3">
        <p className="mb-2 font-display text-[10px] uppercase tracking-[0.2em] text-white/40">Live transcript</p>
        <TranscriptPanel lines={lines} interim={interim} />
      </div>
    </aside>
  );
}
