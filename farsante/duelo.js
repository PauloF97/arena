// Carrinha Cheia com amigos: a corrida numa sala com código e o desafio por ligação.
// A sala vive na mesma tabela das outras salas (o código começa por «C», por isso nunca se cruzam).
// Não dá moedas nem prémios: quem fizer batota não ganha nada com isso.
import { randomInt } from 'node:crypto';
import { codigoDe } from './mercado.js';
import { haBloqueio } from './moderacao.js';
import { podeJogar, carrinhaDe } from './carrinha.js';
import { emManutencaoJogo } from './gestao.js';

const LETRAS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODIGO = /^[A-HJ-NP-Z2-9]{4}$/;
export const MAX_CORRIDA = 6;
const NIVEL = 9, CONTAGEM_MS = 3500, AUSENTE_MS = 12_000, ULTIMOS_MS = 30_000, LIMITE_MS = 10 * 60_000;
const erro = (msg) => ({ erro: msg });
const NAO_HA = 'Não existe nenhuma sala com esse código.';

const presente = (j, agora) => agora - j.visto < AUSENTE_MS;
export function fase(s, agora) {
  if (!s.inicio) return 'sala';
  // quem entrou depois de a corrida acabar não conta: espera pela próxima
  const corredores = s.jogadores.filter((j) => j.corre);
  const chegadas = corredores.filter((j) => j.seg !== null);
  const primeiro = Math.min(...chegadas.map((j) => j.quando));
  const todos = corredores.every((j) => j.seg !== null || !presente(j, agora));
  return todos || (chegadas.length && agora - primeiro >= ULTIMOS_MS) || agora - s.inicio >= LIMITE_MS ? 'fim' : 'corrida';
}
// quem está bloqueado (num sentido ou no outro) não se vê
const vejo = (eu, j) => !haBloqueio(eu, { id: j.id, dados: { bloqueios: j.bloqueios } });
function vista(s, eu, agora) {
  return {
    codigo: s.codigo, fase: fase(s, agora), nivel: s.n, semente: s.semente, numero: s.numero,
    faltam: s.inicio ? s.inicio - agora : 0, dono: s.dono === eu.id,
    jogadores: s.jogadores.filter((j) => vejo(eu, j)).map((j) => ({
      codigo: codigoDe(j.id), nome: j.nome, avatar: j.avatar, eq: j.eq, eu: j.id === eu.id,
      pc: j.pc, seg: j.seg, corre: j.corre, fora: !presente(j, agora),
    })),
  };
}
const novoJogador = (c, agora) => ({ id: c.id, nome: c.nome, avatar: c.avatar ?? 0, eq: { boneco: c.dados?.eq?.boneco, moldura: c.dados?.eq?.moldura }, bloqueios: c.dados?.bloqueios ?? [], pc: 0, seg: null, quando: 0, corre: false, visto: agora });

export function criarDuelo({ armazem, gestao, utilizador, eAdmin, demais }) {
  // lê, muda e grava; se dois telemóveis mexerem ao mesmo tempo, um repete
  async function alterar(codigo, fn) {
    for (let k = 0; k < 8; k++) {
      const g = await armazem.salaLer('C' + codigo);
      if (!g || g.estado.tipo !== 'corrida') return erro(NAO_HA);
      const s = g.estado, r = fn(s);
      if (r?.erro) return r;
      if (r === false) return { s };
      if (!s.jogadores.length) { await armazem.salaApagar('C' + codigo); return { s }; }
      if (await armazem.salaGravar('C' + codigo, s, g.versao)) return { s };
      await new Promise((ok) => setTimeout(ok, 20 + Math.random() * 50 * (k + 1)));
    }
    return erro('Sem ligação à sala. Tenta outra vez.');
  }

  return {
    async duelo({ sessao, t, codigo, pc, fim }, ip) {
      const c = await utilizador(sessao);
      if (!c) return erro('Volta a entrar na tua conta.');
      if (!podeJogar(await gestao.ler(), c, eAdmin(c))) return erro('Ainda não está disponível.');
      if (await demais('duelo|' + c.id, 3000, 60 * 60_000)) return erro('Muitas tentativas. Espera um pouco.');
      const agora = Date.now();
      if (t === 'criar') {
        if (await demais('corr|' + c.id, 40, 60 * 60_000)) return erro('Muitas tentativas. Espera um pouco.');
        for (let k = 0; k < 20; k++) {
          const cod = Array.from({ length: 4 }, () => LETRAS[randomInt(LETRAS.length)]).join('');
          const s = { tipo: 'corrida', codigo: cod, dono: c.id, n: NIVEL, semente: randomInt(1000, 900_000), numero: 0, inicio: 0, jogadores: [novoJogador(c, agora)] };
          if (await armazem.salaCriar('C' + cod, s)) return { sala: vista(s, c, agora) };
        }
        return erro('Não há códigos livres. Tenta daqui a pouco.');
      }
      codigo = String(codigo ?? '').trim().toUpperCase();
      if (!CODIGO.test(codigo)) return erro(NAO_HA);
      // quem experimenta códigos à sorte é travado
      if (t === 'entrar' && await demais('entrar-corrida|' + ip, 60, 10 * 60_000)) return erro('Muitas tentativas. Espera um pouco.');
      const r = await alterar(codigo, (s) => {
        let eu = s.jogadores.find((j) => j.id === c.id);
        if (t === 'entrar') {
          if (eu) { eu.visto = agora; return; }
          if (s.jogadores.some((j) => !vejo(c, j))) return erro(NAO_HA);
          if (fase(s, agora) === 'corrida') return erro('A corrida já começou.');
          if (s.jogadores.length >= MAX_CORRIDA) return erro('A sala está cheia.');
          s.jogadores.push(novoJogador(c, agora));
          return;
        }
        if (!eu) return erro('Saíste desta sala.');
        if (t === 'sair') {
          s.jogadores = s.jogadores.filter((j) => j.id !== c.id);
          if (s.dono === c.id) s.dono = s.jogadores[0]?.id;
          return;
        }
        if (t === 'comecar') {
          if (s.dono !== c.id) return erro('Só quem criou a sala pode começar.');
          if (fase(s, agora) === 'corrida') return false;
          s.jogadores = s.jogadores.filter((j) => presente(j, agora) || j.id === c.id);
          if (s.jogadores.length < 2) return erro('Espera que entre um amigo.');
          s.semente = randomInt(1000, 900_000); s.inicio = agora + CONTAGEM_MS; s.numero++;
          for (const j of s.jogadores) Object.assign(j, { pc: 0, seg: null, quando: 0, corre: true });
          return;
        }
        // 'ver': diz por onde vou e devolve como estão os outros
        const p = Number.isInteger(pc) && pc >= 0 && pc <= 100 ? pc : 0;
        const acabei = fim === true && eu.seg === null && s.inicio && agora > s.inicio && fase(s, agora) === 'corrida';
        const novo = p > eu.pc || acabei;
        if (!novo && agora - eu.visto < 4000 && s.dono !== undefined) return false;
        eu.visto = agora; eu.pc = Math.max(eu.pc, p);
        if (acabei) Object.assign(eu, { pc: 100, seg: Math.max(1, Math.round((agora - s.inicio) / 1000)), quando: agora });
        // se o dono desapareceu, passa a outro
        const dono = s.jogadores.find((j) => j.id === s.dono);
        if (!dono || !presente(dono, agora)) s.dono = c.id;
      });
      if (r.erro) return r;
      return t === 'sair' ? { ok: true } : { sala: vista(r.s, c, Date.now()) };
    },
    // quem desafia: o nome e o boneco vêm da conta, nunca da ligação. Não precisa de conta para ver.
    async desafio({ sessao, de }, ip) {
      if (await demais('desafio|' + ip, 120, 10 * 60_000)) return erro('Muitas tentativas. Espera um pouco.');
      const cfg = await gestao.ler(), c = sessao ? await utilizador(sessao) : null;
      if (!(c ? podeJogar(cfg, c, eAdmin(c)) : carrinhaDe(cfg).modo === 'todos' && !emManutencaoJogo(cfg, 'carrinha'))) return { erro: 'Ainda não está disponível.', fechado: true };
      const cod = String(de ?? '').toUpperCase();
      let outro = /^[0-9A-F]{8}$/.test(cod) ? await armazem.porCodigo(cod) : null;
      if (outro && (outro.dados?.bloqueado || (c && haBloqueio(c, outro)))) outro = null;
      return {
        eu: c ? codigoDe(c.id) : null,
        de: outro && { codigo: codigoDe(outro.id), nome: outro.nome, avatar: outro.avatar ?? 0, eq: { boneco: outro.dados?.eq?.boneco, moldura: outro.dados?.eq?.moldura } },
      };
    },
  };
}
