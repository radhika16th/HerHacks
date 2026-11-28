import { ChevronLeft, ChevronRight, Flag, Mic, MessageSquareText, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import TranscriptPanel from "@/components/presenter/TranscriptPanel";

export default function PresenterControls({
  listening,
  onToggleListening,
  mode,
  onMode,
  autoCue,
  onToggleAuto,
  rehearsing,
  onStartRehearsal,
  onEndRehearsal,
  onPrev,
  onNext,
  canPrev,
  canNext,
  index,
  total,
  micError,
  supported,
  lines,
  interim,
}) {
  return (
    <div className="border-t border-white/10 bg-[#0b1220] px-2.5 py-2.5 sm:px-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-0.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={onPrev}
            disabled={!canPrev}
            aria-label="Previous slide"
            className="text-white/70 hover:bg-white/10 hover:text-white disabled:text-white/20"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <span className="font-display text-xs tabular-nums text-white/45">
            {index + 1}/{total}
          </span>
          <Button
            variant="ghost"
            size="icon"
            onClick={onNext}
            disabled={!canNext}
            aria-label="Next slide"
            className="text-white/70 hover:bg-white/10 hover:text-white disabled:text-white/20"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>

        <Button
          onClick={onToggleListening}
          disabled={!supported}
          className={
            listening
              ? "bg-[#10b981] text-[#04241a] hover:bg-[#0ea472]"
              : "bg-[#4f46e5] text-white hover:bg-[#4338ca]"
          }
        >
          {listening ? (
            <>
              <Square className="mr-1.5 h-3.5 w-3.5" /> Stop listening
            </>
          ) : (
            <>
              <Mic className="mr-1.5 h-3.5 w-3.5" /> Start listening
            </>
          )}
        </Button>

        <label className="flex cursor-pointer items-center gap-2 rounded-md border border-white/10 px-2.5 py-1.5">
          <Switch checked={autoCue} onCheckedChange={onToggleAuto} aria-label="Auto-advance" />
          <span className="text-[11px] text-white/60">Auto-advance</span>
        </label>

        <Button
          variant="ghost"
          size="sm"
          onClick={rehearsing ? onEndRehearsal : onStartRehearsal}
          className={
            rehearsing
              ? "border border-[#f59e0b]/40 bg-[#f59e0b]/15 text-[#fbbf24] hover:bg-[#f59e0b]/25 hover:text-[#fcd34d]"
              : "border border-white/10 text-white/70 hover:bg-white/10 hover:text-white"
          }
        >
          <Flag className="mr-1.5 h-3.5 w-3.5" />
          {rehearsing ? "End rehearsal" : "Rehearse"}
        </Button>

        <div className="flex rounded-md border border-white/10 p-0.5">
          {[
            { id: "present", label: "Presenting" },
            { id: "qa", label: "Q&A" },
          ].map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => onMode(option.id)}
              className={`rounded px-2.5 py-1 text-[11px] font-medium transition ${
                mode === option.id ? "bg-white text-[#0f172a]" : "text-white/55 hover:text-white"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <Drawer>
          <DrawerTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="text-white/60 hover:bg-white/10 hover:text-white lg:hidden"
            >
              <MessageSquareText className="mr-1.5 h-4 w-4" /> Transcript
            </Button>
          </DrawerTrigger>
          <DrawerContent className="border-white/10 bg-[#0b1220] text-white">
            <DrawerHeader>
              <DrawerTitle className="font-display text-base">Live transcript</DrawerTitle>
            </DrawerHeader>
            <div className="flex max-h-[60vh] min-h-[30vh] flex-col px-4 pb-6">
              <TranscriptPanel lines={lines} interim={interim} />
            </div>
          </DrawerContent>
        </Drawer>
      </div>

      {!supported && (
        <p className="mt-2 text-[11px] text-[#fca5a5]">
          This browser can&apos;t listen. Open the studio in Chrome or Edge to use live cueing.
        </p>
      )}
      {micError && <p className="mt-2 text-[11px] text-[#fca5a5]">{micError}</p>}
    </div>
  );
}