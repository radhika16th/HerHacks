import { useCallback, useEffect, useRef, useState } from "react";

export function useLiveTranscript() {
  const Recognition =
    window.SpeechRecognition || window.webkitSpeechRecognition;
  const active = useRef(null);
  const retry = useRef(null);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState("");

  const release = useCallback(() => {
    clearTimeout(retry.current);
    const rec = active.current;
    if (!rec) return;
    active.current = null;
    rec.onresult = rec.onerror = rec.onend = null;
    rec.abort();
  }, []);
  useEffect(() => release, [release]);

  const stop = useCallback(() => {
    release();
    setListening(false);
    setInterim("");
  }, [release]);

  const start = useCallback(
    (onFinal, onUpdate) => {
      if (!Recognition || active.current) return;
      const rec = new Recognition();
      active.current = rec;
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = "en-US";
      setError("");
      let streamId;
      rec.onresult = (event) => {
        const partial = [];
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const result = event.results[i];
          const text = result[0].transcript.trim();
          onUpdate?.({ id: streamId + ":" + i, text, final: result.isFinal });
          if (result.isFinal && text) onFinal(text);
          else partial.push(text);
        }
        setInterim(partial.join(" "));
      };
      rec.onerror = (event) => {
        if (event.error === "no-speech") return;
        stop();
        setError("Microphone transcription stopped: " + event.error + ".");
      };
      function listen() {
        if (active.current !== rec) return;
        try {
          streamId = crypto.randomUUID();
          rec.start();
          setListening(true);
        } catch {
          stop();
          setError("Could not start the microphone.");
        }
      }
      rec.onend = () => {
        setInterim("");
        retry.current = setTimeout(listen, 350);
      };
      listen();
    },
    [Recognition, stop],
  );
  return {
    listening,
    interim,
    error,
    supported: Boolean(Recognition),
    start,
    stop,
  };
}
