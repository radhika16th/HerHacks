import { useEffect, useRef, useState } from "react";

export function useGeminiNavigation(session, listening) {
  const [message, setMessage] = useState("");
  const latest = useRef(null);

  useEffect(() => {
    setMessage("");
    if (!listening) return;
    let timer;
    let pending;
    latest.current = session.getState().lines.at(-1)?.id;

    // Only new finalized speech triggers a decision. Group nearby fragments.
    async function decide() {
      const ticket = session.api.beginDecision();
      if (!ticket.enabled) return;
      const controller = new AbortController();
      pending = controller;
      const speech = session.getState().lines.slice(-3).map(line => line.text);
      try {
        const response = await fetch("/api/gemini/decide", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            currentIndex: ticket.currentIndex,
            mode: ticket.mode,
            slides: ticket.slides.map(({ index, title, text, cue }) => ({
              index, title, text: text.slice(0, 2000), cue: cue.slice(0, 1000)
            })),
            speech: speech.join("\n")
          })
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || "Gemini request failed.");
        if (!controller.signal.aborted) session.api.applyDecision(ticket, result.targetIndex);
      } catch (error) {
        if (!controller.signal.aborted) setMessage(error.message);
      }
    }

    const unsubscribe = session.api.subscribe(() => {
      const state = session.getState();
      const id = state.lines.at(-1)?.id;
      clearTimeout(timer);
      pending?.abort();
      setMessage("");
      if (id === latest.current) return;
      latest.current = id;
      if (id && state.enabled) timer = setTimeout(decide, 400);
    });
    return () => {
      unsubscribe();
      clearTimeout(timer);
      pending?.abort();
    };
  }, [session, listening]);
  return message;
}
