// Monta web-local/: a Arena a correr 100% no browser (sem servidor), para abrir no telemovel.
import fs from 'node:fs';
import path from 'node:path';
const root = path.join(import.meta.dirname, '..');
const out = path.join(root, 'web-local');
fs.rmSync(out, { recursive: true, force: true });
const cp = (from, to) => { fs.mkdirSync(path.dirname(path.join(out, to)), { recursive: true }); fs.copyFileSync(path.join(root, from), path.join(out, to)); };
for (const f of ['app.js', 'i18n.js', 'style.css', 'cards-ui.js', 'sfx.js', 'fx.js']) cp(`public/${f}`, f);
for (const f of ['cards', 'rng', 'sueca', 'subedesce', 'bingo', 'bots', 'rooms', 'fair', 'verify', 'profile', 'protocol']) cp(`src/${f}.js`, `engine/${f}.js`);
cp('local/socket.js', 'local/socket.js'); cp('local/store.js', 'local/store.js');
fs.writeFileSync(path.join(out, 'boot.js'), `// Troca o WebSocket por uma sala que corre dentro da pagina e so depois arranca a app.
import { LocalSocket } from './local/socket.js';
window.WebSocket = LocalSocket;
await import('./app.js');
`);
fs.writeFileSync(path.join(out, 'index.html'), `<!DOCTYPE html>
<html lang="pt">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="theme-color" content="#0b1d16">
  <title>Arena · Sueca, Sobe e Desce e Bingo</title>
  <meta name="claude:search" content="Card and bingo tournament game prototype with entry-fee rooms, a house commission and a prize for the winner, played against bots. Games are Sueca, Up and Down (Sobe e Desce) and 90-ball Bingo, in Portuguese, English and Spanish. Dark green card-table look; balances are demo euros.">
  <link rel="stylesheet" href="style.css">
</head>
<body>
  <div id="app"></div>
  <div id="toasts" aria-live="polite"></div>
  <script type="module" src="boot.js"></script>
</body>
</html>
`);
console.log('web-local pronto:', fs.readdirSync(out, { recursive: true }).length, 'entradas');
