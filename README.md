# Cueline

A standalone React presentation studio. Import a PDF, select a slide in the outline, optionally save a speaking cue, and present or rehearse. Decks and cues are stored in IndexedDB in the current browser profile. The live transcript and rehearsal report last only for the current session. Import the original PDFs again to use decks from a hosted account.

## Run locally

With Node.js 22 or newer, run `npm ci` and `npm run dev` in this directory. Open the local URL printed by Vite. Use `npm run lint` to check the source and `npm run build` followed by `npm run preview` to test a production build. A static host should serve index.html for application routes such as /decks/:deckId/present.

## Presentation controls

Use Left/Right, Page Up/Page Down, Space, or the on-screen controls to navigate. M toggles the microphone on supported browsers. Q toggles presentation/Q&A context, A pauses external moves, and F toggles fullscreen. Rehearse tracks time spent on each slide. Microphone transcription supplies context only. Use localhost or HTTPS for microphone access.

## Connecting Gemini

The frontend has no built-in model or speech-to-slide rule. During a presentation, the adapter is available as `window.cueline`. The implementation is in `src/lib/presentation.js`. Keep Gemini credentials in your backend.

1. Read context with `getContext()`. It contains the deck and session IDs, current zero-based index, mode, enabled flag, ordered slide titles, extracted PDF text, saved cues, and recent finalized speech (up to 60 segments). For image-only PDFs, enter cues in the outline. No OCR runs.
2. At the moment you send a model request, capture a ticket using `beginDecision()`. Use it as the request context. Your backend can return a zero-based target index, or null to hold.
3. Pass the original ticket and the proposed target to `applyDecision(ticket, targetIndex)`. The viewer rejects an invalid index, a paused or closed session, a stale response after navigation or a mode change, or a superseded request. A valid hold or jump returns true.
4. `subscribe(callback)` observes state changes and returns an unsubscribe function. Compare transcript values before starting inference so navigation updates do not trigger another request.

Example inside your future integration (the backend call is yours to supply):

```js
const viewer = window.cueline;
const ticket = viewer.beginDecision();
if (ticket.enabled) {
  const targetIndex = await askYourGeminiBackend(ticket);
  viewer.applyDecision(ticket, targetIndex);
}
```
