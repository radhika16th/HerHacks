import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Loader2, Play, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { deleteDeck } from "@/lib/server-fns";
import { usePdfUrl } from "@/hooks/usePdfUrl";
import AppHeader from "old version 2/src/components/layout/AppHeader";
import SlideStage from "@/components/presenter/SlideStage";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authed/decks/$deckId/")({
  head: () => ({ meta: [{ title: "Deck outline · Cueline" }] }),
  component: DeckPage,
});

function DeckPage() {
  const { deckId } = Route.useParams();
  const navigate = useNavigate();
  const [deck, setDeck] = useState(null);
  const [slides, setSlides] = useState(null);
  const [failed, setFailed] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const { url: pdfUrl } = usePdfUrl(deck?.file_uri);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [deckRecord, slidePage] = await Promise.all([
          base44.entities.Deck.get(deckId),
          base44.entities.Slide.filter({ deck_id: deckId }, { sort: "page_number", limit: 300 }),
        ]);
        if (!alive) return;
        setDeck(deckRecord);
        setSlides(slidePage?.items ?? slidePage ?? []);
      } catch {
        if (alive) setFailed(true);
      }
    })();
    return () => {
      alive = false;
    };
  }, [deckId]);

  const remove = async () => {
    setDeleting(true);
    await deleteDeck({ data: { deck_id: deckId } });
    navigate({ to: "/decks" });
  };

  if (failed) {
    return (
      <div className="min-h-screen bg-[#f8fafc]">
        <AppHeader />
        <main className="mx-auto w-full max-w-3xl px-5 py-16 text-center sm:px-8">
          <h1 className="font-display text-2xl font-semibold text-[#0f172a]">This deck isn&apos;t here</h1>
          <p className="mt-2 text-sm text-[#475569]">It may have been deleted, or it belongs to another account.</p>
          <Button asChild className="mt-6">
            <Link to="/decks">Back to your decks</Link>
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl px-5 py-8 sm:px-8">
        <Link
          to="/decks"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#64748b] hover:text-[#0f172a]"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> All decks
        </Link>

        {!deck && (
          <div className="mt-10 flex items-center gap-2 text-sm text-[#475569]">
            <Loader2 className="h-4 w-4 animate-spin text-[#4f46e5]" /> Loading deck…
          </div>
        )}

        {deck && (
          <>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
              <div className="min-w-0">
                <h1 className="font-display text-[clamp(1.6rem,4vw,2.25rem)] font-semibold tracking-tight text-[#0f172a]">
                  {deck.name}
                </h1>
                <p className="mt-1 text-sm text-[#475569]">
                  {slides?.length ?? deck.slide_count ?? 0} slides read · {deck.page_count ?? 0} pages
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button variant="outline" size="icon" onClick={() => setConfirming(true)} aria-label="Delete deck">
                  <Trash2 className="h-4 w-4" />
                </Button>
                <Button asChild>
                  <Link to="/decks/$deckId/present" params={{ deckId }}>
                    <Play className="mr-1.5 h-4 w-4" /> Present
                  </Link>
                </Button>
              </div>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-[1.15fr_1fr]">
              <div className="rounded-lg border border-[#e2e8f0] bg-[#0b1220] p-3">
                <SlideStage
                  url={pdfUrl}
                  page={slides?.[0]?.page_number ?? 1}
                  className="aspect-video w-full"
                  placeholder="Preparing the preview…"
                />
                <p className="mt-2 px-1 text-[11px] text-white/40">
                  Slide 1 of {slides?.length ?? 0} — this is what the room sees.
                </p>
              </div>

              <div className="rounded-lg border border-[#e2e8f0] bg-white p-5">
                <h2 className="font-display text-sm font-semibold uppercase tracking-[0.16em] text-[#64748b]">
                  What Cueline learned
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#475569]">
                  Each page was read and indexed so the cue engine knows when you&apos;ve covered it — and
                  which slide answers a question. Nothing to set up: press Present, start listening, and talk.
                </p>
                <ul className="mt-4 space-y-2 text-sm text-[#475569]">
                  <li className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#10b981]" />
                    Auto-advance when you finish a slide
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#4f46e5]" />
                    Q&amp;A mode jumps to the slide that answers the question
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#94a3b8]" />
                    Arrow keys and clicker still work at any time
                  </li>
                </ul>
              </div>
            </div>

            <div className="mt-8">
              <h2 className="font-display text-sm font-semibold uppercase tracking-[0.16em] text-[#64748b]">
                Slide outline
              </h2>
              <div className="mt-3 divide-y divide-[#e2e8f0] overflow-hidden rounded-lg border border-[#e2e8f0] bg-white">
                {(slides ?? []).map((slide) => (
                  <div key={slide.id} className="flex gap-4 px-4 py-3">
                    <span className="w-8 shrink-0 font-display text-xs tabular-nums text-[#94a3b8]">
                      {String(slide.page_number).padStart(2, "0")}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-medium text-[#0f172a]">{slide.title}</p>
                      {slide.text && (
                        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-[#64748b]">
                          {slide.text.slice(0, 180)}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </main>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deck?.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The deck and everything Cueline read from it will be removed. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="outline" onClick={() => setConfirming(false)} disabled={deleting}>
              Keep it
            </Button>
            <Button variant="destructive" onClick={remove} disabled={deleting}>
              {deleting ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete deck"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}