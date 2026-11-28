import { useEffect, useRef } from "react";
import { ArrowRight, HelpCircle, Mic } from "lucide-react";

const TONE = {
  speech: "text-white/55",
  cue: "text-[#10b981]",
  question: "text-[#a5b4fc]",
  note: "text-white/35 italic",
};

export default function TranscriptPanel({ lines, interim, emptyHint = "Start listening and your words appear here." }) {
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [lines.length, interim]);

  return (
    <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-1 text-[12px] leading-relaxed">
      {!lines.length && !interim && <p className="text-white/30">{emptyHint}</p>}
      {lines.map((line) => (
        <p key={line.id} className={`flex gap-1.5 ${TONE[line.kind] ?? TONE.speech}`}>
          {line.kind === "cue" && <ArrowRight className="mt-0.5 h-3 w-3 shrink-0" />}
          {line.kind === "question" && <HelpCircle className="mt-0.5 h-3 w-3 shrink-0" />}
          <span>{line.text}</span>
        </p>
      ))}
      {interim && (
        <p className="flex gap-1.5 text-white/35">
          <Mic className="mt-0.5 h-3 w-3 shrink-0" />
          <span>{interim}</span>
        </p>
      )}
      <div ref={endRef} />
    </div>
  );
}