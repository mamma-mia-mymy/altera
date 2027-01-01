import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Writes dist/sw.js with the exact list of files the installed app needs to open with no connection.
 * Narration audio and the optional voice engine are left out on purpose: you choose what to download in the app.
 */
function offlineShell(): Plugin {
  let out = 'dist';
  const skip = (f: string) => f === 'sw.js' || f.endsWith('.map') || (/\.mp3$/.test(f) && !f.startsWith('audio/samples/')) || /^voice-engine\//.test(f) || /kokoro/.test(f);
  return {
    name: 'altera-offline-shell', apply: 'build',
    configResolved(c) { out = path.resolve(c.root, c.build.outDir); },
    closeBundle() {
      const walk = (d: string): string[] => readdirSync(d).flatMap((n) => { const p = path.join(d, n); return statSync(p).isDirectory() ? walk(p) : [p]; });
      const files = walk(out).map((p) => path.relative(out, p).replaceAll('\\', '/')).filter((f) => !skip(f)).sort();
      const hash = createHash('sha1'); for (const f of files) hash.update(f).update(readFileSync(path.join(out, f)));
      const version = hash.digest('hex').slice(0, 12);
      const sw = readFileSync('src/sw.js', 'utf8').replace('__VERSION__', version).replace("'__FILES__'", JSON.stringify(files));
      writeFileSync(path.join(out, 'sw.js'), sw);
      const size = files.reduce((n, f) => n + statSync(path.join(out, f)).size, 0);
      console.log(`offline shell ${version}: ${files.length} files, ${(size / 1e6).toFixed(1)} MB`);
    },
  };
}

/** Serves the optional voice generator's files from this site, so no third-party CDN is involved. */
function voiceEngine(): Plugin {
  const files: Record<string, string> = Object.fromEntries([
    ...['ort-wasm-simd-threaded.jsep.mjs', 'ort-wasm-simd-threaded.jsep.wasm'].map((f) => [f, `node_modules/@huggingface/transformers/dist/${f}`]),
    ...['af_heart', 'bf_emma', 'am_michael', 'af_bella'].map((v) => [`${v}.bin`, `node_modules/kokoro-js/voices/${v}.bin`]),
  ]);
  return {
    name: 'altera-voice-engine',
    configureServer(s) { s.middlewares.use((q, r, next) => { const f = files[(q.url ?? '').split('?')[0].split('/voice-engine/')[1] ?? '']; if (!f) return next(); r.setHeader('content-type', f.endsWith('.mjs') ? 'text/javascript' : f.endsWith('.wasm') ? 'application/wasm' : 'application/octet-stream'); r.end(readFileSync(f)); }); },
    generateBundle() { for (const [n, f] of Object.entries(files)) this.emitFile({ type: 'asset', fileName: `voice-engine/${n}`, source: readFileSync(f) }); },
  };
}

export default defineConfig({
  base: './', // relative paths, so it works at username.github.io/any-repo-name/
  plugins: [react(), tailwindcss(), voiceEngine(), offlineShell()],
  worker: { format: 'es' },
  build: { target: 'es2022', chunkSizeWarningLimit: 3000 },
  server: { port: 5173 }, preview: { port: 4173 },
});
