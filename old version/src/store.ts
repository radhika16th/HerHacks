import { useSyncExternalStore } from 'react';
import { openPdf, type PDFDoc, type SlideData } from './pdf';

export type View = 'upload' | 'prepare' | 'present';

// State shared by the upload, preparation, and presentation screens
export interface ViewerState {
    view: View;
    loading: boolean;
    error: string | null;
    fileName: string;
    doc: PDFDoc | null; // PDF document used to render the slides
    slides: SlideData[]; // extracted text, speaking cue, and aspect ratio for each slide
    current: number; // index of the selected slide, starting at 0
    autoEnabled: boolean; // whether the speech matcher can change slides
}

// Possible results when the speech matcher requests a slide
export type AutoResult = 'accepted' | 'same' | 'paused' | 'invalid' | 'no-deck';

// Start on the upload screen with no deck open
const initialState: ViewerState = {
    view: 'upload',
    loading: false,
    error: null,
    fileName: '',
    doc: null,
    slides: [],
    current: 0,
    autoEnabled: true,
};

let state = initialState;
let loadId = 0; // identifies the latest request to open a deck
const listeners = new Set<() => void>();

// Merge the changed fields into the state, then notify everyone listening
function update(changes: Partial<ViewerState>) {
    state = { ...state, ...changes };
    listeners.forEach((notify) => notify());
}

export const getState = () => state;

export function subscribe(notify: () => void) {
    listeners.add(notify);

    // Return a cleanup function so the caller can stop listening
    return () => {
        listeners.delete(notify);
    };
}

// React components use this hook to read the state and receive updates
export const useViewer = () => useSyncExternalStore(subscribe, getState);

// Open a PDF using bytes from either an uploaded file or the sample deck
async function load(readBytes: () => Promise<ArrayBuffer>, fileName: string) {
    const request = ++loadId;
    update({ loading: true, error: null });

    try {
        const { doc, slides } = await openPdf(await readBytes());

        // A different deck may have been opened or closed while this PDF was loading
        if (request !== loadId) {
            await doc.destroy();
            return;
        }

        // Switch to the new deck before releasing the previous PDF
        const previous = state.doc;
        update({ ...initialState, view: 'prepare', doc, slides, fileName });
        void previous?.destroy();
    } catch (error) {
        // An older request's error should not appear on the current deck
        if (request !== loadId) {
            return;
        }

        // Give the presenter specific instructions if the PDF requires a password
        const locked = error instanceof Error && error.name === 'PasswordException';
        const message = locked
            ? 'This PDF is password protected. Export an unprotected copy and try again.'
            : 'We couldn’t read that file. Make sure it’s a valid PDF exported from your slides app, then try again.';

        update({ loading: false, error: message });
    }
}

export function openFile(file: File) {
    // Accept a PDF by its file type or extension because the browser may omit the type
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
        update({ error: 'That file isn’t a PDF. Export your deck as a PDF and try again.' });
        return;
    }

    return load(() => file.arrayBuffer(), file.name);
}

export function loadSample() {
    return load(async () => {
        // Use the app's base URL so the sample also works when hosted in a subfolder
        const response = await fetch(import.meta.env.BASE_URL + 'sample.pdf');

        if (!response.ok) {
            throw new Error('Could not load the sample PDF.');
        }

        return response.arrayBuffer();
    }, 'CueSlide sample.pdf');
}

export function closeDeck() {
    loadId++; // prevent a pending load from reopening the deck after it closes
    exitPresenting();

    // Keep a reference to the PDF so we can release it after resetting the viewer
    const previous = state.doc;
    update(initialState);
    void previous?.destroy();
}

// Both manual and automatic navigation use this check to stay within the deck
function isValidIndex(index: number) {
    return Number.isInteger(index) && index >= 0 && index < state.slides.length;
}

export function goTo(index: number) {
    if (isValidIndex(index)) {
        update({ current: index });
    }
}

export const next = () => goTo(state.current + 1);
export const prev = () => goTo(state.current - 1);

// The checkbox sets auto-navigation directly, while Space and the toolbar toggle it
export const setAuto = (enabled: boolean) => update({ autoEnabled: enabled });
export const toggleAuto = () => setAuto(!state.autoEnabled);

export function setCue(index: number, cue: string) {
    // Copy the edited slide with its new cue and keep the other slides as they are
    const slides = state.slides.map((slide) =>
        slide.index === index ? { ...slide, cue } : slide,
    );

    update({ slides });
}

// Handle a speech match and tell the caller whether the slide changed
export function requestAutoSlide(index: number): AutoResult {
    if (!state.doc) {
        return 'no-deck';
    }

    if (!isValidIndex(index)) {
        return 'invalid';
    }

    if (!state.autoEnabled) {
        return 'paused'; // the presenter can still change slides manually
    }

    if (index === state.current) {
        return 'same';
    }

    update({ current: index });
    return 'accepted';
}

// Give the matcher each slide's index, extracted PDF text, and optional speaking cue
// export const getMatchingSlides = () =>
//     state.slides.map(({ index, text, cue }) => ({ index, text, cue }));

// Save the visual description of a slide in the store so the matcher can use it
export function setVisualDescription(doc: PDFDoc, index: number, description: string) {
    if (state.doc !== doc || !isValidIndex(index)) return;

    const slides = state.slides.map(slide =>
        slide.index === index
            ? { ...slide, visualDescription: description }
            : slide
    );

    update({ slides });
}

// Return each slide's index, extracted text, optional speaking cue, and optional visual description
export const getMatchingSlides = () =>
    state.slides.map(({ index, text, cue, visualDescription }) => ({
        index,
        text: [text, visualDescription].filter(Boolean).join('\n'),
        cue,
    }));

let fullscreenActive = false; // fullscreen state from the previous browser event

export function startPresenting() {
    // Open the presentation view before asking the browser to enter fullscreen
    update({ view: 'present' });

    void document.documentElement.requestFullscreen?.().catch(() => {
        // If the browser declines, the presenter can still use the current window
    });
}

export function exitPresenting() {
    if (state.view !== 'present') {
        return;
    }

    update({ view: 'prepare' }); // return to the editor on the same slide

    if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => {
            // The browser may already be leaving fullscreen after Escape
        });
    }
}

// Return to the editor if the presenter exits fullscreen through the browser
document.addEventListener('fullscreenchange', () => {
    const active = Boolean(document.fullscreenElement);

    if (fullscreenActive && !active) {
        exitPresenting();
    }

    fullscreenActive = active;
});

// Functions the speech matcher can access through window.cueSlide
const matcherApi = {
    requestAutoSlide,
    getSlides: getMatchingSlides,
    getCurrentSlide: () => state.current,
    subscribe,
};

// Tell TypeScript which functions are available on window.cueSlide
declare global {
    interface Window {
        cueSlide: typeof matcherApi;
    }
}

window.cueSlide = matcherApi;