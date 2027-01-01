// Draws the app icon and saves every size. Usage: node scripts/make-icon.mjs [path-to-chrome]
import { chromium } from 'playwright';
const petal = (a, len, wide, fill, o) => `<path transform="rotate(${a} 256 372)" d="M256 372C${256 - wide} ${372 - len * 0.38} ${256 - wide * 0.82} ${372 - len * 0.8} 256 ${372 - len}C${256 + wide * 0.82} ${372 - len * 0.8} ${256 + wide} ${372 - len * 0.38} 256 372Z" fill="url(#${fill})" opacity="${o}"/>`;
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="100%" height="100%"><defs>
<linearGradient id="bg" x1=".1" y1="0" x2=".85" y2="1"><stop offset="0" stop-color="#ffc2d1"/><stop offset=".48" stop-color="#f27fa3"/><stop offset="1" stop-color="#b467b8"/></linearGradient>
<radialGradient id="glow" cx=".5" cy=".62" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="far" gradientUnits="userSpaceOnUse" x1="256" y1="130" x2="256" y2="372"><stop offset="0" stop-color="#ffeaf1"/><stop offset="1" stop-color="#f7a9c2"/></linearGradient>
<linearGradient id="near" gradientUnits="userSpaceOnUse" x1="256" y1="130" x2="256" y2="372"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#fff3f7"/><stop offset="1" stop-color="#ffc4d6"/></linearGradient></defs>
<rect width="512" height="512" fill="url(#bg)"/><rect width="512" height="512" fill="url(#glow)"/>
${[-78, 78].map((a) => petal(a, 196, 60, 'far', 0.75)).join('')}${[-52, 52].map((a) => petal(a, 226, 66, 'far', 0.88)).join('')}${[-27, 27].map((a) => petal(a, 246, 70, 'near', 0.9)).join('')}${petal(0, 262, 74, 'near', 1)}
</svg>`;
const b = await chromium.launch(process.argv[2] ? { executablePath: process.argv[2] } : {}); const p = await b.newPage();
for (const [n, s] of [['icon-512', 512], ['icon-192', 192], ['apple-touch-icon', 180], ['favicon', 64]]) { await p.setViewportSize({ width: s, height: s }); await p.setContent(`<style>*{margin:0}svg{display:block}</style>${svg}`); await p.screenshot({ path: `public/icons/${n}.png` }); }
await b.close();
