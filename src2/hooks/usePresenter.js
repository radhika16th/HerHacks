import { useCallback, useEffect, useRef, useState } from "react";
import { cueSlide, matchSlide } from "@/lib/server-fns";
import { useLiveTranscript } from "@/hooks/useLiveTranscript";

const CUE_THRESHOLD = 0.6;
const MATCH_THRESHOLD = 0.45;
const QUESTION_PAUSE_MS = 1400;

const QUESTION_OPENERS =
  /^(what|who|whom|whose|when|where|why|how|which|can|could|would|should|do|does|did|is|are|was|were|have|has|had|will|any)\b/i;
const QUESTION_CUES =
  /\b(question|wondering|curious|clarify|explain|elaborate|expand on|more detail|talk about|ask(?:ing|ed)?)\b/i;

/** True when the heard speech reads as a question rather than the presenter talking. */
function looksLikeQuestion(text) {
  const cleaned = text.trim().replace(/\s+/g, " ");
  if (cleaned.split(" ").length < 4) return false;
  if (cleaned.endsWith("?")) return true;
  const tail = cleaned.split(" ").slice(-18).join(" ");
  return QUESTION_OPENERS.test(tail) || QUESTION_CUES.test(cleaned);
}

/**
 * Runs the live cue loop: hears the presenter, asks the cue engine whether the
 * current slide is finished, and routes audience questions to the right slide.
 */
export function usePresenter({ deckId, slides }) {
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState("present");
  const [autoCue, setAutoCue] = useState(true);
  const [cue, setCue] = useState({ status: "idle", confidence: 0, reason: "" });
  const [match, setMatch] = useState(null);
  const [lines, setLines] = useState([]);
  const [engineError, setEngineError] = useState(null);
  const [rehearsing, setRehearsing] = useState(false);

  const { listening, interim, error: micError, supported, start, stop } = useLiveTranscript();

  const indexRef = useRef(0);
  const modeRef = useRef("present");
  const autoRef = useRef(true);
  const slidesRef = useRef(slides);
  slidesRef.current = slides;

  const recentRef = useRef("");
  const pendingWordsRef = useRef(0);
  const lastEvalRef = useRef(0);
  const slideStartRef = useRef(Date.now());
  const evaluatingRef = useRef(false);
  const advancedAtRef = useRef(0);
  const seqRef = useRef(0);
  const rehearsalRef = useRef(null);
  const questionRef = useRef("");
  const questionTimerRef = useRef(null);
  const lastQuestionRef = useRef("");
  const matchingRef = useRef(false);

  const pushLine = useCallback((line) => {
    seqRef.current += 1;
    setLines((prev) => [...prev.slice(-60), { id: String(seqRef.current), ...line }]);
  }, []);

  const goTo = useCallback(
    (target, source = "manual", reason = "") => {
      const list = slidesRef.current;
      if (!list.length) return;
      const clamped = Math.max(0, Math.min(list.length - 1, target));
      if (clamped === indexRef.current) return;
      if (rehearsalRef.current) {
        const leaving = list[indexRef.current];
        rehearsalRef.current.steps.push({
          page: leaving?.page_number ?? null,
          title: leaving?.title ?? "",
          seconds: Math.max(0, Math.round((Date.now() - slideStartRef.current) / 1000)),
          source,
        });
      }
      indexRef.current = clamped;
      setIndex(clamped);
      slideStartRef.current = Date.now();
      pendingWordsRef.current = 0;
      recentRef.current = "";
      if (source !== "manual") advancedAtRef.current = Date.now();
      if (source !== "manual" && reason) {
        pushLine({ kind: source === "question" ? "question" : "cue", text: reason });
      }
    },
    [pushLine],
  );

  const evaluateCue = useCallback(async () => {
    const current = slidesRef.current[indexRef.current];
    if (!current || !recentRef.current.trim()) return;
    evaluatingRef.current = true;
    setCue((prev) => ({ ...prev, status: "checking" }));

    try {
      const result = await cueSlide({
        data: { deck_id: deckId, slide_id: current.id, transcript: recentRef.current },
      });
      if (result.at_end) {
        setCue({ status: "end", confidence: 0, reason: result.reason });
        return;
      }
      const ready = result.advance && result.confidence >= CUE_THRESHOLD;
      setCue({ status: ready ? "ready" : "hold", confidence: result.confidence, reason: result.reason });
      if (ready && Date.now() - advancedAtRef.current > 4000) {
        goTo(indexRef.current + 1, "cue", `Cued to slide ${result.next_page} — ${result.reason}`);
      }
    } catch {
      setEngineError("The cue engine didn't answer. Slide changes are still yours to make.");
    } finally {
      evaluatingRef.current = false;
    }
  }, [deckId, goTo]);

  const evaluateQuestion = useCallback(
    async (question) => {
      const heard = question.trim();
      if (!heard || matchingRef.current || heard === lastQuestionRef.current) return;
      matchingRef.current = true;
      lastQuestionRef.current = heard;
      setMatch({ status: "checking", question: heard });
      try {
        const result = await matchSlide({ data: { deck_id: deckId, question: heard } });
        setMatch({ status: "done", question: heard, ...result });
        if (result.slide_id && result.confidence >= MATCH_THRESHOLD) {
          const target = slidesRef.current.findIndex((slide) => slide.id === result.slide_id);
          if (target >= 0 && target !== indexRef.current) {
            goTo(target, "question", `Q&A → slide ${result.page_number}: ${result.reason}`);
          }
        }
      } catch {
        setMatch({
          status: "done",
          question: heard,
          slide_id: null,
          confidence: 0,
          reason: "Couldn't match that question.",
        });
      } finally {
        matchingRef.current = false;
        questionRef.current = "";
      }
    },
    [deckId, goTo],
  );

  /** Waits for the question to finish being spoken, then matches it once. */
  const scheduleQuestionCheck = useCallback(() => {
    clearTimeout(questionTimerRef.current);
    questionTimerRef.current = setTimeout(() => {
      if (modeRef.current !== "qa" || matchingRef.current) return;
      const heard = questionRef.current.trim();
      if (!looksLikeQuestion(heard)) return;
      evaluateQuestion(heard.slice(-600));
    }, QUESTION_PAUSE_MS);
  }, [evaluateQuestion]);

  const handleSpeech = useCallback(
    (text) => {
      const words = text.split(/\s+/).filter(Boolean).length;
      pushLine({ kind: "speech", text });
      recentRef.current = `${recentRef.current} ${text}`.slice(-2600).trim();
      pendingWordsRef.current += words;

      const now = Date.now();

      if (modeRef.current === "qa") {
        questionRef.current = `${questionRef.current} ${text}`.slice(-900).trim();
        scheduleQuestionCheck();
        return;
      }

      if (!autoRef.current || evaluatingRef.current) return;
      if (pendingWordsRef.current < 16) return;
      if (now - lastEvalRef.current < 6000) return;
      if (now - slideStartRef.current < 5000) return;

      lastEvalRef.current = now;
      pendingWordsRef.current = 0;
      evaluateCue();
    },
    [evaluateCue, pushLine, scheduleQuestionCheck],
  );

  const speechRef = useRef(handleSpeech);
  useEffect(() => {
    speechRef.current = handleSpeech;
  }, [handleSpeech]);

  useEffect(() => () => clearTimeout(questionTimerRef.current), []);

  const toggleListening = useCallback(() => {
    if (listening) {
      stop();
      return;
    }
    recentRef.current = "";
    pendingWordsRef.current = 0;
    lastEvalRef.current = 0;
    slideStartRef.current = Date.now();
    start((text) => speechRef.current(text));
  }, [listening, start, stop]);

  const switchMode = useCallback(
    (next) => {
      setMode(next);
      modeRef.current = next;
      setMatch(null);
      setCue({ status: "idle", confidence: 0, reason: "" });
      lastEvalRef.current = 0;
      pendingWordsRef.current = 0;
      questionRef.current = "";
      lastQuestionRef.current = "";
      clearTimeout(questionTimerRef.current);
      if (next === "qa") pushLine({ kind: "note", text: "Q&A mode — listening for questions" });
    },
    [pushLine],
  );

  const toggleAutoCue = useCallback(() => {
    setAutoCue((prev) => {
      autoRef.current = !prev;
      return !prev;
    });
  }, []);

  /** Starts a timed run-through from the first slide, with the mic listening. */
  const startRehearsal = useCallback(() => {
    rehearsalRef.current = { startedAt: Date.now(), steps: [] };
    setRehearsing(true);
    setMode("present");
    modeRef.current = "present";
    setMatch(null);
    setCue({ status: "idle", confidence: 0, reason: "" });
    setLines([]);
    indexRef.current = 0;
    setIndex(0);
    slideStartRef.current = Date.now();
    pendingWordsRef.current = 0;
    recentRef.current = "";
    lastEvalRef.current = 0;
    pushLine({ kind: "note", text: "Rehearsal started — talk as you would on stage" });
    start((text) => speechRef.current(text));
  }, [pushLine, start]);

  /** Ends the run-through and returns its timings, or null when none is running. */
  const endRehearsal = useCallback(() => {
    const session = rehearsalRef.current;
    if (!session) return null;
    rehearsalRef.current = null;
    setRehearsing(false);
    stop();
    const last = slidesRef.current[indexRef.current];
    const steps = [...session.steps];
    if (last) {
      steps.push({
        page: last.page_number ?? null,
        title: last.title ?? "",
        seconds: Math.max(0, Math.round((Date.now() - slideStartRef.current) / 1000)),
        source: "end",
      });
    }
    return {
      startedAt: session.startedAt,
      duration: Math.max(0, Math.round((Date.now() - session.startedAt) / 1000)),
      steps,
      totalSlides: slidesRef.current.length,
    };
  }, [stop]);

  const next = useCallback(() => goTo(indexRef.current + 1, "manual"), [goTo]);
  const prev = useCallback(() => goTo(indexRef.current - 1, "manual"), [goTo]);
  const jump = useCallback((target) => goTo(target, "manual"), [goTo]);

  return {
    index,
    current: slides[index] ?? null,
    nextSlide: slides[index + 1] ?? null,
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
    rehearsing,
    startRehearsal,
    endRehearsal,
    next,
    prev,
    jump,
  };
}