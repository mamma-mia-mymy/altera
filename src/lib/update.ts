/** Offline setup, and app updates that never interrupt you: applied as ALTERA opens, or when you tap Update. */
import { toast } from '../components/ui.tsx';
let asked = false;
export function startOffline() {
  if (!('serviceWorker' in navigator) || !import.meta.env.PROD) return; const sw = navigator.serviceWorker; const opened = Date.now(); let checked = Date.now();
  const use = (w: ServiceWorker) => { asked = true; w.postMessage('update-now'); };
  sw.addEventListener('controllerchange', () => { if (asked) location.reload(); });
  addEventListener('load', async () => {
    try {
      const reg = await sw.register('./sw.js', { updateViaCache: 'none' });
      const ready = (w: ServiceWorker | null) => { if (!w || !sw.controller) return; if (Date.now() - opened < 2500) use(w); else toast('A new version of ALTERA is ready', { label: 'Update', run: () => use(w) }); };
      ready(reg.waiting); reg.addEventListener('updatefound', () => { const w = reg.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') ready(w); }); });
      document.addEventListener('visibilitychange', () => { if (!document.hidden && navigator.onLine && Date.now() - checked > 3600e3) { checked = Date.now(); reg.update().catch(() => {}); } });
    } catch (e) { console.error('offline setup failed', e); }
  });
}
