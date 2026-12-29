// junta os textos (pt.json) às traduções (interface.txt: número|inglês|espanhol) e aos
// pares escritos por extenso (extra.txt: português|inglês|espanhol) → public/i18n/{en,es}.js
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
const aqui = new URL('.', import.meta.url).pathname;
const pt = JSON.parse(readFileSync(aqui + 'pt.json', 'utf8'));
const d = { en: {}, es: {} };
const linhas = (f) => (existsSync(aqui + f) ? readFileSync(aqui + f, 'utf8').split('\n').filter((l) => l && !l.startsWith('#')) : []);
for (const l of linhas('interface.txt')) { const [n, en, es] = l.split('|'); d.en[pt[n]] = en; d.es[pt[n]] = es; }
for (const l of linhas('extra.txt')) { const [p, en, es] = l.split('|'); d.en[p] = en; d.es[p] = es; }
mkdirSync(aqui + '../public/i18n', { recursive: true });
for (const [id, x] of Object.entries(d)) writeFileSync(aqui + `../public/i18n/${id}.js`, `// gerado por i18n/gerar.mjs\nexport default ${JSON.stringify(x)};\n`);
console.log(Object.keys(d.en).length, 'textos');
