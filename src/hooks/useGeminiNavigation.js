import { useCallback, useEffect, useRef, useState } from "react";

async function post(path, payload, signal) {
  const res = await fetch("/api/gemini/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });
  const data = await res.json();
  if (!res.ok)
    throw Object.assign(new Error(data.error || "Gemini request failed."), {
      status: res.status,
    });
  return data;
}

function sentences(text) {
  return (text.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [])
    .map((s) => s.trim())
    .filter(Boolean);
}

export function useGeminiNavigation(session, listening) {
  const [message, setMessage] = useState("");
  const source = useRef(null);
  const outline = useRef(null);
  const onSpeech = useCallback((update) => source.current?.(update), []);

  // Keep the same reference when the mic is paused and restarted.
  useEffect(() => {
    const lifetime = new AbortController();
    let ready;
    outline.current = (refresh = false) => {
      if (!ready || refresh) {
        const slides = session.api
          .getContext()
          .slides.map(({ index, title, text, cue, visualDescription }) => ({
            index,
            title,
            text: text.slice(0, 2000),
            cue: cue.slice(0, 1000),
            visualDescription,
          }));
        ready = post("outline", { slides }, lifetime.signal).catch((error) => {
          ready = null;
          throw error;
        });
      }
      return ready;
    };
    return () => {
      lifetime.abort();
      outline.current = null;
    };
  }, [session]);

  useEffect(() => {
    setMessage("");
    if (!listening) return;
    let timer, pending, current, scheduled, consumed;
    let history = [];
    let queuedSince = 0;
    let previous = session.getState();
    function cancel() {
      clearTimeout(timer);
      pending?.abort();
      pending = null;
    }

    async function decide(update, speech) {
      const ticket = session.api.beginDecision();
      if (!ticket.enabled) return;
      const controller = new AbortController();
      pending = controller;
      try {
        let context = await outline.current();
        controller.signal.throwIfAborted();
        const payload = {
          currentIndex: ticket.currentIndex,
          mode: ticket.mode,
          final: update.final,
          speech,
        };
        let result;
        try {
          result = await post(
            "decide",
            { ...context, ...payload },
            controller.signal,
          );
        } catch (error) {
          if (error.status !== 410 || controller.signal.aborted) throw error;
          context = await outline.current(true);
          controller.signal.throwIfAborted();
          result = await post(
            "decide",
            { ...context, ...payload },
            controller.signal,
          );
        }
        if (!controller.signal.aborted) {
          session.api.applyDecision(ticket, result.targetIndex);
          setMessage("");
        }
      } catch (error) {
        if (!controller.signal.aborted) setMessage(error.message);
      }
    }

    function receive(update) {
      const text = update.text.trim();
      if (current?.id !== update.id) {
        if (current?.final)
          history = [...history, ...sentences(current.text)].slice(-2);
        cancel();
        scheduled = null;
        queuedSince = 0;
      }
      current = { ...update, text };
      if (!text) {
        cancel();
        scheduled = null;
        return;
      }
      if (!session.getState().enabled || consumed === update.id) return;
      const words = text.split(/\s+/);
      const old = scheduled?.text.split(/\s+/) || [];
      const extendsOld = old.every((word, i) => word === words[i]);
      if (scheduled?.text === text && scheduled.final === update.final) return;
      // Revisions invalidate the old hypothesis immediately. Additive partials are coalesced.
      if (!extendsOld) cancel();
      if (!update.final && extendsOld && words.length - old.length < 3) return;
      cancel();
      scheduled = current;
      const speech = [...history, ...sentences(text)]
        .slice(-3)
        .map((s) => s.slice(-900));
      if (!speech.length) return;
      if (!queuedSince) queuedSince = Date.now();
      const wait = Math.max(
        0,
        Math.min(update.final ? 80 : 180, 500 - (Date.now() - queuedSince)),
      );
      timer = setTimeout(() => {
        queuedSince = 0;
        void decide(update, speech);
      }, wait);
    }
    source.current = receive;
    // Warm the reference while the presenter starts talking. Retry a failed setup on speech.
    if (previous.enabled) outline.current().catch(() => {});
    const unsubscribe = session.api.subscribe(() => {
      const state = session.getState();
      if (
        state.index !== previous.index ||
        state.mode !== previous.mode ||
        state.enabled !== previous.enabled ||
        state.rehearsing !== previous.rehearsing
      ) {
        cancel();
        consumed = current?.id;
        setMessage("");
      }
      previous = state;
    });
    return () => {
      source.current = null;
      unsubscribe();
      cancel();
    };
  }, [session, listening]);
  return { message, onSpeech };
}
