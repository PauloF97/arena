// O que as lojas de aplicações exigem quando as pessoas escrevem umas para as outras:
// um filtro de linguagem, denunciar, bloquear e o dono da aplicação ver as denúncias.
// Na conta: d.bloqueios = [ids que esta pessoa bloqueou], d.denuncias = [o que disseram dela].

export const MOTIVOS = ['insultos', 'sexual', 'nome', 'outro'];
export const MAX_BLOQUEIOS = 200, MAX_DENUNCIAS = 30;

// palavras que não passam (sem acentos, em minúsculas); o resto da linguagem fica como está
const PROIBIDAS = new Set(`caralho caralhos caralhinho crl crlh foda fodas fodase fodasse foder fode fodido fodida fodidos fds puta putas putinha putedo cona conas conaca paneleiro paneleiros
paneleirice maricas cabrao cabroes cabrona punheta punheteiro broche broches brochista picha pichas piroca pirocas colhao colhoes pila pilas filhodaputa fdp
porra porras nazi nazis viado viados buceta boceta xoxota arrombado arrombada vadia vadias
fuck fucking fucker motherfucker shit bitch bitches cunt nigger niggers nigga faggot fag retard whore slut dick pussy asshole`.split(/\s+/));
const LETRAS = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's' };

const base = (p) => p.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[013457@$]/g, (c) => LETRAS[c]);
// «puuuta» conta como «puta»; «carro» continua a ser «carro»
const proibida = (p) => { const b = base(p); return PROIBIDAS.has(b) || PROIBIDAS.has(b.replace(/(.)\1{2,}/g, '$1')) || PROIBIDAS.has(b.replace(/(.)\1+/g, '$1')) && /(.)\1\1/.test(b); };
const PALAVRA = /[\p{L}\p{N}@$]+/gu;

export const censurar = (texto) => String(texto ?? '').replace(PALAVRA, (p) => (proibida(p) ? '•'.repeat(Math.min(p.length, 8)) : p));
export const temPalavrao = (texto) => (String(texto ?? '').match(PALAVRA) ?? []).some(proibida);

const erro = (msg) => ({ erro: msg });

export function criarModeracao({ armazem, utilizador, mutar, demais, codigoDe, notificar = () => {}, donos = () => [] }) {
  const porCodigo = async (codigo) => { const c = String(codigo ?? '').trim().toUpperCase(); return /^[0-9A-F]{8}$/.test(c) ? armazem.porCodigo(c) : null; };

  // usado pelos pedidos (por código) e pelas salas (por id de conta)
  async function denunciar(de, alvoId, { motivo, texto = '', sala = '' } = {}) {
    if (!de || !alvoId || de.id === alvoId) return erro('Não foi possível denunciar.');
    if (await demais(`denuncia|${de.id}`, 10, 60 * 60_000)) return erro('Já fizeste muitas denúncias. Espera um pouco.');
    const d = { de: de.id, nome: de.nome, motivo: MOTIVOS.includes(motivo) ? motivo : 'outro', texto: String(texto).slice(0, 400), sala: String(sala).slice(0, 4), quando: Date.now() };
    // uma denúncia por pessoa de cada vez: a nova substitui a anterior
    const m = await mutar(alvoId, (x) => { x.denuncias = [...(x.denuncias ?? []).filter((y) => y.de !== de.id), d].slice(-MAX_DENUNCIAS); return true; });
    if (!m) return erro('Essa conta já não existe.');
    if (!(await demais('aviso-denuncia', 1, 10 * 60_000))) {
      for (const email of donos()) {
        const dono = await armazem.porEmail(email);
        if (dono) notificar(dono.id, 'denuncias', { titulo: 'Nova denúncia', corpo: 'Há uma denúncia para veres no painel.', abrir: 'inicio' });
      }
    }
    return { ok: true };
  }

  // bloquear desfaz a amizade dos dois lados e apaga convites e pedidos
  async function bloquear(eu, alvoId) {
    if (!eu || !alvoId || eu.id === alvoId) return erro('Não foi possível bloquear.');
    const codigo = codigoDe(alvoId), meu = codigoDe(eu.id);
    await mutar(eu.id, (d) => {
      d.bloqueios = [...new Set([...(d.bloqueios ?? []), alvoId])].slice(-MAX_BLOQUEIOS);
      d.amigos = (d.amigos ?? []).filter((x) => x !== alvoId); d.pedidos = (d.pedidos ?? []).filter((x) => x !== alvoId); d.convites = (d.convites ?? []).filter((x) => x.de !== codigo);
      return true;
    });
    await mutar(alvoId, (d) => {
      d.amigos = (d.amigos ?? []).filter((x) => x !== eu.id); d.pedidos = (d.pedidos ?? []).filter((x) => x !== eu.id); d.convites = (d.convites ?? []).filter((x) => x.de !== meu);
      return true;
    });
    return { ok: true };
  }

  const comConta = (fn) => async (args) => {
    const c = await utilizador(args.sessao);
    return c ? fn(c, args) : erro('Volta a entrar na tua conta.');
  };
  async function bloqueados(id) {
    const c = await armazem.porId(id);
    const contas = await Promise.all((c?.dados?.bloqueios ?? []).map((x) => armazem.porId(x)));
    return { bloqueados: contas.filter(Boolean).map((x) => ({ codigo: codigoDe(x.id), nome: x.nome })) };
  }

  const OPS = {
    denunciar: comConta(async (c, { codigo, motivo }) => denunciar(c, (await porCodigo(codigo))?.id, { motivo })),
    bloquear: comConta(async (c, { codigo }) => bloquear(c, (await porCodigo(codigo))?.id)),
    bloqueados: comConta(async (c) => bloqueados(c.id)),
    desbloquear: comConta(async (c, { codigo }) => {
      const alvo = await porCodigo(codigo);
      if (alvo) await mutar(c.id, (d) => { d.bloqueios = (d.bloqueios ?? []).filter((x) => x !== alvo.id); return true; });
      return bloqueados(c.id);
    }),
  };

  return { OPS, denunciar, bloquear };
}

// algum dos dois bloqueou o outro? (contas já lidas)
export const haBloqueio = (a, b) => !!(a?.dados?.bloqueios?.includes(b?.id) || b?.dados?.bloqueios?.includes(a?.id));
