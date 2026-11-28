import { useEffect, useState } from 'react';
import { ExtractionPanel } from './ExtractionPanel';
import { PageView } from './PageView';
import {
    closeDeck,
    goTo,
    requestAutoSlide,
    setAuto,
    setCue,
    startPresenting,
    useViewer,
    type AutoResult,
} from './store';

// Test how the viewer responds when the speech matcher requests a slide
function TestPanel() {
    const { slides, autoEnabled } = useViewer();
    const [target, setTarget] = useState(0); // slide index selected in the dropdown
    const [message, setMessage] = useState('');

    function simulateMatch() {
        // Send the selected slide to the same function the speech matcher uses
        const result = requestAutoSlide(target);
        const number = target + 1; // slide indexes start at 0, but displayed numbers start at 1

        // Show a different message depending on how the viewer handled the request
        const messages: Record<AutoResult, string> = {
            accepted: `Jumped to slide ${number}.`,
            same: `Already on slide ${number}.`,
            paused: 'Ignored: auto-navigation is off.',
            invalid: 'Ignored: that slide doesn’t exist.',
            'no-deck': 'No deck is open.',
        };

        setMessage(messages[result]);
    }

    return (
        <details className="test">
            <summary>Test auto-navigation</summary>

            <div className="test-body">
                <label>
                    Target slide{' '}
                    <select
                        value={target}
                        onChange={(event) => {
                            // Dropdown values are strings, so convert the value to a slide index
                            setTarget(Number(event.currentTarget.value));
                            setMessage(''); // clear the result for the previous target
                        }}
                    >
                        {slides.map((slide) => (
                            <option key={slide.index} value={slide.index}>
                                Slide {slide.index + 1}
                            </option>
                        ))}
                    </select>
                </label>

                <button className="secondary" onClick={simulateMatch}>
                    Simulate match
                </button>

                {/* This checkbox and the presentation toolbar share the same setting */}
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
    // Get the open PDF and the slide currently selected in the viewer
    const { doc, slides, current, fileName } = useViewer();

    useEffect(() => {
        // When the slide changes, scroll just enough to keep its thumbnail visible
        document.querySelector('.thumb.sel')?.scrollIntoView({ block: 'nearest' });
    }, [current]);

    if (!doc) {
        return null;
    }

    const selected = slides[current]; // used for the preview and speaking cue

    return (
        <div className="editor">
            {/* Show the deck details and controls for opening or presenting a deck */}
            <header className="topbar">
                <button className="ghost" onClick={closeDeck}>
                    New deck
                </button>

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

            {/* Show a thumbnail for each slide and highlight the selected one */}
            <nav className="strip" aria-label="Slides">
                {slides.map((slide) => (
                    <button
                        key={slide.index}
                        className={slide.index === current ? 'thumb sel' : 'thumb'}
                        aria-label={`Slide ${slide.index + 1}`}
                        aria-current={slide.index === current}
                        onClick={() => goTo(slide.index)}
                    >
                        <span className="num">{slide.index + 1}</span>

                        <span className="thumb-img" style={{ aspectRatio: slide.aspect }}>
                            <PageView doc={doc} index={slide.index} aspect={slide.aspect} />
                        </span>
                    </button>
                ))}
            </nav>

            <main className="center">
                {/* Use the same PDF renderer as the thumbnails for the larger preview */}
                <div className="preview">
                    <PageView doc={doc} index={current} aspect={selected.aspect} />
                </div>

                <div className="below">
                    {/* Each slide has its own cue, saved as the presenter types */}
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

                    {/* The extraction panel shows the text, visual description, and sources for the selected slide */}
                    <ExtractionPanel key={selected.index} doc={doc} slide={selected} />
                    <TestPanel />
                </div>
            </main>
        </div>
    );
}