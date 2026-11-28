import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { FileUp, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import AppHeader from "old version 2/src/components/layout/AppHeader";
import DeckCard from "old version 2/src/components/decks/DeckCard";
import UploadDeckDialog from "old version 2/src/components/decks/UploadDeckDialog";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/_authed/decks/")({
  head: () => ({ meta: [{ title: "Your decks · Cueline" }] }),
  component: DecksPage,
});

function DecksPage() {
  const navigate = useNavigate();
  const [decks, setDecks] = useState(null);
  const [uploadOpen, setUploadOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    base44.entities.Deck.list({ sort: "-created_date", limit: 60 }).then((page) => {
      if (alive) setDecks(page?.items ?? page ?? []);
    });
    return () => {
      alive = false;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl px-5 py-10 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-[clamp(1.75rem,4vw,2.25rem)] font-semibold tracking-tight text-[#0f172a]">
              Your decks
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              Upload a PDF, then let your voice drive the slides.
            </p>
          </div>
          <Button onClick={() => setUploadOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> Add a deck
          </Button>
        </div>

        {decks === null && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-40 animate-pulse rounded-lg border border-[#e2e8f0] bg-white" />
            ))}
          </div>
        )}

        {decks?.length === 0 && (
          <div className="mt-8 rounded-lg border border-dashed border-[#cbd5e1] bg-white px-6 py-16 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[#eef2ff] text-[#4f46e5]">
              <FileUp className="h-5 w-5" />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold text-[#0f172a]">No decks yet</h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-[#475569]">
              Add the PDF of your slides — a conference talk, a training session, a keynote — and Cueline
              will learn what each slide covers.
            </p>
            <Button className="mt-5" onClick={() => setUploadOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" /> Add your first deck
            </Button>
          </div>
        )}

        {decks && decks.length > 0 && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {decks.map((deck) => (
              <DeckCard
                key={deck.id}
                deck={deck}
                onDeleted={(id) => setDecks((prev) => prev.filter((item) => item.id !== id))}
              />
            ))}
          </div>
        )}
      </main>

      <UploadDeckDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onImported={(deckId) => navigate({ to: "/decks/$deckId", params: { deckId } })}
      />
    </div>
  );
}