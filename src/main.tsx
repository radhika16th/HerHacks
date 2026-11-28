import { createRoot } from 'react-dom/client'; // Connect React to the page.
import { App } from './App'; // The component that chooses the current screen.
import './styles.css'; // Load the viewer's shared stylesheet.

// The Vite HTML entry point supplies this mount element.
const container = document.getElementById('root');

// Report a missing mount point before starting React.
if (!container) {
  throw new Error('CueSlide requires an element with id="root".');
}

createRoot(container).render(<App />); // Start the viewer inside the mount element.
