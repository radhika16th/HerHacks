import { useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { collect } from "@/lib/readingCache";

export default function AudienceHandout({ deck }) {
  const [pages, setPages] = useState([]);
  const [message, setMessage] = useState("");

  function printHandout() {
    const groups = collect(deck);
    if (!groups.length) {
      setMessage("Open a slide and wait for its reading links, then export again.");
      return;
    }
    // Mount the print view before the browser captures the document.
    flushSync(() => {
      setPages(groups);
      setMessage(`Handout includes links from ${groups.length} of ${deck.slides.length} slides.`);
    });
    window.print();
  }

  return <>
    <div>
      <button type="button" className="rounded border px-3 py-2 text-sm" onClick={printHandout}>
        Export reading PDF
      </button>
      <p role="status" className="text-xs text-muted-foreground">{message}</p>
    </div>
    {pages.length > 0 && createPortal(
      <article id="audience-reading" style={{ display: "none" }}>
        <style>{`
          @media print {
            body > :not(#audience-reading) { display: none !important; }
            #audience-reading { display: block !important; color: #192638; background: white; font: 11pt/1.45 system-ui, sans-serif; }
            #audience-reading h1 { font-size: 22pt; font-weight: bold; }
            #audience-reading h2 { margin: 16pt 0 4pt; font-size: 13pt; font-weight: bold; break-after: avoid; }
            #audience-reading li { margin: 5pt 0; break-inside: avoid; }
            #audience-reading a { color: #253b86; text-decoration: underline; }
            #audience-reading small { display: block; overflow-wrap: anywhere; color: #495362; }
          }`}</style>
        <h1>{deck.name}</h1>
        <p>Further reading · {pages.length} of {deck.slides.length} slides</p>
        {pages.map(page => <section key={page.number}>
          <h2>Slide {page.number} · {page.title}</h2>
          <ul>{page.links.map(link => <li key={link.url}>
            <a href={link.url}>{link.title || link.url}</a>
            <small>{link.url}</small>
          </li>)}</ul>
        </section>)}
      </article>, document.body)}
  </>;
}
