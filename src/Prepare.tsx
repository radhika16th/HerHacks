import { useEffect, useState } from 'react'; // Manage test feedback and thumbnail scrolling.
import { PageView } from './PageView'; // Reuse one renderer for thumbnails and the large preview.
import {
  closeDeck, // Release the current deck and show Upload.
  goTo, // Select a thumbnail manually.
  requestAutoSlide, // Submit a simulated speech match.
  setAuto, // Set the shared automatic-navigation flag.
  setCue, // Save text against a single slide.
  startPresenting, // Open presentation mode at the current slide.
  useViewer, // Subscribe this screen to store changes.
  type AutoResult, // Require feedback for every possible match outcome.
} from './store'; // Editor actions and navigation outcomes.

function TestPanel() {
  const { slides, autoEnabled } = useViewer(); // Share the speech matcher's real navigation state.
  const [target, setTarget] = useState(0); // Store a zero-based slide index from the dropdown.
  const [message, setMessage] = useState(''); // Feedback from the latest simulated match.

  function simulateMatch() {
    const result = requestAutoSlide(target); // Exercise the same path as a real speech match.
    const number = target + 1; // Display slide numbers starting at one.
    const messages: Record<AutoResult, string> = {
      accepted: `Jumped to slide ${number}.`, // The requested slide is now selected.
      same: `Already on slide ${number}.`, // No visible change was needed.
      paused: 'Ignored: auto-navigation is off.', // Manual navigation remains available.
      invalid: 'Ignored: that slide doesn’t exist.', // The requested index is out of range.
      'no-deck': 'No deck is open.', // A match needs a loaded deck.
    };

    setMessage(messages[result]); // Announce the outcome in the status region.
  }

  return (
    <details className="test">
      {/* Native disclosure keeps test controls collapsed by default. */}
      <summary>Test auto-navigation</summary>
      <div className="test-body">
        {/* Use numeric slide indexes as values and human-readable numbers as labels. */}
        <label>
          Target slide{' '}
          <select
            value={target}
            onChange={(event) => {
              setTarget(Number(event.currentTarget.value)); // HTML select values are strings.
              setMessage(''); // Clear feedback that referred to the previous target.
            }}
          >
            {slides.map((slide) => (
              <option key={slide.index} value={slide.index}>
                Slide {slide.index + 1}
              </option>
            ))}
          </select>
        </label>
        {/* Simulate a jump, then show whether the store accepted it. */}
        <button className="secondary" onClick={simulateMatch}>
          Simulate match
        </button>
        {/* This checkbox controls the same setting as the presentation toolbar. */}
        <label className="check">
          <input
            type="checkbox"
            checked={autoEnabled}
            onChange={(event) => setAuto(event.currentTarget.checked)}
          />{' '}
          Auto-navigation on
        </label>
        <p className="status" role="status">
          {message}
        </p>
      </div>
    </details>
  );
}

export function Prepare() {
  const { doc, slides, current, fileName } = useViewer(); // Read the active deck and selected page.

  useEffect(() => {
    document.querySelector('.thumb.sel')?.scrollIntoView({ block: 'nearest' }); // Follow jumps in long decks.
  }, [current]); // Scroll only when the selected index changes.

  if (!doc) {
    return null; // A document is required to render the editor.
  }

  const selected = slides[current]; // Both the large preview and cue belong to this slide.

  return (
    <div className="editor">
      {/* Deck-level actions stay visible above the thumbnail strip. */}
      <header className="topbar">
        <button className="ghost" onClick={closeDeck}>
          New deck
        </button>
        {/* Keep the full filename available when the label is visually truncated. */}
        <span className="fname" title={fileName}>
          {fileName}
        </span>
        <span className="count">
          {slides.length} {slides.length === 1 ? 'slide' : 'slides'}
        </span>
        <button className="primary" onClick={startPresenting}>
          Present
        </button>
      </header>
      {/* Selecting a thumbnail updates the shared current index. */}
      <nav className="strip" aria-label="Slides">
        {slides.map((slide) => (
          <button
            key={slide.index}
            className={slide.index === current ? 'thumb sel' : 'thumb'}
            aria-label={`Slide ${slide.index + 1}`}
            aria-current={slide.index === current}
            onClick={() => goTo(slide.index)}
          >
            {/* Number the thumbnail and reserve space using the original page proportions. */}
            <span className="num">{slide.index + 1}</span>
            <span className="thumb-img" style={{ aspectRatio: slide.aspect }}>
              <PageView doc={doc} index={slide.index} aspect={slide.aspect} />
            </span>
          </button>
        ))}
      </nav>
      <main className="center">
        {/* Draw the selected page at preview size. */}
        <div className="preview">
          <PageView doc={doc} index={current} aspect={selected.aspect} />
        </div>
        <div className="below">
          {/* Bind the editable cue to this slide so switching pages restores its own text. */}
          <label htmlFor="cue">
            Speaking cue <span className="opt">Optional</span>
          </label>
          <textarea
            id="cue"
            rows={3}
            placeholder="What will you say when you reach this slide?"
            value={selected.cue}
            onChange={(event) => setCue(current, event.currentTarget.value)}
          />
          {/* Keep simulation controls on the preparation screen. */}
          <TestPanel />
        </div>
      </main>
    </div>
  );
}
