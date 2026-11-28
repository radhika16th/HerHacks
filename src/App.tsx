// Each component owns one screen in the viewer.
import { Prepare } from './Prepare';
import { Present } from './Present'; // Audience-facing presentation.
import { Upload } from './Upload'; // Starting screen for choosing a deck.
import { useViewer } from './store'; // Subscribe to the active view.

// Use the current view as a key so switching screens needs no nested conditions.
const screens = {
    upload: Upload, // Choose a PDF.
    prepare: Prepare, // Preview slides and edit speaking cues.
    present: Present, // Show the selected slide to the audience.
};

export function App() {
    const { view } = useViewer(); // Re-render when the store changes.
    const Screen = screens[view]; // React treats a capitalized variable as a component.

    return <Screen />; // Mount only the active screen.
}
