// Each component owns one screen in the viewer.
import { Prepare } from './Prepare';
import { Present } from './Present'; // Audience-facing presentation
import { Upload } from './Upload'; // Starting screen for choosing a deck
import { useViewer } from './store'; // Subscribe to the active view

// mount the screen that matches the current view. The store tracks which one is active.
const screens = {
    upload: Upload, // Choose a PDF.
    prepare: Prepare, // Preview slides and edit speaking cues.
    present: Present, // Show the selected slide to the audience.
};

export function App() {
    // Re-render when the store changes
    const { view } = useViewer();

    // Select the appropriate screen based on the current view
    const Screen = screens[view];

    return <Screen />; // Mount only the active screen
}
