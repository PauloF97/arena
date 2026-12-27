// Servidor do computador e dos testes. No site, a aplicação está na Hostinger e o resto no Supabase
// (supabase/funcao.ts): este ficheiro faz aqui o papel dos dois, incluindo o do Realtime.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomInt, createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { WebSocketServer } from 'ws';
import { criarNucleo } from './nucleo.js';
import { armazemDoAmbiente, emMemoria } from './contas.js';

const RAIZ = fileURLToPath(new URL('./public', import.meta.url));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };

// muda sempre que algum ficheiro muda: é o que faz o telemóvel ir buscar a versão nova
function versaoDosFicheiros() {
  const h = createHash('sha256');
  for (const f of readdirSync(RAIZ, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).sort()) h.update(f).update(readFileSync(f));
  return h.digest('hex').slice(0, 12);
}
const VERSAO = versaoDosFicheiros();
const emMemoriaFicheiros = new Map();

async function estatico(req, res) {
  let caminho;
  try { caminho = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400).end(); return; }
  if (caminho.endsWith('/')) caminho += 'index.html';
  const ficheiro = normalize(join(RAIZ, caminho));
  if (!ficheiro.startsWith(RAIZ + sep)) { res.writeHead(403).end(); return; }
  try {
    let f = emMemoriaFicheiros.get(ficheiro);
    if (!f) {
      let dados = await readFile(ficheiro);
      if (ficheiro === join(RAIZ, 'sw.js')) dados = Buffer.from(dados.toString().replace('__VERSAO__', VERSAO));
      f = { dados, etag: `"${createHash('sha1').update(dados).digest('base64url')}"` };
      emMemoriaFicheiros.set(ficheiro, f);
    }
    // imagens e letras mudam pouco: o navegador pode guardá-las um dia sem voltar a perguntar
    const cab = { etag: f.etag,
      'cache-control': /\.(webp|png|jpg|svg|woff2)$/.test(ficheiro) ? 'public, max-age=86400' : 'no-cache', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY', 'referrer-policy': 'same-origin', 'strict-transport-security': 'max-age=31536000' };
    if (req.headers['if-none-match']?.replace(/^W\//, '') === f.etag) { res.writeHead(304, cab).end(); return; }
    res.writeHead(200, { ...cab, 'content-type': TIPOS[extname(ficheiro)] ?? 'application/octet-stream' });
    res.end(f.dados);
  } catch { res.writeHead(404).end('Não encontrado'); }
}

export function criarServidor({ armazem = emMemoria(), exigeConta = false, email } = {}) {
  const canais = new Map();   // canal → ligações à escuta
  const difundir = async (mensagens) => {
    for (const { para, dados } of mensagens) for (const ws of canais.get(`realtime:${para}`) ?? []) {
      if (ws.readyState === 1) ws.send(JSON.stringify({ topic: `realtime:${para}`, event: 'broadcast', payload: { type: 'broadcast', event: 'm', payload: dados }, ref: null }));
    }
  };
  const nucleo = criarNucleo({ armazem, email, difundir, exigeConta });
  const http = createServer(async (req, res) => {
    const op = req.url.match(/^\/api\/([a-z]+)$/)?.[1];
    if (!op) return estatico(req, res);
    let texto = '';
    const limite = op === 'stripe' ? 200_000 : op === 'admin' ? 450_000 : 8000;
    for await (const bocado of req) { texto += bocado; if (texto.length > limite) return res.writeHead(413).end(); }
    const r = await nucleo.tratar(op, { metodo: req.method, tipo: req.headers['content-type'], texto, assinatura: req.headers['stripe-signature'],
      ip: String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress).split(',')[0].trim() });
    res.writeHead(r.estado, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(r.corpo));
  });
  http.gestao = nucleo.contas.gestao;

  // o mesmo protocolo do Supabase Realtime, só o necessário para os telemóveis
  const wss = new WebSocketServer({ server: http, path: '/realtime/v1/websocket', maxPayload: 8000 });
  wss.on('connection', (ws) => {
    ws.on('error', () => {});
    ws.on('message', (bruto) => {
      let m;
      try { m = JSON.parse(bruto); } catch { return; }
      if (m.event === 'phx_join' && String(m.topic).startsWith('realtime:')) {
        if (!canais.has(m.topic)) canais.set(m.topic, new Set());
        canais.get(m.topic).add(ws);
        ws.send(JSON.stringify({ topic: m.topic, event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: m.ref }));
      }
    });
    ws.on('close', () => canais.forEach((l, k) => { l.delete(ws); if (!l.size) canais.delete(k); }));
  });
  http.on('close', () => wss.close());
  return http;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const porta = Number(process.env.PORT) || 3000;
  criarServidor({ armazem: armazemDoAmbiente(), exigeConta: true }).listen(porta, () => console.log(`Jogatana em http://localhost:${porta}`));
}
