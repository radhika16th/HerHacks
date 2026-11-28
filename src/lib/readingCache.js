// Use a short topic query and remove contact details, dates and diagram numbers.
export function topic(slide) {
  const clean = text => (text || "").replace(/\S+@\S+|https?:\/\/\S+|\b\d+(?:[/-]\d+)+\b/gi, " ");
  const title = clean(slide.title).trim();
  const generic = /^(?:(?:tutorial|week|slide|lecture|session|chapter|unit)\s*\d*\s*)+$/i;
  if (!slide.cue?.trim() && generic.test(title)) return "";
  const body = clean(slide.text);
  const words = [clean(slide.cue), generic.test(title) ? "" : title, body.startsWith(title) ? body.slice(title.length) : body]
    .join(" ").match(/[\p{L}][\p{L}\p{N}+#-]*/gu) || [];
  return words.slice(0, 18).join(" ").slice(0, 320);
}

// Keep results available for this session even when local storage is full.
const recent = new Map();

export function readingKey(deckId, slide, query) {
  return JSON.stringify(["cueline-reading-v1", deckId, slide.id, query]);
}

export function savedLinks(key) {
  if (recent.has(key)) return recent.get(key);
  try {
    const links = JSON.parse(localStorage.getItem(key));
    return Array.isArray(links) ? links : null;
  } catch {
    return null;
  }
}

export function rememberLinks(key, links) {
  recent.set(key, links);
  try { localStorage.setItem(key, JSON.stringify(links)); } catch { /* Use session copy. */ }
}

// Only audience-facing titles and web links are included in the handout.
export function collect(deck) {
  return deck.slides.flatMap((slide, index) => {
    const key = readingKey(deck.id, slide, topic(slide));
    const links = (savedLinks(key) || []).filter(link =>
      typeof link?.url === "string" && /^https?:\/\//i.test(link.url)
    );
    return links.length ? [{ number: index + 1, title: slide.title, links }] : [];
  });
}

