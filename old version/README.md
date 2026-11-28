# CueSlide viewer
`npm install && npm run dev`

Speech-matcher integration (all in `src/store.ts`, also on `window.cueSlide`):
- `requestAutoSlide(index)` – zero-based; returns `'accepted' | 'same' | 'paused' | 'invalid' | 'no-deck'`. Ignored while auto-navigation is off.
- `getMatchingSlides()` – `[{ index, text, cue }]` (PDF text + speaking cue)
- `subscribe(fn)` / `getState()` – react to `current`, `autoEnabled`, `view`.
