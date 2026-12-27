// Serve a aplicação e gere as salas do modo multidispositivo (WebSocket em /ws).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomInt, createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { WebSocketServer } from 'ws';
import { MIN_JOGADORES, MAX_JOGADORES, SEGUNDOS_DESENHO, CORES_TRACO, configurar, distribuir, papel, impostores, contar, apanhados, limparEscolhas, acertou, descobertos, temUltima, pontosDaRonda, campeoes } from './public/game.js';
import { criarContas, armazemDoAmbiente, emMemoria } from './contas.js';
import { CATEGORIAS } from './public/words.js';
import { PREMIUM } from './premium.js';

const RAIZ = fileURLToPath(new URL('./public', import.meta.url));
const TIPOS = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const MAX_PONTOS = 8000;
const SALA_PARADA_MS = 2 * 60 * 60 * 1000;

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

const SEGUNDOS_ULTIMA = 45;

export function criarServidor({ armazem = emMemoria(), exigeConta = false, email } = {}) {
  const salas = new Map();
  const contas = criarContas(armazem, email);
  const http = createServer((req, res) => {
    const op = req.url.match(/^\/api\/([a-z]+)$/)?.[1];
    if (req.url === '/api/stripe' && req.method === 'POST') contas.aviso(req, res);
    else if (op) contas.pedido(req, res, op);
    else estatico(req, res);
  });
  const wss = new WebSocketServer({ server: http, path: '/ws', maxPayload: 8000 });

  const ligados = (s) => s.jogadores.filter((j) => j.ws);
  const enviar = (ws, m) => ws?.readyState === 1 && ws.send(JSON.stringify(m));
  contas.contarSalas(() => salas.size);
  http.gestao = contas.gestao;
  // definições do painel, sempre à mão para as salas
  let cfgAtual = { jogos: {}, categorias: [] };
  const lerCfg = () => contas.gestao.ler().then((c) => (cfgAtual = c));
  lerCfg();
  const ligadas = (l) => l.filter((c) => !cfgAtual.categorias.includes(c.id));
  const nomeLimpo = (n) => String(n ?? '').replace(/\s+/g, ' ').trim().slice(0, 14);

  function vista(s, i) {
    const r = s.ronda;
    const v = {
      codigo: s.codigo, eu: i, anfitriao: s.jogadores.findIndex((j) => j.id === s.anfitriao), fase: s.fase, cfg: s.cfg,
      jogadores: s.jogadores.map((j) => ({ pontos: s.placar.get(j.id) ?? 0, nome: j.nome, avatar: j.avatar, eq: j.eq, ligado: !!j.ws, pronto: j.pronto })),
    };
    if (!r || s.fase === 'sala') return v;
    v.ronda = s.numero;
    v.modo = r.modo;
    v.impostores = r.impostores;
    // quem entrou a meio não tem papel nesta ronda
    if (i >= r.n) return { ...v, espera: true };
    v.papel = papel(r, i);
    if (['conversa', 'voto', 'ultima', 'fim'].includes(s.fase)) {
      v.comeca = r.comeca;
      if (r.modo === 'perguntas') { v.pergunta = r.pergunta; v.respostas = s.jogadores.slice(0, r.n).map((j) => j.entrega ?? ''); }
    }
    if (r.modo === 'desenho' && s.fase !== 'papel') v.riscos = s.riscos;
    if (s.fase === 'desenho') { v.vez = s.vez; v.turno = s.turno; v.falta = Math.max(0, s.fim - Date.now()); }
    if (s.fase === 'conversa') v.falta = Math.max(0, s.fim - Date.now());
    if (s.fase === 'voto') v.votou = s.jogadores.map((j) => !!j.voto);
    if (s.fase === 'ultima') v.descobertos = descobertos(r, votosDe(s));
    if (s.fase === 'fim') v.resultado = { ...s.resultado, impostores: impostores(r), palavra: r.palavra ?? null, perguntaImp: r.perguntaImp ?? null, reviravolta: r.reviravolta ?? null, porJogador: r.porJogador ?? null };
    return v;
  }
  const difundir = (s) => s.jogadores.forEach((j, i) => enviar(j.ws, { t: 'sala', sala: vista(s, i) }));

  // estatísticas de quem tem conta (cada conta conta uma vez por ronda)
  function pontuar(s) {
    const r = s.ronda, vistas = new Set();
    // só há moedas e caixas com pelo menos 3 contas diferentes na sala
    const haPremio = new Set(s.jogadores.slice(0, r.n).map((j) => j.conta).filter(Boolean)).size >= MIN_JOGADORES;
    s.jogadores.slice(0, r.n).forEach((j, i) => {
      if (!j.conta || vistas.has(j.conta)) return;
      vistas.add(j.conta);
      const vitoria = s.resultado.ganhos[i] > 0;
      contas.somar(j.conta, { vitoria, impostor: r.imp[i] });
      if (haPremio) contas.premiar(j.conta, vitoria, { jogo: 'farsante', impostor: r.imp[i] }).then((p) => p && enviar(j.ws, { t: 'premio', ...p })).catch((e) => console.error('prémio:', e.message));
    });
  }

  function mudar(s, fase) {
    clearTimeout(s.relogio);
    s.fase = fase;
    s.jogadores.forEach((j) => (j.pronto = false));
    if (fase === 'conversa') {
      s.fim = Date.now() + s.ronda.duracao * 1000;
      s.relogio = setTimeout(() => { mudar(s, 'voto'); difundir(s); }, s.ronda.duracao * 1000);
    }
    if (fase === 'voto') s.jogadores.forEach((j) => (j.voto = null));
    if (fase === 'ultima') s.relogio = setTimeout(() => { mudar(s, 'fim'); difundir(s); }, SEGUNDOS_ULTIMA * 1000);
    if (fase === 'fim') terminar(s);
  }
  const votosDe = (s) => s.jogadores.slice(0, s.ronda.n).map((j) => j.voto);
  function terminar(s) {
    const r = s.ronda, { palpite, ultima } = s;
    // quem arriscou antes da votação acaba a ronda sem votos
    const votos = palpite ? [] : votosDe(s), ganhos = pontosDaRonda(r, votos, { palpite, ultima }), vistos = descobertos(r, votos);
    ganhos.forEach((g, i) => { const id = s.jogadores[i]?.id; if (id) s.placar.set(id, (s.placar.get(id) ?? 0) + g); });
    s.resultado = { votos, ganhos, descobertos: vistos, palpite, ultima, total: palpite ? null : contar(r, votos).total,
      apanhados: palpite ? !palpite.certo : vistos.length === impostores(r).length && !ultima?.certo };
    pontuar(s);
  }
  // antes de revelar, o impostor descoberto (e ligado) tem uma última hipótese
  function fecharVotacao(s) {
    const votos = votosDe(s);
    mudar(s, temUltima(s.ronda, votos) && descobertos(s.ronda, votos).some((k) => s.jogadores[k]?.ws) ? 'ultima' : 'fim');
  }

  // desenho: um de cada vez, na mesma tela
  function vezDe(s, turno) {
    const n = s.ronda.n;
    while (turno < n && !s.jogadores[(s.ronda.comeca + turno) % n].ws) turno++;
    if (turno >= n) return mudar(s, 'conversa');
    mudar(s, 'desenho');
    s.turno = turno;
    s.vez = (s.ronda.comeca + turno) % n;
    s.fim = Date.now() + SEGUNDOS_DESENHO * 1000;
    s.relogio = setTimeout(() => { vezDe(s, turno + 1); difundir(s); }, SEGUNDOS_DESENHO * 1000);
  }
  const comecarRonda = (s) => (s.ronda.modo === 'desenho' ? vezDe(s, 0) : mudar(s, 'conversa'));

  // avança quando todos os que estão ligados já fizeram a sua parte
  function avancar(s) {
    if (!s.ronda) return;
    const ativos = s.jogadores.slice(0, s.ronda.n).filter((j) => j.ws);
    if (!ativos.length) return;
    if (s.fase === 'papel' && ativos.every((j) => j.pronto)) comecarRonda(s);
    else if (s.fase === 'desenho' && !s.jogadores[s.vez]?.ws) vezDe(s, s.turno + 1);
    else if (s.fase === 'voto' && ativos.every((j) => j.voto)) fecharVotacao(s);
    else if (s.fase === 'ultima' && !descobertos(s.ronda, votosDe(s)).some((k) => s.jogadores[k]?.ws)) mudar(s, 'fim');
  }

  // as categorias compradas pelo anfitrião valem para toda a sala
  function categoriasDe(s) {
    const dono = s.jogadores.find((j) => j.id === s.anfitriao);
    return ligadas([...CATEGORIAS, ...PREMIUM.filter((c) => dono?.cats?.includes(c.id))]);
  }

  function iniciar(s) {
    s.jogadores = s.jogadores.filter((j) => j.ws);
    // jogo ganho: a ronda seguinte começa um placar novo
    if (campeoes([...s.placar.values()], s.cfg.pontos).length) s.placar.clear();
    s.palpite = s.ultima = null;
    const todas = categoriasDe(s);
    s.cfg = configurar(s.cfg, s.jogadores.length, todas);
    s.ronda = distribuir(s.jogadores.length, s.cfg, Math.random, s.usadas, todas);
    s.usadas.add(s.ronda.chave);
    s.numero++;
    contas.gestao.contar('ronda_farsante');
    s.riscos = [];
    s.jogadores.forEach((j) => { j.entrega = null; j.voto = null; });
    mudar(s, 'papel');
  }

  function novoCodigo() {
    let c;
    do c = String(randomInt(1000, 10000)); while (salas.has(c));
    return c;
  }

  function sair(ws, definitivo) {
    const s = ws.sala;
    if (!s) return;
    ws.sala = null;
    const j = s.jogadores.find((x) => x.ws === ws);
    if (!j) return;
    j.ws = null;
    if (definitivo && s.fase === 'sala') s.jogadores.splice(s.jogadores.indexOf(j), 1);
    if (j.id === s.anfitriao && ligados(s).length) s.anfitriao = ligados(s)[0].id;
    if (!s.jogadores.length) { clearTimeout(s.relogio); salas.delete(s.codigo); return; }
    s.atividade = Date.now();
    avancar(s);
    difundir(s);
  }

  function entrar(ws, s, id, nome, conta) {
    let j = s.jogadores.find((x) => x.id === id);
    if (!j) {
      if (s.jogadores.length >= MAX_JOGADORES) return enviar(ws, { t: 'erro', msg: 'A sala está cheia.' });
      if (s.jogadores.some((x) => x.nome.toLowerCase() === nome.toLowerCase())) return enviar(ws, { t: 'erro', msg: 'Já há alguém com esse nome.' });
      j = { id, nome, ws: null, pronto: false, avatar: conta?.avatar ?? null, eq: conta?.dados?.eq ?? {}, cats: conta?.dados?.cats ?? [], conta: conta?.id ?? null };
      s.jogadores.push(j);
    } else if (j.ws && j.ws !== ws) { j.ws.sala = null; j.ws.close(); }
    j.ws = ws;
    ws.sala = s;
    s.atividade = Date.now();
    if (!ligados(s).some((x) => x.id === s.anfitriao)) s.anfitriao = id;
    difundir(s);
  }

  function mensagem(ws, m, conta) {
    const nome = nomeLimpo(m.nome);
    const id = typeof m.id === 'string' && m.id.length >= 8 && m.id.length <= 64 ? m.id : null;
    if (m.t === 'criar' || m.t === 'entrar') {
      if (!nome || !id) return enviar(ws, { t: 'erro', msg: 'Escreve o teu nome.' });
      if (exigeConta && !conta) return enviar(ws, { t: 'erro', msg: 'Entra na tua conta para jogar.' });
      sair(ws, true);
      if (cfgAtual.jogos.farsante === false) return enviar(ws, { t: 'erro', msg: 'O Farsante está em manutenção.' });
      if (m.t === 'criar') {
        contas.gestao.contar('sala');
        const s = { codigo: novoCodigo(), jogadores: [], anfitriao: id, fase: 'sala', cfg: configurar(m.cfg, MAX_JOGADORES, ligadas([...CATEGORIAS, ...PREMIUM.filter((c) => conta?.dados?.cats?.includes(c.id))])), ronda: null, numero: 0, usadas: new Set(), placar: new Map() };
        salas.set(s.codigo, s);
        return entrar(ws, s, id, nome, conta);
      }
      const s = salas.get(String(m.codigo));
      return s ? entrar(ws, s, id, nome, conta) : enviar(ws, { t: 'erro', msg: 'Não existe nenhuma sala com esse código.' });
    }
    const s = ws.sala;
    if (!s) return;
    const i = s.jogadores.findIndex((j) => j.ws === ws);
    const j = s.jogadores[i];
    if (!j) return;
    const manda = j.id === s.anfitriao;
    s.atividade = Date.now();
    const naRonda = s.ronda && i < s.ronda.n;

    if (m.t === 'sair') { sair(ws, true); return; }
    if (m.t === 'config' && manda && s.fase === 'sala') s.cfg = configurar(m.cfg, MAX_JOGADORES, categoriasDe(s));
    else if (m.t === 'comecar' && manda && (s.fase === 'sala' || s.fase === 'fim')) {
      if (ligados(s).length < MIN_JOGADORES) return enviar(ws, { t: 'erro', msg: `São precisos pelo menos ${MIN_JOGADORES} jogadores.` });
      iniciar(s);
    } else if (m.t === 'pronto' && s.fase === 'papel' && naRonda) {
      if (s.ronda.modo === 'perguntas') {
        const texto = String(m.entrega ?? '').trim().slice(0, 60);
        if (!texto) return;
        j.entrega = texto;
      }
      j.pronto = true;
    } else if (m.t === 'risco' && s.fase === 'desenho' && i === s.vez) {
      const pts = Array.isArray(m.pts) ? m.pts.slice(0, 100) : [];
      if (!pts.length || !pts.every((p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isInteger(v) && v >= 0 && v <= 480))) return;
      if (s.riscos.reduce((t, x) => t + x.p.length, 0) + pts.length > MAX_PONTOS) return;
      const ultimo = s.riscos.at(-1);
      const novo = !!m.novo || ultimo?.j !== i;
      if (novo) s.riscos.push({ j: i, c: CORES_TRACO[i % CORES_TRACO.length], p: [...pts] });
      else ultimo.p.push(...pts);
      s.jogadores.forEach((x) => x.ws !== ws && enviar(x.ws, { t: 'risco', j: i, novo, pts }));
      return;
    } else if (m.t === 'apagar' && s.fase === 'desenho' && i === s.vez) s.riscos = s.riscos.filter((x) => x.j !== i);
    else if (m.t === 'feito' && s.fase === 'desenho' && i === s.vez) vezDe(s, s.turno + 1);
    else if (m.t === 'adivinhar' && (s.fase === 'conversa' || s.fase === 'desenho') && naRonda && s.ronda.imp[i] && s.ronda.palavra) {
      const texto = String(m.texto ?? '').trim().slice(0, 40);
      if (!texto) return;
      s.palpite = { texto, quem: i, certo: acertou(s.ronda, texto) };
      mudar(s, 'fim');
    } else if ((m.t === 'adivinhar' || m.t === 'desistir') && s.fase === 'ultima' && naRonda && descobertos(s.ronda, votosDe(s)).includes(i)) {
      const texto = m.t === 'adivinhar' ? String(m.texto ?? '').trim().slice(0, 40) : '';
      if (m.t === 'adivinhar' && !texto) return;
      s.ultima = texto ? { texto, quem: i, certo: acertou(s.ronda, texto) } : null;
      mudar(s, 'fim');
    } else if (m.t === 'zerar' && manda && (s.fase === 'fim' || s.fase === 'sala')) {
      s.placar.clear();
    } else if (m.t === 'voto' && s.fase === 'voto' && naRonda) {
      const e = limparEscolhas(m.escolhas, s.ronda.n, s.ronda.impostores, i);
      if (!e) return;
      j.voto = e;
    } else if (m.t === 'avancar' && manda) {
      // o anfitrião desbloqueia a ronda se alguém ficar parado
      if (s.fase === 'papel') comecarRonda(s);
      else if (s.fase === 'desenho') vezDe(s, s.turno + 1);
      else if (s.fase === 'conversa') mudar(s, 'voto');
      else if (s.fase === 'voto') fecharVotacao(s);
      else if (s.fase === 'ultima') mudar(s, 'fim');
    } else if (m.t === 'sala' && manda && s.fase === 'fim') {
      mudar(s, 'sala');
      s.jogadores = s.jogadores.filter((x) => x.ws);
    } else return;
    avancar(s);
    difundir(s);
  }

  wss.on('connection', (ws) => {
    ws.vivo = true;
    ws.on('pong', () => (ws.vivo = true));
    ws.on('error', () => {});
    ws.on('message', async (bruto) => {
      let m;
      try { m = JSON.parse(bruto); } catch { return; }
      if (!m || typeof m !== 'object') return;
      let conta = null;
      if ((m.t === 'criar' || m.t === 'entrar') && m.sessao) conta = await contas.utilizador(m.sessao).catch(() => null);
      if (m.t === 'criar' || m.t === 'entrar' || m.t === 'comecar') await lerCfg();
      if (ws.readyState === 1) mensagem(ws, m, conta);
    });
    ws.on('close', () => sair(ws, false));
  });

  const vigia = setInterval(() => {
    for (const ws of wss.clients) { if (!ws.vivo) { ws.terminate(); continue; } ws.vivo = false; ws.ping(); }
    for (const [codigo, s] of salas) if (!ligados(s).length && Date.now() - s.atividade > SALA_PARADA_MS) { clearTimeout(s.relogio); salas.delete(codigo); }
  }, 20_000);
  http.on('close', () => { clearInterval(vigia); salas.forEach((s) => clearTimeout(s.relogio)); wss.close(); });
  return http;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const porta = Number(process.env.PORT) || 3000;
  criarServidor({ armazem: armazemDoAmbiente(), exigeConta: true }).listen(porta, () => console.log(`Jogatana em http://localhost:${porta}`));
}
