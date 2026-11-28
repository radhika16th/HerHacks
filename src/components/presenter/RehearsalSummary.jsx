import { CheckCircle2, Mic, MousePointerClick, Timer } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

const mmss = (total) =>
  `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

const SOURCE = {
  cue: { label: "Auto", className: "bg-[#10b981]/15 text-[#10b981]" },
  manual: { label: "You", className: "bg-white/10 text-white/55" },
  question: { label: "Q&A", className: "bg-[#4f46e5]/20 text-[#a5b4fc]" },
  end: { label: "End", className: "bg-white/10 text-white/40" },
};

/** What the run-through looked like: how long each slide held, and who moved it on. */
export default function RehearsalSummary({ report, deckName, open, onOpenChange }) {
  if (!report) return null;

  const changes = report.steps.filter((step) => step.source !== "end");
  const auto = changes.filter((step) => step.source === "cue").length;
  const manual = changes.filter((step) => step.source === "manual").length;
  const slowest = [...report.steps].sort((a, b) => b.seconds - a.seconds)[0];

  const verdict = !changes.length
    ? "You ended before moving a slide — run it again and talk through the first one."
    : auto === 0
      ? "Auto-advance never fired. Check the mic is on and Auto-advance is switched on."
      : `Auto-advance moved ${auto} of ${changes.length} slide changes for you.`;

  const stats = [
    { icon: Timer, label: "Run time", value: mmss(report.duration) },
    { icon: Mic, label: "Auto-advanced", value: String(auto) },
    { icon: MousePointerClick, label: "You advanced", value: String(manual) },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border-white/10 bg-[#0b1220] text-white sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="font-display text-xl text-white">Rehearsal complete</DialogTitle>
          <DialogDescription className="text-white/50">
            {deckName ? `${deckName} · ` : ""}
            {report.steps.length} of {report.totalSlides} slides reached.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-3 gap-2">
          {stats.map(({ icon: Icon, label, value }) => (
            <div key={label} className="rounded-md border border-white/10 bg-white/[0.03] px-3 py-2.5">
              <Icon className="h-3.5 w-3.5 text-white/40" />
              <p className="mt-1.5 font-display text-lg font-semibold tabular-nums text-white">{value}</p>
              <p className="text-[10px] uppercase tracking-wider text-white/40">{label}</p>
            </div>
          ))}
        </div>

        <p className="flex items-start gap-2 rounded-md border border-[#10b981]/25 bg-[#10b981]/10 px-3 py-2 text-[12px] leading-snug text-[#6ee7b7]">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {verdict}
        </p>

        <div className="max-h-[40vh] overflow-y-auto rounded-md border border-white/10">
          {report.steps.map((step, i) => {
            const tone = SOURCE[step.source] ?? SOURCE.end;
            return (
              <div
                key={`${step.page}-${i}`}
                className="flex items-center gap-3 border-b border-white/5 px-3 py-2 last:border-0"
              >
                <span className="w-7 shrink-0 font-display text-[11px] tabular-nums text-white/35">
                  {step.page ?? "—"}
                </span>
                <span className="min-w-0 flex-1 truncate text-[12px] text-white/75">
                  {step.title || "Untitled slide"}
                </span>
                <span className="shrink-0 font-display text-[11px] tabular-nums text-white/45">
                  {mmss(step.seconds)}
                </span>
                <span
                  className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-medium uppercase tracking-wider ${tone.className}`}
                >
                  {tone.label}
                </span>
              </div>
            );
          })}
        </div>

        {slowest && slowest.seconds > 0 && (
          <p className="text-[11px] text-white/40">
            Longest slide: {slowest.title || `page ${slowest.page}`} at {mmss(slowest.seconds)}.
          </p>
        )}

        <Button onClick={() => onOpenChange(false)} className="w-full bg-[#4f46e5] text-white hover:bg-[#4338ca]">
          Back to the studio
        </Button>
      </DialogContent>
    </Dialog>
  );
}