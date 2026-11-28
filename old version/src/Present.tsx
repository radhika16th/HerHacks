import { useCallback, useEffect, useRef, useState } from 'react';
import { PageView } from './PageView';
import { exitPresenting, next, prev, toggleAuto, useViewer } from './store';

export function Present() {
    const { doc, slides, current, autoEnabled } = useViewer();
    const [visible, setVisible] = useState(true); // toolbar starts visible
    const timer = useRef<number | undefined>(undefined); // ID of the timer that hides the toolbar

    // Show the toolbar and restart its 2.5-second timer whenever the presenter interacts
    const wake = useCallback(() => {
        setVisible(true);
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(() => setVisible(false), 2500);
    }, []);

    useEffect(() => {
        wake(); // start the timer when presentation mode opens

        // Handle slide navigation and presentation shortcuts
        function handleKey(event: KeyboardEvent) {
            switch (event.key) {
                case 'ArrowRight':
                    next();
                    break;

                case 'ArrowLeft':
                    prev();
                    break;

                case ' ':
                    // Toggle once per press, even if the presenter holds down Space
                    if (!event.repeat) {
                        toggleAuto();
                    }
                    break;

                case 'Escape':
                    exitPresenting(); // return to the editor on the current slide
                    return;

                default:
                    return;
            }

            // Keep the arrow keys and Space from scrolling the page or activating a button
            event.preventDefault();
            wake();
        }

        window.addEventListener('keydown', handleKey);

        // Remove the shortcuts and cancel the timer when the presenter exits
        return () => {
            window.removeEventListener('keydown', handleKey);
            window.clearTimeout(timer.current);
        };
    }, [wake]);

    if (!doc) {
        return null;
    }

    return (
        <div className={visible ? 'present' : 'present idle'} onMouseMove={wake}>
            {/* Fit the current slide to the stage using its original aspect ratio */}
            <div className="stage">
                <PageView doc={doc} index={current} aspect={slides[current].aspect} />
            </div>

            {/* Moving the mouse brings these controls back into view */}
            <div
                className="bar"
                role="toolbar"
                aria-label="Presentation controls"
                onMouseDown={(event) => event.preventDefault()}
            >
                <button onClick={prev} disabled={current === 0} aria-label="Previous slide">
                    ‹
                </button>

                {/* Slide indexes start at 0, so add 1 for the displayed number */}
                <span className="pos" aria-live="polite">
                    Slide {current + 1} of {slides.length}
                </span>

                <button
                    onClick={next}
                    disabled={current === slides.length - 1}
                    aria-label="Next slide"
                >
                    ›
                </button>

                <span className="sep" />

                {/* Pausing auto-navigation still lets the presenter change slides manually */}
                <button
                    className={autoEnabled ? 'auto on' : 'auto'}
                    aria-pressed={autoEnabled}
                    onClick={toggleAuto}
                >
                    Auto-navigation {autoEnabled ? 'on' : 'paused'}
                </button>

                <span className="sep" />

                <button onClick={exitPresenting}>Exit</button>
            </div>
        </div>
    );
}
