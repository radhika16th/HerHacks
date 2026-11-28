import { createRoot } from 'react-dom/client'; 
import { App } from './App'; 
import './styles.css'; 

const container = document.getElementById('root');

if (!container) {
  throw new Error('CueSlide requires an element with id="root".');
}

createRoot(container).render(<App />);
