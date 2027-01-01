// Guarda as salas, aplica as mensagens (sala.js) e avisa cada telemóvel no seu canal secreto.
// Cada gravação confirma a versão: se dois telemóveis mexerem ao mesmo tempo, um repete.
import { catsDe } from './economia.js';
import { randomBytes, randomInt } from 'node:crypto';
import { novaSala, entrar, mensagem, tempo, vista } from './sala.js';
import { temPalavrao } from './moderacao.js';
import { MAX_JOGADORES } from './public/game.js';
import { JOGOS_SALA, meusDaSala } from './sala-jogos.js';
import { traduzirBaralhos, emManutencaoJogo } from './gestao.js';
import { idade } from './idade.js';

const erro = (msg) => ({ erro: msg });
const nomeLimpo = (n) => String(n ?? '').replace(/\s+/g, ' ').trim().slice(0, 14);
const CHAVE = /^sala-[0-9a-f]{32}$/;
const novaChave = () => `sala-${randomBytes(16).toString('hex')}`;

export function criarSalas({ armazem, contas, difundir, exigeConta = false, demais }) {
  // o que cada jogador deve ver agora (o canal de cada um só ele o conhece)
  const paineis = (s, versao, menos) => s.jogadores
    .map((j, i) => ({ chave: j.chave, ligado: j.ligado, i }))
    .filter((x) => x.chave && x.ligado && x.chave !== menos)
    .map((x) => ({ para: x.chave, dados: { t: 'sala', n: versao, sala: vista(s, x.i) } }));

  async function efeitos(lista, mensagens) {
    for (const e of lista) {
      if (e.tipo === 'contar') contas.gestao.contar(e.chave);
      else if (e.tipo === 'ronda') {
        await contas.somar(e.conta, { vitoria: e.vitoria, impostor: e.impostor });
        await contas.anotar(e.conta, e.jogo ?? 'farsante');
        if (!e.premio) continue;
        try {
          const p = await contas.premiar(e.conta, e.vitoria, { jogo: e.jogo ?? 'farsante', impostor: e.impostor });
          if (p && e.para) mensagens.push({ para: e.para, dados: { t: 'premio', ...p } });
        } catch (x) { console.error('prémio:', x.message); }
      }
    }
  }

  // os baralhos da sala: os grátis, os do Pack Palavras de quem a criou e,
  // só se forem todos maiores, o +18 que o administrador tiver ligado
  const comBaralhos = (painel) => (s, jogo) => {
    const g = contas.gestao, dono = s.jogadores.find((x) => x.id === s.anfitriao);
    const adultos = s.jogadores.length && s.jogadores.every((x) => x.adulto);
    const origem = [...g.visiveis(painel, 'gratis'), ...g.visiveis(painel, 'pago').filter((b) => (dono?.pack ?? !!dono?.cats?.length) || dono?.soltos?.includes(b.id)), ...(adultos ? g.adultos(painel) : [])];
    return [...traduzirBaralhos(origem, painel, s.lingua), ...meusDaSala(s, jogo)].filter((b) => (b.jogo ?? 'testa') === jogo);
  };

  // lê a sala, aplica fn, grava; devolve { s, versao, r, efeitos, mudou }
  async function alterar(codigo, fn) {
    for (let k = 0; k < 8; k++) {
      const g = await armazem.salaLer(codigo);
      if (!g) return null;
      const s = g.estado, painel = await contas.gestao.ler(), ctx = { agora: Date.now(), painel, efeitos: [], baralhos: comBaralhos(painel) };
      const passou = tempo(s, ctx);
      const r = fn(s, ctx);
      if (r.erro && !passou) return { s, r, versao: g.versao, efeitos: [], mudou: false };
      // um «estou vivo» sem novidades também se grava, mas não se avisa ninguém
      const mudou = passou || !(r.igual || r.risco || r.erro);
      const vazia = !s.jogadores.length;
      if (vazia) { await armazem.salaApagar(codigo); return { s, r, versao: g.versao + 1, efeitos: ctx.efeitos, mudou }; }
      if (await armazem.salaGravar(codigo, s, g.versao)) return { s, r, versao: g.versao + 1, efeitos: ctx.efeitos, mudou };
      await new Promise((ok) => setTimeout(ok, 20 + Math.random() * 60 * (k + 1)));
    }
    throw new Error('sala muito concorrida');
  }

  // denunciar ou bloquear alguém que está na sala (ou que escreveu na conversa dela)
  async function moderar(m) {
    const g = await armazem.salaLer(String(m.codigo));
    if (!g) return { erro: 'A sala já fechou.', fora: true };
    const s = g.estado, eu = s.jogadores.find((j) => j.chave === m.chave);
    if (!eu) return { erro: 'Saíste desta sala.', fora: true };
    const alvo = s.jogadores[m.quem];
    if (!eu.conta) return erro('Entra na tua conta.');
    if (!alvo?.conta || alvo.conta === eu.conta) return erro('Esse jogador já não está na sala.');
    const conta = await contas.porId(eu.conta);
    if (m.t === 'denunciar') {
      const texto = (s.chat ?? []).filter((c) => c.conta === alvo.conta && c.texto).slice(-5).map((c) => c.texto).join(' | ');
      const r = await contas.moderacao.denunciar(conta, alvo.conta, { motivo: m.motivo, texto: `Nome na sala: ${alvo.nome}. ${texto}`, sala: s.codigo });
      return r.erro ? r : { ok: true };
    }
    const r = await contas.moderacao.bloquear(conta, alvo.conta);
    if (r.erro) return r;
    const x = await alterar(String(m.codigo), (sala) => {
      const j = sala.jogadores.find((y) => y.chave === m.chave);
      if (j) j.bloqueios = [...new Set([...(j.bloqueios ?? []), alvo.conta])];
      return {};
    });
    const i = x?.s.jogadores.findIndex((j) => j.chave === m.chave) ?? -1;
    return i < 0 ? { ok: true } : { ok: true, n: x.versao, sala: vista(x.s, i) };
  }

  return async function sala(m, ip) {
    if (m.t === 'criar' || m.t === 'entrar') {
      const nome = nomeLimpo(m.nome);
      const id = typeof m.id === 'string' && m.id.length >= 8 && m.id.length <= 64 ? m.id : null;
      if (!nome || !id) return erro('Escreve o teu nome.');
      if (temPalavrao(nome)) return erro('Escolhe outro nome.');
      const conta = m.sessao ? await contas.jogador(m.sessao) : null;
      if (exigeConta && !conta) return erro('Entra na tua conta para jogar.');
      const admin = !!conta && contas.eAdmin(conta);
      const painel = await contas.gestao.ler();
      const jogo = Object.hasOwn(JOGOS_SALA, m.jogo) ? m.jogo : 'farsante';
      if (m.t === 'criar' && (painel.jogos[jogo] === false || (!admin && emManutencaoJogo(painel, jogo)))) return erro(`${JOGOS_SALA[jogo].nome} está em manutenção.`);
      const chave = novaChave(), quem = { id, nome, conta, chave, admin, adulto: !m.loja && idade(conta?.dados?.nasc) >= 18 };
      if (m.t === 'criar') {
        if (await demais(`sala|${ip}`, 30, 60 * 60_000)) return erro('Muitas tentativas. Espera um pouco.');
        for (let k = 0; k < 20; k++) {
          const s = novaSala(String(randomInt(1000, 10000)), id, m.cfg, catsDe(conta?.dados), painel, jogo, m.lingua);
          entrar(s, quem, { agora: Date.now(), painel, baralhos: comBaralhos(painel) });
          if (!(await armazem.salaCriar(s.codigo, s))) continue;
          contas.gestao.contar('sala');
          return { chave, n: 0, sala: vista(s, 0) };
        }
        return erro('Não há códigos livres. Tenta daqui a pouco.');
      }
      // quem experimenta códigos à sorte é travado
      if (await demais(`entrar-sala|${ip}`, 60, 10 * 60_000)) return erro('Muitas tentativas. Espera um pouco.');
      const x = /^\d{4}$/.test(String(m.codigo)) ? await alterar(String(m.codigo), (s, ctx) => {
        const jogoDaSala = s.jogo ?? 'farsante';
        if (!admin && emManutencaoJogo(painel, jogoDaSala)) return erro(`${JOGOS_SALA[jogoDaSala].nome} está em manutenção.`);
        const msg = entrar(s, quem, ctx); return msg ? erro(msg) : {};
      }) : null;
      if (!x) return erro('Não existe nenhuma sala com esse código.');
      if (x.r.erro) return x.r;
      await difundir(paineis(x.s, x.versao, chave));
      return { chave, n: x.versao, sala: vista(x.s, x.s.jogadores.findIndex((j) => j.id === id)) };
    }

    if (!/^\d{4}$/.test(String(m.codigo)) || !CHAVE.test(String(m.chave))) return erro('Saíste desta sala.');
    if (await demais(`sala|${m.chave}`, m.t === 'risco' ? 600 : 240, 60_000)) return erro('Muitas mensagens. Espera um pouco.');
    if (m.t === 'denunciar' || m.t === 'bloquear') return moderar(m);
    const x = await alterar(String(m.codigo), (s, ctx) => mensagem(s, m.chave, m, ctx));
    if (!x) return { erro: 'A sala já fechou.', fora: true };
    const mensagens = [];
    await efeitos(x.efeitos, mensagens);
    for (const e of x.efeitos) if (e.tipo === 'risco') for (const j of x.s.jogadores) if (j.chave && j.chave !== e.de && j.ligado) mensagens.push({ para: j.chave, dados: { t: 'risco', j: e.j, novo: e.novo, pts: e.pts } });
    if (x.mudou) mensagens.push(...paineis(x.s, x.versao, m.chave));
    await difundir(mensagens);
    const i = x.s.jogadores.findIndex((j) => j.chave === m.chave);
    const resposta = {};
    if (i < 0 && m.t !== 'sair') resposta.fora = true;
    if (x.r.erro) resposta.erro = x.r.erro;
    // o meu prémio vem na resposta: chega mesmo que o canal falhe
    const premio = mensagens.find((y) => y.para === m.chave && y.dados.t === 'premio');
    if (premio) resposta.premio = premio.dados;
    if (i >= 0 && m.t !== 'risco') Object.assign(resposta, { n: x.versao, sala: vista(x.s, i) });
    return resposta;
  };
}
