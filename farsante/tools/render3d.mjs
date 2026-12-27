// Renderiza as imagens 3D para public/img. Usa o Playwright instalado na máquina (não é preciso para correr a aplicação).
// Atenção: substitui os ficheiros com os mesmos nomes. Se já puseste imagens tuas, não voltes a correr.
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
// o Three.js vem da pasta do Arena, neste mesmo repositório
const FICHEIROS = { '/cena3d.js': './cena3d.js', '/three.js': '../../public/vendor/three.module.min.js', '/three.core.min.js': '../../public/vendor/three.core.min.js' };
const srv = createServer(async (req, res) => {
  if (req.url === '/') return res.writeHead(200, { 'content-type': 'text/html' }).end('<!doctype html><meta charset="utf-8">');
  try { const d = await readFile(new URL(FICHEIROS[req.url] ?? 'nada', import.meta.url)); res.writeHead(200, { 'content-type': 'text/javascript' }).end(d); } catch { res.writeHead(404).end(); }
});
await new Promise((r) => srv.listen(0, r));
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage();
p.on('pageerror', (e) => console.error(e.message));
p.on('console', (m) => m.type() === 'error' && console.error(m.text()));
await p.goto(`http://localhost:${srv.address().port}/`);
const nomes = await p.evaluate(async () => { window.m = await import('/cena3d.js'); window.l = window.m.cenas(); return window.l.map((c) => [c.nome, !!c.png]); });
const so = process.argv.slice(2);
for (const [i, [nome, png]] of nomes.entries()) {
  if (so.length && !so.includes(nome)) continue;
  const url = await p.evaluate((i) => window.m.desenhar(window.l[i]), i);
  const dados = Buffer.from(url.split(',')[1], 'base64');
  if (nome === 'icone') {
    for (const s of [192, 512]) {
      const q = await b.newPage({ viewport: { width: s, height: s } });
      await q.setContent(`<body style="margin:0"><img src="${url}" style="width:${s}px">`);
      await q.screenshot({ path: new URL(`../public/img/icon-${s}.png`, import.meta.url).pathname });
      await q.close();
    }
  } else await writeFile(new URL(`../public/img/${nome}.${png ? 'png' : 'webp'}`, import.meta.url), dados);
}
await b.close();
srv.close();
console.log('Imagens 3D criadas em public/img');
