import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Live microphone transcription through the browser's speech recognition.
 * Chrome ends a session after a pause, so the hook restarts it while the
 * presenter still wants to be heard.
 */
export function useLiveTranscript({ lang = "en-US" } = {}) {
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [error, setError] = useState(null);
  const [supported, setSupported] = useState(true);

  const recRef = useRef(null);
  const wantRef = useRef(false);
  const restartRef = useRef(null);
  const handlerRef = useRef(() => {});

  useEffect(() => {
    const SR = typeof window !== "undefined" && (window.SpeechRecognition || window.webkitSpeechRecognition);
    setSupported(Boolean(SR));
    return () => {
      wantRef.current = false;
      clearTimeout(restartRef.current);
      try {
        recRef.current?.stop();
      } catch {
        /* already stopped */
      }
    };
  }, []);

  const stop = useCallback(() => {
    wantRef.current = false;
    clearTimeout(restartRef.current);
    setInterim("");
    setListening(false);
    try {
      recRef.current?.stop();
    } catch {
      /* already stopped */
    }
  }, []);

  const start = useCallback(
    (onFinal) => {
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        setSupported(false);
        return;
      }
      handlerRef.current = onFinal ?? (() => {});
      if (wantRef.current) return;

      wantRef.current = true;
      setError(null);

      const rec = new SR();
      rec.continuous = true;
      rec.interimResults = true;
      rec.lang = lang;

      rec.onresult = (event) => {
        let finalText = "";
        let interimText = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (result.isFinal) finalText += result[0].transcript;
          else interimText += result[0].transcript;
        }
        if (finalText.trim()) handlerRef.current(finalText.trim());
        setInterim(interimText.trim());
      };

      rec.onerror = (event) => {
        if (event.error === "no-speech" || event.error === "aborted") return;
        if (event.error === "not-allowed" || event.error === "service-not-allowed") {
          wantRef.current = false;
          setListening(false);
          setError("Microphone access is blocked. Allow the mic for this site, then start listening again.");
        }
      };

      rec.onend = () => {
        setInterim("");
        if (wantRef.current) {
          restartRef.current = setTimeout(() => {
            try {
              rec.start();
            } catch {
              /* the next result cycle will retry */
            }
          }, 350);
        } else {
          setListening(false);
        }
      };

      recRef.current = rec;
      try {
        rec.start();
      } catch {
        /* start() throws if already running — keep listening state */
      }
      setListening(true);
    },
    [lang],
  );

  return { listening, interim, error, supported, start, stop };
}