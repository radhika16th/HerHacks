import { useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Play, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { deleteDeck } from "@/lib/decks";

export default function DeckCard({ deck, onDeleted }) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [error, setError] = useState("");
  const remove = async () => {
    setDeleting(true);
    try {
      await deleteDeck(deck.id);
      onDeleted?.(deck.id);
    } catch {
      setError("Could not delete this deck. Try again.");
    } finally {
      setDeleting(false);
      setConfirming(false);
    }
  };

  const created = new Date(deck.created_date).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="group flex flex-col rounded-lg border border-[#e2e8f0] bg-white p-5 transition hover:border-[#cbd5e1] hover:shadow-[0_8px_30px_-18px_rgba(15,23,42,0.35)]">
      <div className="flex items-start justify-between gap-3">
        <Link to={`/decks/${deck.id}`} className="min-w-0 flex-1">
          <h3 className="truncate font-display text-base font-semibold text-[#0f172a] group-hover:text-[#4f46e5]">
            {deck.name}
          </h3>
          <p className="mt-1 text-xs text-[#64748b]">
            {deck.slide_count ?? 0} slides · added {created}
          </p>
        </Link>
        <button
          type="button"
          onClick={() => setConfirming(true)}
          aria-label={`Delete ${deck.name}`}
          className="-mr-1 -mt-1 flex h-9 w-9 items-center justify-center rounded-md text-[#94a3b8] transition hover:bg-[#fef2f2] hover:text-[#dc2626]"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-5 flex items-center gap-2">
        <Button asChild size="sm" className="flex-1">
          <Link to={`/decks/${deck.id}/present`}>
            <Play className="mr-1.5 h-3.5 w-3.5" /> Present
          </Link>
        </Button>
        <Button asChild size="sm" variant="outline" className="flex-1">
          <Link to={`/decks/${deck.id}`}>Outline</Link>
        </Button>
      </div>

      {error && <p role="alert">{error}</p>}
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete “{deck.name}”?</AlertDialogTitle>
            <AlertDialogDescription>
              The deck and everything Cueline read from it will be removed. This
              can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirming(false)}
              disabled={deleting}
            >
              Keep it
            </Button>
            <Button variant="destructive" onClick={remove} disabled={deleting}>
              {deleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Delete deck"
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
