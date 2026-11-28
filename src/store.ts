import { useSyncExternalStore } from 'react'; // Keep React synchronized with the shared state.
import { openPdf, type PDFDoc, type SlideData } from './pdf'; // Load the document and slide metadata.

export type View = 'upload' | 'prepare' | 'present'; // Screens supported by App.

export interface ViewerState {
    view: View; // Screen currently mounted.
    loading: boolean; // Whether a deck is being opened.
    error: string | null; // Message shown on the upload screen.
    fileName: string; // Label displayed above the editor.
    doc: PDFDoc | null; // Live PDF.js document used for rendering.
    slides: SlideData[]; // Ordered metadata and speaking cues.
    current: number; // Selected slide, starting at zero.
    autoEnabled: boolean; // Controls automatic jumps independently of manual navigation.
}

// The matcher receives one of these outcomes for each navigation request.
export type AutoResult = 'accepted' | 'same' | 'paused' | 'invalid' | 'no-deck';

const initialState: ViewerState = {
    view: 'upload', // Start at the file picker.
    loading: false, // No pending file read.
    error: null, // No error to display.
    fileName: '', // No deck title yet.
    doc: null, // No document to render.
    slides: [], // No extracted pages yet.
    current: 0, // Select the first slide when a deck opens.
    autoEnabled: true, // Enable speech-driven navigation for new decks.
};

let state = initialState; // Replace this snapshot on every update.
let loadId = 0; // Only the latest open request may install a document.
const listeners = new Set<() => void>(); // React and external subscribers share notifications.

function update(changes: Partial<ViewerState>) {
    state = { ...state, ...changes }; // Keep fields the caller did not change.
    listeners.forEach((notify) => notify()); // Let subscribers read the new snapshot.
}

export const getState = () => state; // Return the same object until the next update.

export function subscribe(notify: () => void) {
    listeners.add(notify); // Register a callback for future updates.
    return () => {
        listeners.delete(notify);
    }; // Remove it when the subscriber disconnects.
}

export const useViewer = () => useSyncExternalStore(subscribe, getState); // React entry point.

// Both the file picker and the sample deck use the same loading and error handling.
async function load(readBytes: () => Promise<ArrayBuffer>, fileName: string) {
    const request = ++loadId; // Remember which request owns the eventual result.

    update({ loading: true, error: null }); // Clear feedback from earlier attempts.

    try {
        const { doc, slides } = await openPdf(await readBytes()); // Parse bytes from either source.

        if (request !== loadId) {
            await doc.destroy(); // A newer request or a closed deck superseded this one.
            return;
        }

        const previous = state.doc; // Release the previous document after switching snapshots.

        // Start the new deck on slide one with automatic navigation enabled.
        update({ ...initialState, view: 'prepare', doc, slides, fileName });
        void previous?.destroy(); // Its canvases no longer need its worker.
    } catch (error) {
        if (request !== loadId) {
            return; // Ignore errors from obsolete requests.
        }

        // PDF.js identifies protected documents with this error name.

        const locked = error instanceof Error && error.name === 'PasswordException';
        const message = locked
            ? 'This PDF is password protected. Export an unprotected copy and try again.'
            : 'We couldn’t read that file. Make sure it’s a valid PDF exported from your slides app, then try again.';
        update({ loading: false, error: message }); // Allow another upload attempt.
    }
}

export function openFile(file: File) {
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
        update({ error: 'That file isn’t a PDF. Export your deck as a PDF and try again.' });
        return; // Accept either the PDF media type or a PDF filename.
    }

    return load(() => file.arrayBuffer(), file.name); // Read the chosen local file.
}

export function loadSample() {
    return load(async () => {
        const response = await fetch(import.meta.env.BASE_URL + 'sample.pdf'); // Support subpath deployments.

        if (!response.ok) {
            throw new Error('Could not load the sample PDF.');
        }

        return response.arrayBuffer(); // Pass sample bytes through the regular PDF reader.
    }, 'CueSlide sample.pdf');
}

export function closeDeck() {
    loadId++; // Prevent an outstanding load from reopening the editor.
    exitPresenting(); // Restore normal browser viewing if necessary.

    const previous = state.doc; // Retain the handle long enough to release it.

    update(initialState); // Clear all deck-specific data together.
    void previous?.destroy(); // Release PDF.js resources.
}

// Guard both manual and automatic navigation with the same bounds check.
function isValidIndex(index: number) {
    return Number.isInteger(index) && index >= 0 && index < state.slides.length;
}

export function goTo(index: number) {
    if (isValidIndex(index)) {
        update({ current: index }); // Manual jumps work even while paused.
    }
}

export const next = () => goTo(state.current + 1); // Stop naturally at the last slide.
export const prev = () => goTo(state.current - 1); // Stop naturally at the first slide.
export const setAuto = (enabled: boolean) => update({ autoEnabled: enabled }); // Set explicitly.
export const toggleAuto = () => setAuto(!state.autoEnabled); // Used by Space and the toolbar.

export function setCue(index: number, cue: string) {
    const slides = state.slides.map(
        (slide) => (slide.index === index ? { ...slide, cue } : slide), // Copy only the edited slide.
    );

    update({ slides }); // Publish the revised cue to the editor and matcher.
}

export function requestAutoSlide(index: number): AutoResult {
    if (!state.doc) {
        return 'no-deck'; // There is nothing to navigate.
    }

    if (!isValidIndex(index)) {
        return 'invalid'; // Reject missing or fractional slide indexes.
    }

    if (!state.autoEnabled) {
        return 'paused'; // Respect the presenter's pause control.
    }

    if (index === state.current) {
        return 'same'; // Already displaying the requested slide.
    }

    update({ current: index }); // The editor and presentation share this selection.
    return 'accepted'; // Report a successful automatic jump.
}

export const getMatchingSlides = () =>
    state.slides.map(({ index, text, cue }) => ({ index, text, cue })); // Public matcher data.

let fullscreenActive = false; // Track whether this presentation actually entered fullscreen.

export function startPresenting() {
    update({ view: 'present' }); // Also works when browser fullscreen is unavailable.
    void document.documentElement.requestFullscreen?.().catch(() => {
        // The presentation still fills the browser viewport when permission is declined.
    });
}

export function exitPresenting() {
    if (state.view !== 'present') {
        return; // Handle repeated exit events safely.
    }

    update({ view: 'prepare' }); // Keep the current slide selected in the editor.

    if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {
            // The browser may already be leaving fullscreen after Escape.
        });
    }
}

document.addEventListener('fullscreenchange', () => {
    const active = Boolean(document.fullscreenElement); // Read the browser's actual state.

    if (fullscreenActive && !active) {
        exitPresenting(); // Native Escape should reopen the editor.
    }

    fullscreenActive = active; // Remember this transition for the next event.
});

const matcherApi = {
    requestAutoSlide, // Submit a zero-based slide index.
    getSlides: getMatchingSlides, // Read text and cues for every slide.
    getCurrentSlide: () => state.current, // Read the currently selected index.
    subscribe, // Listen for changes and receive an unsubscribe callback.
};

declare global {
    interface Window {
        cueSlide: typeof matcherApi; // Type the integration used by browser-side matchers.
    }
}

window.cueSlide = matcherApi; // Expose the same actions the React UI uses.
