import { collect } from "@/lib/readingCache";
import { useState } from "react";
import QRCode from "qrcode";

function storageKey(deckId) {
  return "cueline-handout-qr:" + deckId;
}

function readHandout(deckId) {
  try {
    return JSON.parse(localStorage.getItem(storageKey(deckId)));
  } catch {
    return null;
  }
}

export function HandoutQrSetup({ deck }) {
  const [ready, setReady] = useState(() => readHandout(deck.id));
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  async function publish() {
    const groups = collect(deck);
    if (!groups.length) {
      setStatus("Open a slide and wait for its reading links before publishing.");
      return;
    }
    setBusy(true);
    setStatus("Creating and publishing the reading PDF…");
    try {
      const response = await fetch("/api/publish-handout", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: deck.name, groups })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Publishing failed.");
      const image = await QRCode.toDataURL(data.url, { width: 640, margin: 4 });
      const handout = { url: data.url, image };
      localStorage.setItem(storageKey(deck.id), JSON.stringify(handout));
      setReady(handout);
      setStatus(`Ready on the final slide. Includes reading from ${groups.length} of ${deck.slides.length} slides.`);
    } catch (error) {
      setStatus(error.message);
    } finally {
      setBusy(false);
    }
  }

  return <div className="mb-5">
    <button className="rounded border px-3 py-2" disabled={busy} onClick={publish}>Publish reading PDF &amp; create QR</button>
    <p role="status">{status}</p>
    {ready && <a href={ready.url} target="_blank" rel="noreferrer" className="text-sm underline">Open audience PDF</a>}
  </div>;
}

export function FinalSlideQr({ deckId }) {
  const [handout] = useState(() => readHandout(deckId));
  if (!handout?.image) return null;
  return <figure className="absolute bottom-2 right-2 rounded bg-white p-2 text-center text-black shadow">
    <img src={handout.image} alt="QR code for the audience reading PDF"
      style={{ width: "min(32vw, 38vh, 380px)" }} />
    <figcaption className="text-sm font-semibold">Scan for further reading</figcaption>
  </figure>;
}
