import { useLoaderData, useNavigate, useRevalidator } from "react-router-dom";
import { useState } from "react";
import { FileUp, Plus } from "lucide-react";
import AppHeader from "@/components/layout/AppHeader";
import DeckCard from "@/components/decks/DeckCard";
import UploadDeckDialog from "@/components/decks/UploadDeckDialog";
import { Button } from "@/components/ui/button";

export default function DecksPage() {
  const navigate = useNavigate();
  const decks = useLoaderData();
  const { revalidate } = useRevalidator();
  const [uploadOpen, setUploadOpen] = useState(false);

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
              Open a deck to review its outline, rehearse, or present.
            </p>
          </div>
          <Button onClick={() => setUploadOpen(true)}>
            <Plus className="mr-1.5 h-4 w-4" /> Add a deck
          </Button>
        </div>

        {decks?.length === 0 && (
          <div className="mt-8 rounded-lg border border-dashed border-[#cbd5e1] bg-white px-6 py-16 text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-md bg-[#eef2ff] text-[#4f46e5]">
              <FileUp className="h-5 w-5" />
            </span>
            <h2 className="mt-4 font-display text-lg font-semibold text-[#0f172a]">
              No decks yet
            </h2>
            <p className="mx-auto mt-1 max-w-sm text-sm text-[#475569]">
              Add the PDF of your slides — a conference talk, a training
              session, a keynote — to build your slide outline.
            </p>
            <Button className="mt-5" onClick={() => setUploadOpen(true)}>
              <Plus className="mr-1.5 h-4 w-4" /> Add your first deck
            </Button>
          </div>
        )}

        {decks && decks.length > 0 && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {decks.map((deck) => (
              <DeckCard key={deck.id} deck={deck} onDeleted={revalidate} />
            ))}
          </div>
        )}
      </main>

      <UploadDeckDialog
        open={uploadOpen}
        onOpenChange={setUploadOpen}
        onImported={(deckId, warning) =>
          navigate(`/decks/${deckId}`, { state: { warning } })
        }
      />
    </div>
  );
}
