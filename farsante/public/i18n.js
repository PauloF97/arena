// Línguas da Jogatana. O código está escrito em português; para inglês e espanhol troca-se o
// texto à saída (no ecrã, nas caixas de confirmação, nas imagens), a partir de um dicionário.
// Em português não se mexe em nada.
export const LINGUAS = { pt: 'Português', en: 'English', es: 'Español' };

// o idioma do telemóvel manda: português, espanhol, e todos os outros em inglês
export function escolher(preferidos, guardada) {
  if (LINGUAS[guardada]) return guardada;
  const base = String(preferidos?.[0] ?? 'pt').slice(0, 2).toLowerCase();
  return base === 'pt' ? 'pt' : base === 'es' || base === 'ca' || base === 'gl' ? 'es' : 'en';
}

const fugir = (s) => s.replace(/[.*+?^$()|[\]\\{}]/g, '\\$&');
export function criarTradutor(dicionario) {
  const exatos = new Map(), modelos = [];
  for (const [pt, tr] of Object.entries(dicionario)) {
    if (!/\{\d+\}/.test(pt)) { exatos.set(pt, tr); continue; }
    const partes = pt.split(/\{(\d+)\}/);
    const fixo = partes.filter((_, i) => i % 2 === 0).join('');
    if (!/[A-Za-zÀ-ú]/.test(fixo)) continue; // só com marcadores apanhava tudo
    const nomes = partes.filter((_, i) => i % 2);
    modelos.push({ re: new RegExp('^' + partes.map((p, i) => (i % 2 ? '(.*?)' : fugir(p))).join('') + '$', 's'), nomes, tr, peso: fixo.length, // quantas das últimas lacunas têm de ser números
      contagem: /\{\d+\} de \{\d+\}$/.test(pt) && fixo.trim() === 'de' ? 2 : /^\{\d+\} (cópias|desafios|palavras? certas?)$/.test(pt) ? 1 : 0 });
  }
  modelos.sort((a, b) => b.peso - a.peso);
  const feitos = new Map();
  function t(texto, fundo = 0) {
    const limpo = texto.replace(/\s+/g, ' ').trim();
    if (!limpo) return texto;
    let r = feitos.get(limpo);
    if (r === undefined) {
      r = exatos.get(limpo) ?? null;
      if (r === null && fundo < 2) {
        for (const m of modelos) {
          const c = m.re.exec(limpo);
          // «{3} de {4}» e «{0} cópias» são só para números: senão partiam nomes e listas
          if (!c || (m.contagem && c.slice(-m.contagem).some((v) => !/^\d+$/.test(v)))) continue;
          r = m.tr.replace(/\{(\d+)\}/g, (_, n) => { const v = c[m.nomes.indexOf(n) + 1] ?? ''; return v ? t(v, fundo + 1) : v; });
          break;
        }
      }
      // «🎭 Farsante»: o símbolo fica, o resto traduz-se
      if (r === null) { const s = limpo.match(/^([^\p{L}\p{N}{]+ )(.+)$/u); if (s && exatos.has(s[2])) r = s[1] + exatos.get(s[2]); }
      // listas como «Corações, Comum»
      const junta = [', ', ' · '].find((j) => limpo.includes(j));
      if (r === null && fundo < 2 && junta) { const p = limpo.split(junta), q = p.map((x) => t(x, 1)); if (q.some((x, i) => x !== p[i])) r = q.join(junta); }
      if (feitos.size > 4000) feitos.clear();
      feitos.set(limpo, r);
    }
    return r === null ? texto : texto.match(/^\s*/)[0] + r + texto.match(/\s*$/)[0];
  }
  return t;
}

// ── no navegador ────────────────────────────────────────────
export let lingua = 'pt';
export let t = (x) => x;
export const LOCAIS = { pt: 'pt-PT', en: 'en-GB', es: 'es-ES' };
// «A, B e C», na língua de quem vê
export const enumerar = (nomes) => new Intl.ListFormat(LOCAIS[lingua], { type: 'conjunction' }).format(nomes.map(String));
const ATRIBUTOS = ['placeholder', 'aria-label', 'title', 'alt'];
// o painel de administração fica sempre em português (com as suas janelas e avisos)
const noPainel = (el) => el.closest('#app,#dialogo,#aviso') && document.querySelector('#app.painel-admin');
const fora = (el) => !el || el.closest('script,style,textarea,[translate="no"]') || noPainel(el);
function no(n) {
  if (n.nodeType === 3) { if (!fora(n.parentElement)) { const v = t(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; } return; }
  if (n.nodeType !== 1 || n.closest('[translate="no"]') || noPainel(n)) return;
  for (const a of ATRIBUTOS) { const v = n.getAttribute(a); if (v) { const w = t(v); if (w !== v) n.setAttribute(a, w); } }
  if (!/^(SCRIPT|STYLE|TEXTAREA)$/.test(n.tagName)) for (const f of n.childNodes) no(f);
}

export function mudarLingua(nova) {
  localStorage.setItem('jogatana.lingua', nova);
  location.reload();
}

// os jogos grátis jogam-se no próprio telemóvel: troca-se o conteúdo na lista que já existe
async function trocarConteudo(l) {
  const [{ default: c }, { traduzido }, { CATEGORIAS }, { BARALHOS }, { CARTAS }] = await Promise.all(
    [`./i18n/jogos-${l}.js`, './traduzir.js', './words.js', './testa-palavras.js', './grupo-cartas.js'].map((f) => import(f)));
  for (const [lista, dic] of [[CATEGORIAS, c.farsante], [BARALHOS, c.testa], [CARTAS, c.grupo]])
    for (const x of lista) Object.assign(x, traduzido(x, dic));
}

export async function iniciar() {
  lingua = escolher(navigator.languages ?? [navigator.language], localStorage.getItem('jogatana.lingua'));
  if (lingua === 'pt') return lingua;
  const { default: dicionario } = await import(`./i18n/${lingua}.js`);
  t = criarTradutor(dicionario);
  await trocarConteudo(lingua);
  document.documentElement.lang = lingua;
  // o nome e a descrição que o telemóvel mostra ao instalar
  document.querySelector('link[rel=manifest]')?.setAttribute('href', `manifest-${lingua}.webmanifest`);
  document.title = t(document.title);
  no(document.body);
  new MutationObserver((l) => {
    for (const m of l) {
      if (m.type === 'childList') m.addedNodes.forEach(no);
      else if (m.type === 'characterData') no(m.target);
      else no(m.target);
    }
  }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATRIBUTOS });
  for (const nome of ['confirm', 'alert', 'prompt']) { const original = window[nome].bind(window); window[nome] = (m, ...r) => original(t(String(m)), ...r); }
  const c = window.CanvasRenderingContext2D?.prototype;
  if (c) for (const nome of ['fillText', 'strokeText', 'measureText']) { const original = c[nome]; c[nome] = function (s, ...r) { return original.call(this, t(String(s)), ...r); }; }
  return lingua;
}
