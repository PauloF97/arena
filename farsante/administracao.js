// Ações do painel de administração. Quem chama já confirmou que é o administrador.
import { SKINS } from './public/papoes/skins.js';
import { STOP_CATS } from './public/stop.js';
import { Buffer } from 'node:buffer';
import * as eco from './economia.js';
import { MODOS, fisicaDe, novoCodigo } from './produtos.js';
import { conteudoDoPack, CAIXAS, ITEM, ITENS, PACKS, CATS_PREMIUM, COLECOES } from './public/catalogo.js';
import { todasCategorias } from './gestao.js';
import { resumoDe } from './atividade.js';
import { MODOS as MODOS_CARRINHA, carrinhaDe, funilDe } from './carrinha.js';
import { acoesMensagens } from './mensagens.js';
import { CATEGORIAS } from './public/words.js';
import { SONS } from './public/sons.js';

const erro = (msg) => ({ erro: msg });
const IDS_JOGOS = ['farsante', 'testa', 'nunca', 'provavel', 'numero', 'stop', 'noite'];
// o que pode ter uma imagem escolhida no painel
const IDS_FOTOS = [...IDS_JOGOS, 'carrinha', 'passagem', 'largo-inicio', 'largo-inverno', 'inicio-inverno', 'inicio-primavera', 'inicio-verao', 'inicio-outono', ...['fogo', 'van', 'taca', 'amigos', 'prenda', 'estrela', 'roda', 'casa', 'pino', 'relogio', 'bandeira', 'elo', 'calendario', 'missoes', 'evento', 'loja', 'mapa', 'desafios', 'inverno', 'primavera', 'verao', 'outono', 'bau', 'bau-aberto', 'desfazer', 'ordenar', 'remix', 'levar', 'paragem', 'som', 'musica', 'vibracao', 'cadeado', 'ouro', 'prata', 'bronze', 'coroa', 'mundo', 'semana', 'floco', 'flor', 'concha', 'folha', 'saco', 'tesouro'].map((n) => `icone-${n}`), ...SKINS.map((s) => `papoes-${s.id}`), ...[...Object.keys(STOP_CATS), 'outra'].map((id) => `stop-${id}`), ...Object.keys(CAIXAS).map((id) => `caixa-${id}`),
  // os 8 bonecos de origem e os que saem em caixas e packs
  ...[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `boneco-${n}`),
  // itens das caixas e packs com imagem (os títulos são texto)
  ...ITENS.filter((i) => i.tipo !== 'titulo').map((i) => `${i.tipo}-${i.id}`),
  // o resto das imagens da aplicação (os baralhos confirmam-se à parte, porque se criam no painel)
  'logo', 'mao', 'cartao', 'notificacao', 'manutencao', 'mensagem', 'intro-1', 'intro-2', 'intro-3', 'modo-classico', 'modo-desenho', 'modo-perguntas',
  ...[...new Set([...CATEGORIAS, ...CATS_PREMIUM].map((c) => `cat-${c.id}`))],
  ...PACKS.map((p) => `pack-${p.id}`), ...COLECOES.map((c) => `colecao-${c.id}`)];
const MAX_FOTO = 300_000;
// os sons do jogo (os mesmos nomes de public/sons.js)
const IDS_SONS = Object.keys(SONS).map((id) => `som-${id}`);

// confirma pelos primeiros bytes que é mesmo um ficheiro de som
function lerSom(som) {
  const m = /^data:audio\/[\w.+-]+;base64,([A-Za-z0-9+/]+=*)$/.exec(typeof som === 'string' ? som : '');
  if (!m) return null;
  const bytes = Buffer.from(m[1], 'base64');
  const em = (i, t) => bytes.toString('latin1', i, i + t.length) === t;
  const formato = em(0, 'ID3') || (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) ? ['mp3', 'audio/mpeg']
    : em(0, 'OggS') ? ['ogg', 'audio/ogg'] : em(0, 'RIFF') && em(8, 'WAVE') ? ['wav', 'audio/wav'] : em(4, 'ftyp') ? ['m4a', 'audio/mp4'] : null;
  return formato && bytes.length <= MAX_FOTO ? { ext: formato[0], tipo: formato[1], bytes } : null;
}

// só aceita uma imagem a sério (confirma os primeiros bytes), já ajustada no telemóvel
function lerFoto(imagem) {
  const m = /^data:(image\/(webp|jpeg|png));base64,([A-Za-z0-9+/]+=*)$/.exec(typeof imagem === 'string' ? imagem : '');
  if (!m) return null;
  const [, tipo, ext, dados] = m, bytes = Buffer.from(dados, 'base64');
  const boa = ext === 'webp' ? bytes.toString('latin1', 0, 4) === 'RIFF' && bytes.toString('latin1', 8, 12) === 'WEBP'
    : ext === 'jpeg' ? bytes[0] === 0xff && bytes[1] === 0xd8 : bytes.toString('latin1', 1, 4) === 'PNG';
  return boa && bytes.length <= MAX_FOTO ? { tipo, ext, bytes } : null;
}
const dia = (antes = 0) => new Date(Date.now() - antes * 86_400_000).toISOString().slice(0, 10);
const inteiro = (x, min, max) => (Number.isInteger(x) && x >= min && x <= max ? x : null);

export function criarAdministracao({ armazem, gestao, mutar, esquecer, abertas, avisarTodos }) {
  async function ficha(id) {
    const c = await armazem.porId(id);
    if (!c) return erro('Essa conta já não existe.');
    const d = eco.estado(structuredClone(c.dados ?? {}));
    return { ficha: {
      id: c.id, email: c.email, nome: c.nome, criado: c.criado, porAtivar: !!d.ativar, atividade: (c.dados?.atividade ?? []).slice(-60).reverse(), porJogo: resumoDe(c).jogos, jogos: resumoDe(c).total, vitorias: c.vitorias, moedas: d.moedas, caixas: d.caixas, itens: d.inv.length, packsPalavras: d.cats.length > 0,
      compras: d.compras.map(({ pack, valor, quando, devolvida }) => ({ pack, valor, quando, ...(devolvida !== undefined && { devolvida }) })), nascimento: d.nasc ?? '', visto: d.visto ?? '', bloqueado: !!d.bloqueado, rankFora: !!d.rankFora,
    } };
  }

  // as denúncias guardadas nas contas, das mais recentes para as mais antigas
  async function denuncias() {
    const { contas } = await armazem.exportar();
    return contas.filter((c) => c.dados?.denuncias?.length)
      .map((c) => ({ id: c.id, nome: c.nome, email: c.email, bloqueado: !!c.dados.bloqueado, denuncias: [...c.dados.denuncias].sort((x, y) => y.quando - x.quando) }))
      .sort((x, y) => y.denuncias[0].quando - x.denuncias[0].quando).slice(0, 100);
  }

  async function sugestoes() {
    const { contas } = await armazem.exportar();
    return contas.flatMap((c) => (c.dados?.sugestoes ?? []).map((s) => ({ ...s, conta: c.id, nome: c.nome, email: c.email })))
      .sort((x, y) => y.quando - x.quando).slice(0, 200);
  }

  async function fisica() {
    const [cfg, codigos, { contas }] = await Promise.all([gestao.ler(), armazem.codigosListar(), armazem.exportar()]);
    const encomendas = contas.flatMap((c) => (c.dados?.encomendas ?? []).map((e) => ({ ...e, conta: c.id, cliente: c.nome, email: c.email }))).sort((a, b) => b.quando - a.quando).slice(0, 200);
    return { ...fisicaDe(cfg), codigos, encomendas, capas: cfg.capas };
  }
  const limpo = (x, n) => String(x ?? '').replace(/[<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

  const ACOES = {
    ...acoesMensagens({ armazem, gestao, avisarTodos }),
    async funilcarrinha() { return funilDe(await armazem.carrinhaFunil()); },
    async guardarcarrinha({ modo, emails }) {
      const lista = typeof emails === 'string' ? [...new Set(emails.toLowerCase().split(/[\s,;]+/).filter((x) => /^[^@<>"']+@[^@<>"']+\.[^@<>"']+$/.test(x)))].slice(0, 200) : null;
      await gestao.gravar((c) => { c.carrinha = { ...carrinhaDe(c), ...(MODOS_CARRINHA.includes(modo) && { modo }), ...(lista && { emails: lista }) }; });
      return ACOES.definicoes();
    },
    fisica,
    async guardarfisica({ modo, portes }) {
      if (portes !== undefined && inteiro(portes, 0, 5000) === null) return erro('Os portes têm de ser entre 0 e 50 €.');
      await gestao.gravar((c) => { c.fisica = { ...fisicaDe(c), ...(MODOS.includes(modo) && { modo }), ...(portes !== undefined && { portes }) }; });
      return fisica();
    },
    async guardarproduto({ id, nome, desc, preco, item, ativo }) {
      if (inteiro(preco, 50, 100_000) === null) return erro('O preço tem de ser pelo menos 0,50 €.');
      if (!limpo(nome, 40)) return erro('Dá um nome ao produto.');
      await gestao.gravar((c) => {
        const f = fisicaDe(c), velho = f.produtos.find((p) => p.id === id);
        const p = { id: velho?.id ?? `p${Date.now().toString(36)}`, nome: limpo(nome, 40), desc: limpo(desc, 200), preco, item: Object.hasOwn(ITEM, item) ? item : '', ativo: ativo !== false };
        c.fisica = { ...f, produtos: velho ? f.produtos.map((x) => (x.id === p.id ? p : x)) : [...f.produtos, p].slice(-40) };
      });
      return fisica();
    },
    async apagarproduto({ id }) {
      let foto;
      await gestao.gravar((c) => {
        const f = fisicaDe(c), { [`produto-${id}`]: antiga, ...capas } = c.capas;
        foto = antiga; c.capas = capas;
        c.fisica = { ...f, produtos: f.produtos.filter((p) => p.id !== id) };
      });
      if (foto) await armazem.capaApagar(foto).catch((e) => console.error('foto antiga:', e.message));
      return fisica();
    },
    async gerarcodigos({ item, quantos }) {
      if (!Object.hasOwn(ITEM, item) || ITEM[item].premio) return erro('Escolhe o item que o código desbloqueia.');
      if (inteiro(quantos, 1, 50) === null) return erro('Entre 1 e 50 códigos de cada vez.');
      const lista = Array.from({ length: quantos }, () => ({ codigo: novoCodigo(), item }));
      await armazem.codigosCriar(lista);
      return { ...(await fisica()), novos: lista.map((x) => x.codigo) };
    },
    async apagarcodigo({ codigo }) { await armazem.codigoApagar(String(codigo)); return fisica(); },
    async encomendaenviada({ id, ref }) {
      await mutar(String(id), (d) => { const e = d.encomendas?.find((x) => x.sessao === ref); if (e && e.estado !== 'devolvida') e.estado = e.estado === 'enviada' ? 'por enviar' : 'enviada'; return !!e; });
      return fisica();
    },
    async sugestoes() { return { lista: await sugestoes() }; },
    async arquivarsugestao({ id, sugestao }) {
      await mutar(String(id), (d) => { d.sugestoes = (d.sugestoes ?? []).filter((s) => s.id !== sugestao); return true; });
      return { lista: await sugestoes() };
    },
    async erros() { return { lista: await armazem.errosLer() }; },
    async limparerros() { await armazem.errosLimpar(); return { lista: [] }; },
    async denuncias() { return { lista: await denuncias() }; },
    // vista e resolvida: sai da lista (o bloqueio, se o houve, mantém-se)
    async arquivar({ id }) {
      await mutar(String(id), (d) => { d.denuncias = []; return true; });
      return { lista: await denuncias() };
    },
    // obriga a mudar um nome que não devia existir
    async mudarnome({ id }) {
      const c = await armazem.porId(String(id));
      if (!c) return erro('Essa conta já não existe.');
      c.nome = `Jogador${String(c.id).replace(/\D/g, '').slice(0, 4)}`;
      await armazem.gravar(c.id, c);
      return ficha(c.id);
    },
    async resumo() {
      const [totais, linhas, online] = await Promise.all([armazem.totais(), armazem.estatLer(dia(29)), armazem.online()]);
      const somar = (desde) => linhas.filter((l) => l.dia >= desde).reduce((o, l) => ({ ...o, [l.chave]: (o[l.chave] ?? 0) + Number(l.n) }), {});
      const dias = [...Array(14)].map((_, i) => { const x = dia(13 - i); return { dia: x, visitantes: linhas.filter((l) => l.dia === x && l.chave === 'visitante').reduce((t, l) => t + Number(l.n), 0), rondas: linhas.filter((l) => l.dia === x && l.chave.startsWith('ronda_')).reduce((t, l) => t + Number(l.n), 0) }; });
      return { totais, hoje: somar(dia()), semana: somar(dia(6)), mes: somar(dia(29)), dias, online, salas: await abertas() };
    },
    async jogadores({ q, salto }) {
      const r = await armazem.listar(String(q ?? '').trim().slice(0, 60), inteiro(salto, 0, 1_000_000) ?? 0);
      const contas = await Promise.all(r.contas.map(async (x) => {
        const c = await armazem.porId(x.id), a = resumoDe(c ?? x);
        return { ...x, jogos: a.total, ultima: a.ultima, quais: Object.keys(a.jogos) };
      }));
      return { ...r, contas };
    },
    jogador: ({ id }) => ficha(String(id)),
    // cópia de segurança para guardar fora do Supabase: sem palavras-passe, sessões nem códigos
    async copia() {
      const tudo = await armazem.exportar();
      const contas = tudo.contas.map(({ pass, sessoes, dados, ...c }) => { const { recup, ativar, adm, admEm, ...resto } = dados ?? {}; return { ...c, dados: resto }; });
      return { copia: { quando: new Date().toISOString(), contas, config: tudo.config, mercado: tudo.mercado } };
    },
    async dar({ id, moedas, caixa, pack }) {
      const m = await mutar(String(id), (d) => {
        if (moedas !== undefined) {
          const n = inteiro(moedas, -100_000, 100_000);
          if (!n) return null;
          d.moedas = Math.max(0, d.moedas + n);
        } else if (caixa !== undefined) {
          if (!Object.hasOwn(d.caixas, caixa)) return null;
          d.caixas[caixa]++;
        } else if (!conteudoDoPack(pack) || !eco.entregarPack(d, { sessao: `admin-${Date.now()}`, pack, valor: 0 })) return null;
        return true;
      });
      return m?.r ? ficha(String(id)) : erro('Não foi possível dar isso.');
    },
    async tirarClassificacao({ id, fora }) {
      const m = await mutar(String(id), (d) => { d.rankFora = fora === true; return true; });
      return m ? ficha(String(id)) : erro('Essa conta já não existe.');
    },
    async bloquear({ id, bloqueado }, eu) {
      if (id === eu.id) return erro('Não podes bloquear a tua própria conta.');
      const m = await mutar(String(id), (d) => { d.bloqueado = bloqueado === true; return true; });
      return m ? ficha(String(id)) : erro('Essa conta já não existe.');
    },
    async apagarJogador({ id }, eu) {
      if (id === eu.id) return erro('A tua conta apaga-se no perfil, não aqui.');
      await esquecer({ id: String(id) });
      await armazem.apagar(String(id));
      return { ok: true };
    },

    async definicoes() {
      const c = await gestao.ler();
      return {
        carrinha: carrinhaDe(c), manut: c.manut ?? {}, loja: c.loja, disposicao: c.disposicao, capas: c.capas, titulos: c.titulos, registos: c.registos, adultos: c.adultos, semFiltros: c.semFiltros, aviso: c.aviso, jogos: c.jogos, packs: gestao.packs(c),
        baralhos: gestao.baralhos(c).map((b) => ({ id: b.id, jogo: b.jogo ?? 'testa', nome: b.nome, emoji: b.emoji, acesso: b.acesso, palavras: b.palavras.length, escondido: c.escondidos.includes(b.id), criado: c.baralhos.some((x) => x.id === b.id) })),
        categorias: todasCategorias().map((x) => ({ id: x.id, nome: x.nome, ativa: !c.categorias.includes(x.id) })),
      };
    },
    async guardar({ titulo, nomeTitulo, disposicao, adultos, semFiltros, loja, registos, aviso, jogo, ativo, estado, ate, pack, preco, nome, categoria, baralho: id, escondido }) {
      const prazo = ate === undefined || ate === null ? null : Number(ate);
      if (prazo !== null && !(prazo > Date.now() && prazo < Date.now() + 366 * 86_400_000)) return erro('O prazo tem de ser no futuro (até um ano).');
      if (preco !== undefined && inteiro(preco, 50, 100_000) === null) return erro('O preço tem de ser pelo menos 0,50 €.');
      await gestao.gravar((c) => {
        if (['grelha', 'lista'].includes(disposicao)) c.disposicao = disposicao;
        // nome de um título; vazio volta ao de origem
        if (ITENS.some((i) => i.tipo === 'titulo' && i.id === titulo)) {
          const novo = String(nomeTitulo ?? '').replace(/[<>&"']/g, '').replace(/\s+/g, ' ').trim().slice(0, 24);
          const { [titulo]: _, ...resto } = c.titulos;
          c.titulos = novo ? { ...resto, [titulo]: novo } : resto;
        }
        if (typeof adultos === 'boolean') c.adultos = adultos;
        if (typeof semFiltros === 'boolean') c.semFiltros = semFiltros;
        if (typeof loja === 'boolean') c.loja = loja;
        if (typeof registos === 'boolean') c.registos = registos;
        if (typeof aviso === 'string') c.aviso = aviso.trim().slice(0, 140);
        if (IDS_JOGOS.includes(jogo) && typeof ativo === 'boolean') c.jogos = { ...c.jogos, [jogo]: ativo };
        // ligado, em manutenção (com ou sem prazo) ou desligado; a Carrinha só tem os dois primeiros (quem a vê escolhe-se à parte)
        if ((IDS_JOGOS.includes(jogo) || jogo === 'carrinha') && ['ligado', 'manut', 'desligado'].includes(estado)) {
          const { [jogo]: _, ...resto } = c.manut ?? {};
          c.manut = estado === 'manut' ? { ...resto, [jogo]: { ate: prazo } } : resto;
          if (jogo !== 'carrinha') c.jogos = { ...c.jogos, [jogo]: estado !== 'desligado' };
        }
        if (gestao.packs(c).some((p) => p.id === pack)) {
          const p = { ...c.packs[pack] };
          if (preco !== undefined) p.preco = preco;
          if (typeof nome === 'string' && nome.trim()) p.nome = nome.trim().slice(0, 30);
          if (typeof ativo === 'boolean') p.ativo = ativo;
          c.packs = { ...c.packs, [pack]: p };
        }
        if (todasCategorias().some((x) => x.id === categoria)) {
          c.categorias = c.categorias.filter((x) => x !== categoria);
          // fica sempre pelo menos uma categoria grátis ligada
          if (ativo === false) c.categorias.push(categoria);
          if (CATEGORIAS.every((x) => c.categorias.includes(x.id))) c.categorias = c.categorias.filter((x) => x !== categoria);
        }
        if (typeof id === 'string') c.escondidos = [...c.escondidos.filter((x) => x !== id), ...(escondido === true ? [id] : [])];
      });
      return ACOES.definicoes();
    },
    // capa de um jogo, imagem de uma caixa ou boneco; sem imagem volta à de origem
    async capa({ jogo, imagem }) {
      const deBaralho = async () => gestao.baralhos(await gestao.ler()).some((b) => `baralho-${b.id}` === jogo);
      // «farsante@en» é a mesma imagem, mas só para quem usa a aplicação em inglês
      const [, base = '', lingua] = String(jogo).match(/^(.*?)(?:@(en|es))?$/) ?? [];
      const som = IDS_SONS.includes(jogo);
      const deProduto = async () => fisicaDe(await gestao.ler()).produtos.some((p) => `produto-${p.id}` === jogo);
      if (!som && !IDS_FOTOS.includes(lingua ? base : jogo) && !(await deBaralho()) && !(await deProduto())) return erro('Isso não existe.');
      const foto = imagem ? (som ? lerSom : lerFoto)(imagem) : null;
      if (imagem && !foto) return erro(som ? 'Esse som não serve. Usa MP3, M4A, OGG ou WAV até 300 KB.' : 'Essa foto não serve. Tenta outra.');
      const nova = foto ? await armazem.capaGravar(`${jogo}-${Date.now()}.${foto.ext}`, foto.bytes, foto.tipo) : null;
      let antiga;
      await gestao.gravar((c) => {
        antiga = c.capas[jogo];
        const { [jogo]: _, ...resto } = c.capas;
        c.capas = nova ? { ...resto, [jogo]: nova } : resto;
      });
      if (antiga) await armazem.capaApagar(antiga).catch((e) => console.error('capa antiga:', e.message));
      return ACOES.definicoes();
    },
    async baralho({ id }) {
      const b = gestao.baralhos(await gestao.ler()).find((x) => x.id === id);
      return b ? { baralho: b } : erro('Esse baralho não existe.');
    },
    async guardarBaralho(dados) {
      const b = gestao.baralho(dados.dados ?? {});
      if (typeof b === 'string') return erro(b);
      await gestao.gravar((c) => { c.baralhos = [...c.baralhos.filter((x) => x.id !== b.id), b]; });
      return ACOES.definicoes();
    },
    // só apaga o que foi criado no painel; um baralho de origem editado volta a como era
    async apagarBaralho({ id }) {
      await gestao.gravar((c) => { c.baralhos = c.baralhos.filter((x) => x.id !== id); c.escondidos = c.escondidos.filter((x) => x !== id); });
      return ACOES.definicoes();
    },
  };
  return ACOES;
}
