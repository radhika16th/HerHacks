import { openDB } from "idb";
import { getDocument, GlobalWorkerOptions } from "pdfjs-dist";
import workerUrl from "pdfjs-dist/build/pdf.worker.min.mjs?url";

GlobalWorkerOptions.workerSrc = workerUrl;

const database = () =>
  openDB("cueline-decks", 1, {
    upgrade(db) {
      db.createObjectStore("decks", { keyPath: "id" });
      db.createObjectStore("files");
    },
  });

export async function importDeck(file) {
  const task = getDocument({
    data: await file.arrayBuffer(),
    isEvalSupported: false,
  });
  const slides = [];
  try {
    const doc = await task.promise;
    for (let number = 1; number <= doc.numPages; number++) {
      const page = await doc.getPage(number);
      const content = await page.getTextContent();
      const text = content.items
        .filter((item) => "str" in item)
        .map((item) => item.str + (item.hasEOL ? "\n" : " "))
        .join("")
        .trim();
      slides.push({
        id: number,
        page_number: number,
        title: text.split("\n")[0].trim().slice(0, 100) || `Slide ${number}`,
        text,
      });
      page.cleanup();
    }
  } finally {
    await task.destroy();
  }
  const deck = {
    id: crypto.randomUUID(),
    name: file.name.replace(/\.pdf$/i, "") || "Untitled deck",
    slides,
    slide_count: slides.length,
    created_date: new Date().toISOString(),
  };
  const db = await database();
  try {
    const tx = db.transaction(["decks", "files"], "readwrite");
    await Promise.all([
      tx.objectStore("decks").add(deck),
      tx.objectStore("files").add(file, deck.id),
      tx.done,
    ]);
  } finally {
    db.close();
  }
  return deck.id;
}

export async function listDecks() {
  const db = await database();
  try {
    return (await db.getAll("decks")).sort((a, b) =>
      b.created_date.localeCompare(a.created_date),
    );
  } finally {
    db.close();
  }
}

export async function loadDeck({ params }) {
  const db = await database();
  try {
    const tx = db.transaction(["decks", "files"]);
    const [deck, file] = await Promise.all([
      tx.objectStore("decks").get(params.deckId),
      tx.objectStore("files").get(params.deckId),
    ]);
    if (!deck || !file)
      throw new Error("This deck is unavailable in this browser.");
    return { deck, file };
  } finally {
    db.close();
  }
}

export async function deleteDeck(id) {
  const db = await database();
  try {
    const tx = db.transaction(["decks", "files"], "readwrite");
    await Promise.all([
      tx.objectStore("decks").delete(id),
      tx.objectStore("files").delete(id),
      tx.done,
    ]);
  } finally {
    db.close();
  }
}

// Update one cue within a transaction so concurrent edits to other slides are preserved.
export async function saveCue(deckId, index, cue) {
  const db = await database();
  try {
    const tx = db.transaction("decks", "readwrite");
    const deck = await tx.store.get(deckId);
    if (!deck?.slides[index]) throw new Error("This slide is unavailable.");
    deck.slides[index].cue = cue;
    await tx.store.put(deck);
    await tx.done;
  } finally {
    db.close();
  }
}

export async function saveDescriptions(id, descriptions) {
  const db = await database();
  try {
    const tx = db.transaction("decks", "readwrite");
    const deck = await tx.store.get(id);
    if (!deck) throw new Error("This deck was removed.");
    for (const { index, description } of descriptions) {
      deck.slides[index].visualDescription = description;
    }
    await tx.store.put(deck);
    await tx.done;
  } finally {
    db.close();
  }
}
