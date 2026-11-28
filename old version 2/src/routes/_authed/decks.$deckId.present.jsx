import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Loader2, Maximize2, Minimize2, X } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { usePresenter } from "@/hooks/usePresenter";
import { usePdfUrl } from "@/hooks/usePdfUrl";
import SlideStage from "@/components/presenter/SlideStage";
import SlideRail from "@/components/presenter/SlideRail";
import CuePanel from "@/components/presenter/CuePanel";
import PresenterControls from "@/components/presenter/PresenterControls";
import RehearsalSummary from "@/components/presenter/RehearsalSummary";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/decks/$deckId/present")({
  head: () => ({ meta: [{ title: "Presenting · Cueline" }] }),
  component: PresentPage,
});

const STATUS_LABEL = {
  idle: "paused",
  checking: "reading",
  hold: "still on this slide",
  ready: "advancing",
  end: "last slide",
};

const mmss = (total) =>
  `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;

function PresentPage() {
  const { deckId } = Route.useParams();
  const shellRef = useRef(null);

  const [deck, setDeck] = useState(null);
  const [slides, setSlides] = useState(null);
  const [failed, setFailed] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [isFull, setIsFull] = useState(false);
  const [report, setReport] = useState(null);

  const { url: pdfUrl } = usePdfUrl(deck?.file_uri);
  const presenter = usePresenter({ deckId, slides: slides ?? [] });
  const {
    index,
    current,
    nextSlide,
    mode,
    autoCue,
    cue,
    match,
    lines,
    listening,
    interim,
    micError,
    supported,
    engineError,
    toggleListening,
    switchMode,
    toggleAutoCue,
    next,
    prev,
    jump,
    rehearsing,
    startRehearsal,
    endRehearsal,
  } = presenter;

  const finishRehearsal = () => {
    const result = endRehearsal();
    if (result) setReport(result);
  };

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [deckRecord, slidePage] = await Promise.all([
          base44.entities.Deck.get(deckId),
          base44.entities.Slide.filter({ deck_id: deckId }, { sort: "page_number", limit: 300 }),
        ]);
        if (!alive) return;
        setDeck(deckRecord);
        setSlides(slidePage?.items ?? slidePage ?? []);
      } catch {
        if (alive) setFailed(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [deckId]);

  useEffect(() => {
    const timer = setInterval(() => setElapsed((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => setIsFull(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else shellRef.current?.requestFullscreen?.();
  };

  useEffect(() => {
    const onKey = (event) => {
      const tag = event.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || event.target?.isContentEditable) return;
      const key = event.key.toLowerCase();
      if (key === "arrowright" || key === " " || key === "pagedown") {
        event.preventDefault();
        next();
      } else if (key === "arrowleft" || key === "pageup") {
        event.preventDefault();
        prev();
      } else if (key === "m") {
        toggleListening();
      } else if (key === "q") {
        switchMode(mode === "qa" ? "present" : "qa");
      } else if (key === "a") {
        toggleAutoCue();
      } else if (key === "f") {
        toggleFullscreen();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev, toggleListening, switchMode, mode, toggleAutoCue]);

  const lastSpeech = [...lines].reverse().find((line) => line.kind === "speech")?.text ?? "";

  if (failed) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090d16] px-6">
        <div className="max-w-sm rounded-lg border border-white/10 bg-[#0b1220] p-8 text-center">
          <h1 className="font-display text-xl font-semibold text-white">This deck isn&apos;t here</h1>
          <p className="mt-2 text-sm text-white/50">It may have been deleted, or it belongs to another account.</p>
          <Button asChild className="mt-6">
            <Link to="/decks">Back to your decks</Link>
          </Button>
        </div>
      </div>
    );
  }

  if (!deck || !slides) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090d16] text-sm text-white/50">
        <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#10b981]" /> Opening your deck…
      </div>
    );
  }

  if (!slides.length) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090d16] px-6">
        <div className="max-w-sm rounded-lg border border-white/10 bg-[#0b1220] p-8 text-center">
          <h1 className="font-display text-xl font-semibold text-white">No slides in this deck</h1>
          <p className="mt-2 text-sm text-white/50">Upload the PDF again so Cueline can read the pages.</p>
          <Button asChild className="mt-6">
            <Link to="/decks">Back to your decks</Link>
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div ref={shellRef} className="flex h-[100dvh] flex-col overflow-hidden bg-[#090d16] text-white">
      <header className="flex items-center gap-3 border-b border-white/10 px-2.5 py-2 sm:px-4">
        <Button
          asChild
          variant="ghost"
          size="icon"
          className="text-white/50 hover:bg-white/10 hover:text-white"
        >
          <Link to="/decks/$deckId" params={{ deckId }} aria-label="Leave the studio">
            <X className="h-4 w-4" />
          </Link>
        </Button>
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-semibold text-white">{deck.name}</p>
          <p className="font-display text-[10px] uppercase tracking-[0.18em] text-white/35">
            Slide {index + 1} of {slides.length}
          </p>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <span
            className={`rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
              rehearsing
                ? "bg-[#f59e0b]/20 text-[#fbbf24]"
                : mode === "qa"
                  ? "bg-[#4f46e5]/20 text-[#a5b4fc]"
                  : "bg-white/10 text-white/50"
            }`}
          >
            {rehearsing ? "Rehearsal" : mode === "qa" ? "Q&A" : "Presenting"}
          </span>
          <span className="font-display text-xs tabular-nums text-white/40">{mmss(elapsed)}</span>
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleFullscreen}
            aria-label={isFull ? "Leave full screen" : "Full screen"}
            className="text-white/50 hover:bg-white/10 hover:text-white"
          >
            {isFull ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </Button>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[220px_1fr_320px]">
        <SlideRail slides={slides} index={index} confidence={cue.confidence ?? 0} onJump={jump} />

        <div className="flex min-h-0 flex-col">
          <div className="relative flex min-h-0 flex-1 items-center justify-center p-2 sm:p-4">
            <SlideStage
              url={pdfUrl}
              page={current?.page_number ?? 1}
              className="aspect-video max-h-full w-full max-w-[1500px]"
              placeholder="Preparing slide…"
            />

            {listening && (interim || lastSpeech) && (
              <div className="pointer-events-none absolute inset-x-3 bottom-4 sm:inset-x-8 sm:bottom-6">
                <div className="mx-auto max-w-3xl overflow-hidden rounded-md border border-white/15 bg-[#090d16]/80 px-3 py-2 backdrop-blur">
                  <p className="text-[12px] leading-snug text-white/75 sm:text-sm">
                    {interim || lastSpeech}
                  </p>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 border-t border-white/10 bg-[#090d16] px-3 py-2 lg:hidden">
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                cue.status === "ready"
                  ? "bg-[#10b981]/15 text-[#10b981]"
                  : "bg-white/10 text-white/50"
              }`}
            >
              {Math.round((cue.confidence ?? 0) * 100)}% · {STATUS_LABEL[cue.status] ?? "paused"}
            </span>
            {mode === "qa" && match?.title && (
              <span className="truncate text-[11px] text-[#a5b4fc]">→ {match.title}</span>
            )}
          </div>

          <PresenterControls
            listening={listening}
            onToggleListening={toggleListening}
            mode={mode}
            onMode={switchMode}
            autoCue={autoCue}
            onToggleAuto={toggleAutoCue}
            rehearsing={rehearsing}
            onStartRehearsal={startRehearsal}
            onEndRehearsal={finishRehearsal}
            onPrev={prev}
            onNext={next}
            canPrev={index > 0}
            canNext={index < slides.length - 1}
            index={index}
            total={slides.length}
            micError={micError || engineError}
            supported={supported}
            lines={lines}
            interim={interim}
          />
        </div>

        <CuePanel
          cue={cue}
          match={match}
          nextSlide={nextSlide}
          pdfUrl={pdfUrl}
          listening={listening}
          mode={mode}
          lines={lines}
          interim={interim}
        />
      </div>

      <RehearsalSummary
        report={report}
        deckName={deck.name}
        open={Boolean(report)}
        onOpenChange={(next) => !next && setReport(null)}
      />
    </div>
  );
}