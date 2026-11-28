import { FinalSlideQr } from "@/components/HandoutQr";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Link, useLoaderData, useLocation } from "react-router-dom";
import { createPresentation } from "@/lib/presentation";
import { useLiveTranscript } from "@/hooks/useLiveTranscript";
import { useGeminiNavigation } from "@/hooks/useGeminiNavigation";
import SlideStage from "@/components/presenter/SlideStage";
import SlideRail from "@/components/presenter/SlideRail";
import TranscriptPanel from "@/components/presenter/TranscriptPanel";
import RehearsalSummary from "@/components/presenter/RehearsalSummary";

export default function Present() {
  const { deck, file } = useLoaderData();
  const { state } = useLocation();
  return (
    <Studio key={deck.id} deck={deck} file={file} initialIndex={state?.index} />
  );
}

function Studio({ deck, file, initialIndex }) {
  const [session] = useState(() => createPresentation(deck, initialIndex));
  const { index, mode, enabled, lines, rehearsing } = useSyncExternalStore(
    session.api.subscribe,
    session.getState,
  );
  const { start, stop, listening, interim, error, supported } =
    useLiveTranscript();
  const { message: geminiError, onSpeech } = useGeminiNavigation(session, listening);
  const [report, setReport] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [fullscreenError, setFullscreenError] = useState("");
  const shell = useRef(null);

  useLayoutEffect(() => {
    window.qdeck = session.api;
    window.cueline = session.api; // Compatibility with existing presentation integrations.
    return () => {
      delete window.qdeck;
      delete window.cueline;
      session.close();
    };
  }, [session]);

  useEffect(() => {
    const began = Date.now();
    const timer = setInterval(
      () => setElapsed(Math.floor((Date.now() - began) / 1000)),
      1000,
    );
    return () => clearInterval(timer);
  }, []);

  async function fullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await shell.current.requestFullscreen();
    } catch {
      setFullscreenError("Fullscreen is unavailable in this browser.");
    }
  }

  useEffect(() => {
    function keydown(event) {
      if (
        event.ctrlKey ||
        event.altKey ||
        event.metaKey ||
        event.target?.closest(
          'input,textarea,[role="dialog"],[contenteditable=true]',
        )
      )
        return;
      const key = event.key.toLowerCase();
      if (key === " " && event.target?.closest("button,a")) return;
      if (["arrowright", "pagedown", " "].includes(key))
        session.goTo(session.getState().index + 1);
      else if (["arrowleft", "pageup"].includes(key))
        session.goTo(session.getState().index - 1);
      else if (key === "m") listening ? stop() : start(session.speech, onSpeech);
      else if (key === "q") session.toggleMode();
      else if (key === "a") session.toggleAuto();
      else if (key === "f") void fullscreen();
      else return;
      event.preventDefault();
    }
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  }, [session, listening, start, stop, onSpeech]);

  function rehearsal() {
    if (rehearsing) {
      stop();
      setReport(session.endRehearsal());
    } else {
      session.startRehearsal();
      if (supported) start(session.speech, onSpeech);
    }
  }

  return (
    <div
      ref={shell}
      className="studio flex h-[100dvh] flex-col bg-[#090d16] text-white"
    >
      <header className="flex items-center gap-4 border-b border-white/10 px-4 py-3">
        <Link aria-label="Leave the studio" to={`/decks/${deck.id}`}>
          ← Outline
        </Link>
        <strong className="truncate">{deck.name}</strong>
        <time className="ml-auto tabular-nums">
          {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, "0")}
        </time>
        <button onClick={fullscreen}>Fullscreen</button>
      </header>
      <main className="grid min-h-0 flex-1 lg:grid-cols-[200px_1fr]">
        <SlideRail slides={deck.slides} index={index} onJump={session.goTo} />
        <div className="flex min-h-0 flex-col gap-3 p-3">
          <div className="relative flex min-h-0 flex-1 flex-col">
            <SlideStage file={file} page={index + 1} className="min-h-0 flex-1" />
          </div>
          <div className="relative flex flex-wrap items-center gap-2">
            <button
              disabled={index === 0}
              onClick={() => session.goTo(index - 1)}
            >
              Previous
            </button>
            <span aria-live="polite">
              Slide {index + 1} of {deck.slides.length}
            </span>
            <button
              disabled={index === deck.slides.length - 1}
              onClick={() => session.goTo(index + 1)}
            >
              Next
            </button>
            <button
              disabled={!supported}
              onClick={() => (listening ? stop() : start(session.speech, onSpeech))}
            >
              {listening ? "Stop listening" : "Start listening"}
            </button>
            <button onClick={rehearsal}>
              {rehearsing ? "End rehearsal" : "Rehearse"}
            </button>
            <button aria-pressed={mode === "qa"} onClick={session.toggleMode}>
              Q&amp;A mode
            </button>
            <button aria-pressed={enabled} onClick={session.toggleAuto}>
              External navigation {enabled ? "on" : "paused"}
            </button>
            {index === deck.slides.length - 1 && (
              <details className="group">
                <summary className="cursor-pointer list-none rounded border border-white/30 px-3 py-2 text-sm focus-visible:outline [&::-webkit-details-marker]:hidden">
                  <span className="group-open:hidden">Show QR</span>
                  <span className="hidden group-open:inline">Hide QR</span>
                </summary>

                {/* Show the existing handout QR just above the button. */}
                <div className="absolute bottom-full right-0 z-20 mb-2 w-max [&>figure]:static">
                  <FinalSlideQr deckId={deck.id} />
                </div>
              </details>
            )}
          </div>
          <details className="max-h-[25vh] overflow-auto">
            <summary>Live transcript</summary>
            <TranscriptPanel lines={lines} interim={interim} />
          </details>
          {listening && interim && <p className="text-sm">{interim}</p>}
          {geminiError && <p role="status" className="text-sm text-amber-200">{geminiError}</p>}
          {(!supported || error || fullscreenError) && (
            <p role="status" className="text-sm text-amber-200">
              {error ||
                fullscreenError ||
                "Microphone transcription is unavailable in this browser."}
            </p>
          )}
        </div>
      </main>
      <RehearsalSummary
        report={report}
        deckName={deck.name}
        open={!!report}
        onOpenChange={(open) => {
          if (!open) setReport(null);
        }}
      />
    </div>
  );
}
