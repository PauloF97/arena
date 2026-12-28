// Guarda os erros que a aplicação dá nos telemóveis (e no servidor), sem saber de quem são.
import { createHash } from 'node:crypto';

// tira o que possa identificar alguém: emails, endereços com parâmetros e chaves
const limpar = (t, max) => String(t ?? '')
  .replace(/[^\s@'"<>()]+@[^\s@'"<>()]+\.\w+/g, '[email]')
  .replace(/https?:\/\/[^/\s)]+/g, '')
  .replace(/\?[^\s:)]*/g, '')
  .replace(/sala-[0-9a-f]{32}|\b[0-9a-f]{24,}\b|[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}/gi, '[chave]')
  .slice(0, max);

export function criarErros({ armazem, demais }) {
  async function juntar({ msg, onde, pilha, versao, aparelho }) {
    const d = { msg: limpar(msg, 300), onde: limpar(onde, 40), pilha: limpar(pilha, 700), versao: limpar(versao, 20), aparelho: limpar(aparelho, 40) };
    if (!d.msg) return;
    const id = createHash('sha256').update(`${d.msg}|${d.onde}|${d.pilha.split('\n')[1] ?? ''}`).digest('hex').slice(0, 24);
    // registar um erro nunca pode causar outro
    try { await armazem.erroJuntar(id, d); } catch (e) { console.error('erros:', e.message); }
  }
  const OPS = {
    async erro(corpo, ip) {
      // um telemóvel avariado (ou alguém a brincar) não enche a lista
      if (await demais(`erro|${ip}`, 20, 60 * 60_000) || await demais('erro', 600, 60 * 60_000)) return { ok: true };
      await juntar(corpo);
      return { ok: true };
    },
  };
  return { OPS, juntar };
}
