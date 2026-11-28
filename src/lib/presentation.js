// One instance per presentation. Only explicit navigation or an adapter decision moves a slide.
export function createPresentation(deck, initialIndex = 0) {
  const sessionId = crypto.randomUUID();
  const listeners = new Set();
  let version = 0;
  let latestRequest = 0;
  let live = true;
  let run = null;
  let state = {
    index:
      Number.isInteger(initialIndex) && deck.slides[initialIndex]
        ? initialIndex
        : 0,
    mode: "present",
    enabled: true,
    lines: [],
    rehearsing: false,
  };

  function update(changes) {
    state = { ...state, ...changes };
    listeners.forEach((notify) => notify());
  }

  function record(source) {
    if (!run) return;
    const slide = deck.slides[state.index];
    run.steps.push({
      page: slide.page_number,
      title: slide.title,
      source,
      seconds: Math.round((Date.now() - run.entered) / 1000),
    });
    run.entered = Date.now();
  }

  function goTo(index, source = "manual") {
    if (
      !live ||
      !Number.isInteger(index) ||
      index < 0 ||
      index >= deck.slides.length
    )
      return false;
    if (index === state.index) return true;
    record(source);
    version++;
    update({ index });
    return true;
  }

  const api = {
    getContext() {
      return {
        sessionId,
        deckId: deck.id,
        deckName: deck.name,
        version,
        currentIndex: state.index,
        mode: state.mode,
        enabled: state.enabled,
        slides: deck.slides.map((s, index) => ({
          index,
          page: s.page_number,
          title: s.title,
          text: s.text,
          cue: s.cue || "",
          visualDescription: s.visualDescription || "",
        })),
        transcript: state.lines.map((line) => line.text).join(" "),
      };
    },
    // Capture a ticket before making an asynchronous model request.
    beginDecision() {
      return { ...api.getContext(), requestId: ++latestRequest };
    },
    applyDecision(ticket, targetIndex) {
      if (
        !live ||
        !state.enabled ||
        ticket?.sessionId !== sessionId ||
        ticket.version !== version ||
        ticket.requestId !== latestRequest
      )
        return false;
      latestRequest++; // A response can be consumed only once.
      if (targetIndex === null) return true;
      if (state.mode === "present" && targetIndex !== state.index + 1) return false;
      return goTo(targetIndex, "cue");
    },
    subscribe(notify) {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
  };
  return {
    api,
    getState: () => state,
    goTo,
    speech(text) {
      if (live && text.trim())
        update({
          lines: [
            ...state.lines.slice(-59),
            { id: crypto.randomUUID(), text, kind: "speech" },
          ],
        });
    },
    toggleAuto() {
      version++;
      update({ enabled: !state.enabled });
    },
    toggleMode() {
      version++;
      update({ mode: state.mode === "qa" ? "present" : "qa" });
    },
    startRehearsal() {
      version++;
      run = { started: Date.now(), entered: Date.now(), steps: [] };
      update({ index: 0, mode: "present", lines: [], rehearsing: true });
    },
    endRehearsal() {
      record("end");
      const report = {
        steps: run.steps,
        duration: Math.round((Date.now() - run.started) / 1000),
        totalSlides: deck.slides.length,
      };
      run = null;
      version++;
      update({ rehearsing: false });
      return report;
    },
    close() {
      live = false;
      version++;
      listeners.clear();
    },
  };
}