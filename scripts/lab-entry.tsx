import { createRoot } from 'react-dom/client';
import '@fontsource/jersey-10/latin-400.css';
import '@fontsource/pixelify-sans/latin-600.css';
import '../src/ui/style.css';
import { Lab } from '../src/ui/Lab';
createRoot(document.getElementById('root')!).render(<Lab />);
