// lista os textos em português de cada ficheiro (frases de JS e pedaços de HTML dos modelos)
import { parse } from 'acorn'; import { full } from 'acorn-walk'; import { readFileSync } from 'node:fs';
const R = '/home/user/arena/farsante/';
export function textos(f) {
  const ast = parse(readFileSync(R + f, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' });
  const out = new Set();
  const junta = (bruto) => {
    // parte o HTML em texto visível e atributos que se leem
    for (const m of bruto.matchAll(/(?:placeholder|aria-label|alt|title)="([^"]*)"/g)) out.add(m[1].trim());
    for (let t of bruto.replace(/<style[\s\S]*?<\/style>/g, '').split(/<[^<>]*>|<[^<>]*$|^[^<>]*"[^<>]*>/)) { t = t.replace(/\s+/g, ' ').trim(); if (t) out.add(t); }
  };
  full(ast, (n) => {
    if (n.type === 'Literal' && typeof n.value === 'string') junta(n.value);
    if (n.type === 'TemplateLiteral') junta(n.quasis.map((q, i) => (q.value.cooked ?? '') + (i < n.expressions.length ? `{${i}}` : '')).join(''));
  });
  return [...out].filter((t) => {
    const s = t.replace(/\{\d+\}/g, ' ');
    if (!/[A-Za-zÀ-ú]{2}/.test(s)) return false;
    if (/^[a-z0-9_\-./#:?=&%|+,\[\]()*^$\\ ]*$/.test(s) && !/[à-ú]| (de|a|o|e|que|um) /.test(s)) return false; // ids, classes, caminhos
    if (/^(data-|M\d|rgb|#[0-9a-f]|https?:)/i.test(s) || /[=;]"|^\w+="|\{\s*\w+:/.test(t)) return false;
    return /[À-ú]|[A-ZÀ-Ú][a-zà-ú]| [a-zà-ú]{1,}/.test(s);
  });
}
if (process.argv[2]) for (const f of process.argv.slice(2)) console.log(textos(f).join('\n'));
