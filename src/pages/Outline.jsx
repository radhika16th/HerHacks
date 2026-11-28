import { HandoutQrSetup } from "@/components/HandoutQr";
import AudienceHandout from "@/components/AudienceHandout";
import FurtherReading from "@/components/FurtherReading";
import { Link, useLoaderData, useLocation, useRevalidator } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { prepareVisuals } from "@/lib/slideVisuals";
import { saveCue } from "@/lib/decks";
import AppHeader from "@/components/layout/AppHeader";
import SlideStage from "@/components/presenter/SlideStage";
import { Button } from "@/components/ui/button";

function SpeakingCue({ deck, index }) {
  const { revalidate } = useRevalidator();
  const [cue, setCue] = useState(deck.slides[index].cue || "");
  const [status, setStatus] = useState("");
  async function save(event) {
    event.preventDefault();
    try {
      await saveCue(deck.id, index, cue);
      revalidate();
      setStatus("Saved");
    } catch {
      setStatus("Could not save this cue. Try again.");
    }
  }
  return (
    <form onSubmit={save} className="mt-4 space-y-2">
      <label htmlFor="cue" className="font-medium">
        Speaking cue for slide {index + 1}
      </label>
      <textarea
        id="cue"
        className="block w-full rounded border p-2"
        rows={2}
        value={cue}
        placeholder="What will you say about this slide?"
        onChange={(e) => {
          setCue(e.target.value);
          setStatus("");
        }}
      />
      <Button size="sm">Save cue</Button> <span role="status">{status}</span>
    </form>
  );
}

function VisualDescriptions({ deck, index }) {
  const { revalidate } = useRevalidator();
  const location = useLocation();
  const [message, setMessage] = useState(location.state?.warning || "");
  const [busy, setBusy] = useState(false);
  const active = useRef(null);
  useEffect(() => () => active.current?.abort(), []);
  const missing = deck.slides.filter(slide => !slide.visualDescription).length;

  async function fillMissing() {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setBusy(true);
    try {
      await prepareVisuals(deck.id, controller.signal, setMessage);
      setMessage("");
    } catch (error) {
      if (!controller.signal.aborted) setMessage(error.message);
    } finally {
      active.current = null;
      if (!controller.signal.aborted) {
        setBusy(false);
        revalidate();
      }
    }
  }

  return (
    <section className="mt-4 space-y-2 rounded border bg-white p-3">
      <h2 className="font-medium">Visual description · slide {index + 1}</h2>
      <p className="text-sm">{deck.slides[index].visualDescription || "No description saved for this slide yet."}</p>
      {missing > 0 && <Button size="sm" variant="outline" disabled={busy} onClick={fillMissing}>
        Describe {missing} missing {missing === 1 ? "slide" : "slides"} with Gemini
      </Button>}
      {message && <p role="status" className="text-sm">{message}</p>}
    </section>
  );
}

export default function Outline() {
  const { deck, file } = useLoaderData();
  const [index, select] = useState(0);
  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-6xl px-5 py-8">
        <Link to="/decks" className="text-sm text-muted-foreground">
          ← All decks
        </Link>
        <div className="my-6 flex items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-semibold">{deck.name}</h1>
            <p>{deck.slide_count} slides</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <AudienceHandout deck={deck} />
          <Button asChild>
            <Link to={`/decks/${deck.id}/present`} state={{ index }}>
              Present
            </Link>
          </Button>
          </div>
        </div>
        <HandoutQrSetup key={deck.id} deck={deck} />
        <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <SlideStage file={file} page={index + 1} className="aspect-video" />
            <VisualDescriptions key={deck.id} deck={deck} index={index} />
            <SpeakingCue
              key={deck.id + ":" + index}
              deck={deck}
              index={index}
            />
            <FurtherReading slide={deck.slides[index]} deckId={deck.id} />
          </div>
          <section>
            <h2 className="mb-3 text-lg font-semibold">Slide outline</h2>
            <div className="max-h-[65vh] overflow-auto rounded-lg border bg-white">
              {deck.slides.map((slide, i) => (
                <button
                  key={slide.id}
                  onClick={() => select(i)}
                  aria-current={i === index}
                  className={
                    "block w-full border-b p-4 text-left " +
                    (i === index ? "bg-indigo-50" : "")
                  }
                >
                  <strong>
                    {slide.page_number}. {slide.title}
                  </strong>
                  <p className="line-clamp-2 text-sm text-muted-foreground">
                    {slide.text || "No embedded text on this page."}
                  </p>
                </button>
              ))}
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
