import { useEffect, useRef, useState } from "react";
import { FileUp, Loader2, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { prepareVisuals } from "@/lib/slideVisuals";
import { importDeck } from "@/lib/decks";

export default function UploadDeckDialog({ open, onOpenChange, onImported }) {
  const analysis = useRef(null);
  useEffect(() => () => analysis.current?.abort(), []);
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [stage, setStage] = useState("idle");
  const [error, setError] = useState(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    if (!open) {
      setFile(null);
      setStage("idle");
      setError(null);
    }
  }, [open]);

  const pick = (next) => {
    if (!next) return;
    if (!/\.pdf$/i.test(next.name) && next.type !== "application/pdf") {
      setError("That's not a PDF. Export your slides as a PDF and try again.");
      return;
    }
    setError(null);
    setStage("idle");
    setFile(next);
  };

  const busy = stage !== "idle" && stage !== "error";

  const run = async () => {
    if (!file || busy) return;
    setError(null);
    try {
      setStage("Reading your slides…");
      const id = await importDeck(file);
      const controller = new AbortController();
      analysis.current = controller;
      let warning = "";
      try {
        await prepareVisuals(id, controller.signal, setStage);
      } catch (err) {
        warning = controller.signal.aborted
          ? "Visual preparation skipped."
          : "Deck saved. " + err.message;
      } finally {
        analysis.current = null;
      }
      onImported(id, warning);
      onOpenChange(false);
    } catch (err) {
      setStage("error");
      setError(err?.message ?? "Something went wrong reading that PDF.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !busy && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">Add a deck</DialogTitle>
          <DialogDescription>
            Choose a PDF to build a slide outline.
          </DialogDescription>
        </DialogHeader>

        <input
          ref={inputRef}
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(event) => pick(event.target.files?.[0])}
        />

        <button
          type="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            pick(event.dataTransfer.files?.[0]);
          }}
          className={`flex w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed px-6 py-10 text-center transition ${
            dragging
              ? "border-[#4f46e5] bg-[#eef2ff]"
              : "border-[#cbd5e1] bg-[#f8fafc] hover:border-[#94a3b8]"
          } disabled:opacity-60`}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-md bg-white text-[#4f46e5] shadow-sm">
            <FileUp className="h-5 w-5" />
          </span>
          <span className="text-sm font-medium text-[#0f172a]">
            {file ? file.name : "Drop your PDF here, or choose a file"}
          </span>
          <span className="text-xs text-[#64748b]">
            {file
              ? `${(file.size / 1024 / 1024).toFixed(1)} MB`
              : "Exported slides work best"}
          </span>
        </button>

        {file && !busy && (
          <button
            type="button"
            onClick={() => setFile(null)}
            className="mx-auto flex items-center gap-1 text-xs text-[#64748b] hover:text-[#0f172a]"
          >
            <X className="h-3 w-3" /> Choose a different file
          </button>
        )}

        {busy && (
          <p className="flex items-center justify-center gap-2 text-sm text-[#475569]">
            <Loader2 className="h-4 w-4 animate-spin text-[#4f46e5]" />
            {stage}
          </p>
        )}

        {busy && analysis.current && (
          <button type="button" onClick={() => analysis.current?.abort()}>
            Continue to outline
          </button>
        )}
        {error && <p className="text-sm text-[#dc2626]">{error}</p>}

        <Button onClick={run} disabled={!file || busy} className="w-full">
          {busy ? "Working…" : "Build deck"}
        </Button>
        <p className="text-center text-[11px] text-[#94a3b8]">
          Decks are saved in this browser. Building a deck sends slide previews
          to Gemini for visual descriptions.
        </p>
      </DialogContent>
    </Dialog>
  );
}
