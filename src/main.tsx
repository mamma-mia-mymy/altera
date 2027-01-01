import { createRoot } from 'react-dom/client';
import './styles.css';
import { openStore } from './lib/store.ts';
import { App } from './App.tsx';
import { startOffline } from './lib/update.ts';

const root = document.getElementById('root')!;
openStore().then(() => createRoot(root).render(<App />)).catch((e) => {
  console.error(e); root.innerHTML = '<div style="position:fixed;inset:0;display:grid;place-content:center;text-align:center;padding:32px;gap:10px"><strong>ALTERA couldn’t open its storage</strong><span>If you’re in a private tab, open ALTERA in a normal one or from your Home Screen, then try again.</span></div>';
});

startOffline();
