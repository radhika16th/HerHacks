import { useState } from 'react';
import type { PDFDoc, SlideData } from '../../src1/pdf';
import { setVisualDescription } from '../../src1/store';

// Ask the Python backend for a slide description or a source passage.
async function request(
  path: string,
  payload: Record<string, string>,
): Promise<string> {
  const response = await fetch('/api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.headers.get('content-type')?.includes('application/json')) {
    throw new Error('Start the extraction API with python3 extraction_api.py.');
  }
  const result = await response.json();
  if (!response.ok || typeof result.text !== 'string')
    throw new Error(result.error || 'Extraction failed.');
  return result.text;
}

// The extraction panel shows the text and sources for a slide, and lets the user
// request a description of the slide or the contents of a source.
export function ExtractionPanel({
  doc,
  slide,
}: {
  doc: PDFDoc;
  slide: SlideData;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [passage, setPassage] = useState('');

  // Both buttons share a loading state and show errors in the panel.
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage('');
    try {
      await action();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Request failed.');
    } finally {
      setBusy(false);
    }
  }

  // Ask the backend to describe the selected slide and save the result in the store.
  async function describe() {
    // Render the selected PDF page as an image so Gemini can read its charts and labels.
    const page = await doc.getPage(slide.index + 1);
    const original = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({
      scale: 1200 / Math.max(original.width, original.height),
    });

    // Render the page to a canvas and convert it to a JPEG data URL.
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not render the selected slide.');
    await page.render({ canvasContext: context, viewport }).promise;

    // Save the description on this slide so the speech matcher can use it.
    const description = await request('describe', {
      preview: canvas.toDataURL('image/jpeg', 0.85),
    });
    setVisualDescription(doc, slide.index, description);
  }

  // The panel shows the extracted text, a button to describe the slide, and a list of sources with buttons to read them.
  return (
    <details className="test">
      <summary>Extracted slide information</summary>
      <div style={{ padding: '1rem', overflowWrap: 'anywhere' }}>
        <strong>PDF text</strong>
        <p>
          {slide.text ||
            'No embedded text found. Describe the image with Gemini or add a speaking cue above.'}
        </p>
        <button
          className="secondary"
          disabled={busy}
          onClick={() => run(describe)}
        >
          Describe slide with Gemini
        </button>
        {slide.visualDescription && <p>{slide.visualDescription}</p>}
        {/* Each source has its own link and a button to read its contents. */}
        {slide.sources.map((url) => (
          <p key={url}>
            <a href={url} target="_blank" rel="noreferrer">
              {url}
            </a>{' '}
            <button
              className="secondary"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  setPassage('');
                  setPassage(await request('source', { url }));
                })
              }
            >
              Read source with WebRouter
            </button>
          </p>
        ))}
        {passage && (
          <blockquote style={{ whiteSpace: 'pre-wrap' }}>{passage}</blockquote>
        )}
        <p role="status">{busy ? 'Working…' : message}</p>
      </div>
    </details>
  );
}
