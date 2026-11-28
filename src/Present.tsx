import { useCallback, useEffect, useRef, useState } from 'react'; // Manage toolbar visibility and keyboard events.
import { PageView } from './PageView'; // Draw slides with the same renderer used by the editor.
import { exitPresenting, next, prev, toggleAuto, useViewer } from './store'; // Shared presentation actions.

export function Present() {
  const { doc, slides, current, autoEnabled } = useViewer(); // Read the currently visible slide.
  const [visible, setVisible] = useState(true); // Show the controls when presenting starts.
  const timer = useRef<number | undefined>(undefined); // Keep the pending hide timeout across renders.
  const wake = useCallback(() => {
    setVisible(true); // Bring the toolbar back when the presenter interacts.
    window.clearTimeout(timer.current); // Restart the inactivity countdown.
    timer.current = window.setTimeout(() => setVisible(false), 2500); // Hide after 2.5 idle seconds.
  }, []);

  useEffect(() => {
    wake(); // Start the first countdown.

    function handleKey(event: KeyboardEvent) {
      switch (event.key) {
        case 'ArrowRight':
          next(); // Advance one slide within bounds.
          break;
        case 'ArrowLeft':
          prev(); // Go back one slide within bounds.
          break;
        case ' ':
          if (!event.repeat) {
            toggleAuto(); // Holding Space should toggle only once.
          }
          break;
        case 'Escape':
          exitPresenting(); // Return to the editor on this slide.
          return;
        default:
          return; // Leave unrelated browser shortcuts alone.
      }

      event.preventDefault(); // Prevent scrolling or activating a focused button for handled shortcuts.
      wake(); // Show controls after a navigation shortcut.
    }

    window.addEventListener('keydown', handleKey); // Keyboard controls work across the presentation.
    return () => {
      window.removeEventListener('keydown', handleKey); // Shortcuts apply only in presentation mode.
      window.clearTimeout(timer.current); // Cancel the timer when returning to the editor.
    };
  }, [wake]);

  if (!doc) {
    return null; // Wait for a loaded document before accessing a slide.
  }

  return (
    <div className={visible ? 'present' : 'present idle'} onMouseMove={wake}>
      {/* Fit the current page to the entire available stage. */}
      <div className="stage">
        <PageView doc={doc} index={current} aspect={slides[current].aspect} />
      </div>
      {/* Mouse controls share the same navigation functions as the keyboard. */}
      <div
        className="bar"
        role="toolbar"
        aria-label="Presentation controls"
        onMouseDown={(event) => event.preventDefault()}
      >
        <button onClick={prev} disabled={current === 0} aria-label="Previous slide">
          ‹
        </button>
        {/* Announce the human-readable position when slides change. */}
        <span className="pos" aria-live="polite">
          Slide {current + 1} of {slides.length}
        </span>
        <button onClick={next} disabled={current === slides.length - 1} aria-label="Next slide">
          ›
        </button>
        <span className="sep" />
        {/* Keep button appearance, accessible state, and label in sync. */}
        <button
          className={autoEnabled ? 'auto on' : 'auto'}
          aria-pressed={autoEnabled}
          onClick={toggleAuto}
        >
          Auto-navigation {autoEnabled ? 'on' : 'paused'}
        </button>
        <span className="sep" />
        {/* Leave fullscreen and restore the editor. */}
        <button onClick={exitPresenting}>Exit</button>
      </div>
    </div>
  );
}
