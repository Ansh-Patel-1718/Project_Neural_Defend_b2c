import { createRoot } from 'react-dom/client';
import App from './App';
import { PlayerProvider } from './lib/store';
import './index.css';
import { customVoices } from './lib/customVoices';

void customVoices.load();

createRoot(document.getElementById('root')!).render(<PlayerProvider><App /></PlayerProvider>);
