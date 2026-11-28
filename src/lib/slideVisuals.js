import { getDocument } from "pdfjs-dist";
import { loadDeck, saveDescriptions } from "./decks";

async function thumbnail(page) {
  const natural = page.getViewport({ scale: 1 });
  const scale = 1024 / Math.max(natural.width, natural.height);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(viewport.width));
  canvas.height = Math.max(1, Math.ceil(viewport.height));
  try {
    await page.render({
      canvasContext: canvas.getContext("2d"),
      viewport,
      background: "white",
    }).promise;
    return canvas.toDataURL("image/jpeg", 0.72).split(",")[1];
  } finally {
    canvas.width = canvas.height = 0;
    page.cleanup();
  }
}

// Save each batch independently so interrupted preparation can resume on missing pages.
export async function prepareVisuals(deckId, signal, progress) {
  const { deck, file } = await loadDeck({ params: { deckId } });
  const missing = deck.slides.filter((s) => !s.visualDescription);
  if (!missing.length) return;
  const total = deck.slides.length;
  let complete = total - missing.length;
  const task = getDocument({
    data: await file.arrayBuffer(),
    isEvalSupported: false,
  });
  try {
    const doc = await task.promise;
    for (let offset = 0; offset < missing.length; offset += 2) {
      progress(`Describing slides · ${complete} of ${total} saved`);
      const images = [];
      for (const slide of missing.slice(offset, offset + 2)) {
        signal.throwIfAborted();
        const image = await thumbnail(await doc.getPage(slide.page_number));
        images.push({ index: slide.page_number - 1, image });
      }
      const response = await fetch("/api/gemini/visuals", {
        method: "POST",
        signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ images }),
      });
      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Visual preparation failed.");
      signal.throwIfAborted();
      await saveDescriptions(deckId, result.descriptions);
      complete += images.length;
    }
  } finally {
    await task.destroy();
  }
}
