import { useEffect, useState } from "react";

import { topic, readingKey, savedLinks, rememberLinks } from "@/lib/readingCache";

export default function FurtherReading({ slide, deckId }) {
  const query = topic(slide);
  const cacheKey = readingKey(deckId, slide, query);
  const [result, setResult] = useState(null);
  const [attempt, retry] = useState(0);

  useEffect(() => {
    if (!query) return;
    const controller = new AbortController();
    async function search() {
      const cached = savedLinks(cacheKey);
      if (cached) {
        setResult({ cacheKey, links: cached });
        return;
      }
      try {
        const response = await fetch("/api/further-reading?q=" + encodeURIComponent(query), { signal: controller.signal });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Search failed.");
        if (controller.signal.aborted) return;
        setResult({ cacheKey, links: data.links });
        rememberLinks(cacheKey, data.links);
      } catch (error) {
        if (!controller.signal.aborted) setResult({ cacheKey, error: error.message });
      }
    }
    const timer = setTimeout(search, 200);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [query, cacheKey, attempt]);

  const current = result?.cacheKey === cacheKey ? result : null;
  return (
    <section className="mt-5 border-t pt-4" aria-label="Further reading">
      <h2 className="font-medium">Further reading</h2>
      <div className="mt-2 text-sm" aria-live="polite">
        {!query ? "Save a speaking cue with a topic to find reading for this slide." :
          !current ? "Finding links…" :
          current.error ? <>{current.error} <button className="underline" onClick={() => { setResult(null); retry(n => n + 1); }}>Retry</button></> :
          current.links.length ? <ul className="space-y-2">{current.links.map(link => (
            <li key={link.url}><a className="text-primary underline" href={link.url} target="_blank" rel="noreferrer">{link.title}</a>
              <span className="ml-2 text-muted-foreground">{link.site}</span></li>
          ))}</ul> : "No results. Try saving a more specific cue."}
      </div>
    </section>
  );
}
