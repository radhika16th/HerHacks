import { useEffect, useRef, useState } from "react";
import { getDocument } from "pdfjs-dist";

// Keep the document open across slide changes. Cancel obsolete renders on navigation.
export default function SlideStage({ file, page, className = "" }) {
  const canvas = useRef(null);
  const frame = useRef(null);
  const [doc, setDoc] = useState(null);
  const [error, setError] = useState("");
  const [size, setSize] = useState(null);

  useEffect(() => {
    let active = true;
    let task;
    setDoc(null);
    setError("");
    async function open() {
      const data = await file.arrayBuffer();
      if (!active) return;
      task = getDocument({ data, isEvalSupported: false });
      const document = await task.promise;
      if (active) setDoc(document);
    }
    open().catch(() => {
      if (active) setError("Could not open this PDF.");
    });
    return () => {
      active = false;
      void task?.destroy();
    };
  }, [file]);

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) =>
      setSize(entry.contentRect),
    );
    observer.observe(frame.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!doc || !size?.width || !size.height) return;
    let active = true;
    let task;
    async function render() {
      const slide = await doc.getPage(page);
      if (!active) return;
      const natural = slide.getViewport({ scale: 1 });
      const ratio = Math.min(
        size.width / natural.width,
        size.height / natural.height,
      );
      const viewport = slide.getViewport({
        scale: ratio * (window.devicePixelRatio || 1),
      });
      const surface = canvas.current;
      surface.width = Math.ceil(viewport.width);
      surface.height = Math.ceil(viewport.height);
      surface.style.width = natural.width * ratio + "px";
      surface.style.height = natural.height * ratio + "px";
      task = slide.render({
        canvasContext: surface.getContext("2d"),
        viewport,
      });
      await task.promise;
    }
    setError("");
    render().catch(() => {
      if (active) setError("Could not draw this slide.");
    });
    return () => {
      active = false;
      task?.cancel();
    };
  }, [doc, page, size]);

  return (
    <div
      ref={frame}
      className={
        "relative overflow-hidden rounded-lg bg-[#0b1220] " + className
      }
    >
      <div className="absolute inset-0 grid place-items-center">
        <canvas aria-label={`Slide ${page}`} ref={canvas} hidden={!!error} />
        {error && (
          <p role="alert" className="text-white">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
