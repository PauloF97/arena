// Junta o conteúdo traduzido (conteudo/*.txt) com o original e grava public/i18n/jogos-{en,es}.js
// Falha se alguma lista não tiver o mesmo tamanho do original.
import { readFileSync, writeFileSync } from 'node:fs';
import { CATEGORIAS } from '../public/words.js';
import { BARALHOS } from '../public/testa-palavras.js';
import { CARTAS } from '../public/grupo-cartas.js';
import { PREMIUM } from '../premium.js';
import { TESTA_PREMIUM } from '../testa-premium.js';
import { TESTA_ADULTOS } from '../testa-adultos.js';
import { GRUPO_PREMIUM } from '../grupo-premium.js';
import { GRUPO_ADULTOS } from '../grupo-adultos.js';

const ler = (f) => readFileSync(new URL(`conteudo/${f}`, import.meta.url), 'utf8').trim().split('\n').filter(Boolean);
const blocos = (linhas) => { const r = []; for (const l of linhas) { if (l[0] === '@') r.push({ cab: l.slice(1), linhas: [] }); else r.at(-1).linhas.push(l); } return r; };
const igual = (a, b, onde) => { if (a !== b) throw new Error(`${onde}: ${a} em vez de ${b}`); };

// premium: junta também os packs pagos e +18 (só vão para o servidor)
export function traducoes(l, premium = false) {
  const CATS = premium ? [...CATEGORIAS, ...PREMIUM] : CATEGORIAS, DECKS = premium ? [...BARALHOS, ...TESTA_PREMIUM, ...TESTA_ADULTOS] : BARALHOS, GRUPOS = premium ? [...CARTAS, ...GRUPO_PREMIUM, ...GRUPO_ADULTOS] : CARTAS;
  const farsante = {};
  for (const b of (premium ? [1, 2, 3, 4, 5] : [1, 2, 3]).flatMap((n) => blocos(ler(`farsante-${l}-${n}.txt`)))) {
    const [id, nome] = b.cab.split(/ (.*)/), o = CATS.find((c) => c.id === id);
    const palavras = b.linhas[0].split(',').map((x) => x.split(':'));
    igual(palavras.length, o.palavras.length, `${l} ${id} palavras`);
    igual(b.linhas.length - 1, o.perguntas.length, `${l} ${id} perguntas`);
    palavras.forEach((p) => igual(p.length, 3, `${l} ${id} ${p[0]}`));
    farsante[id] = { nome, palavras, perguntas: b.linhas.slice(1).map((x) => x.split('|')) };
  }
  const testa = {};
  for (const b of [`testa-${l}.txt`, ...(premium ? [`testa-premium-${l}.txt`, `testa-adultos-${l}.txt`] : [])].flatMap((f) => blocos(ler(f)))) {
    const [id, nome, lema] = b.cab.split('|'), o = DECKS.find((c) => c.id === id);
    const palavras = b.linhas[0].split(',');
    igual(palavras.length, o.palavras.length, `${l} ${id}`);
    testa[id] = { nome, lema, palavras };
  }
  const grupo = {};
  for (const b of ['grupo.txt', ...(premium ? ['grupo-premium.txt', 'grupo-adultos.txt'] : [])].flatMap((f) => blocos(ler(f)))) {
    const [id, ...nomes] = b.cab.split('|'), o = GRUPOS.find((c) => c.id === id), i = l === 'en' ? 0 : 1;
    igual(b.linhas.length, o.palavras.length, `${l} ${id}`);
    grupo[id] = { nome: nomes[i * 2], lema: nomes[i * 2 + 1], palavras: b.linhas.map((x) => x.split('|')[i]) };
  }
  igual(Object.keys(farsante).length, CATS.length, 'categorias');
  igual(Object.keys(testa).length, DECKS.length, 'baralhos');
  igual(Object.keys(grupo).length, GRUPOS.length, 'cartas');
  return { farsante, testa, grupo };
}

// só grava quando é corrido à mão (os testes importam as funções)
if (process.argv[1]?.endsWith('juntar.mjs')) {
for (const l of ['en', 'es'])
  writeFileSync(new URL(`../public/i18n/jogos-${l}.js`, import.meta.url), `// gerado por i18n/juntar.mjs\nexport default ${JSON.stringify(traducoes(l))};\n`);
writeFileSync(new URL('../traducoes-servidor.js', import.meta.url), `// gerado por i18n/juntar.mjs (o servidor traduz as salas e os packs)\nexport default ${JSON.stringify({ en: traducoes('en', true), es: traducoes('es', true) })};\n`);
console.log('ok');
}
