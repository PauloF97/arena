// O coração do servidor, igual no Supabase e no computador: recebe o pedido já lido e devolve a resposta.
import { criarContas } from './contas.js';
import { criarSalas } from './salas.js';

const erro = (msg) => ({ erro: msg });

export function criarNucleo({ armazem, email, difundir, exigeConta = false, adiar }) {
  const contas = criarContas(armazem, email, { adiar });
  const sala = criarSalas({ armazem, contas, difundir, exigeConta, demais: contas.demais });
  const resposta = (estado, corpo) => ({ estado, corpo });

  async function tratar(op, { metodo, tipo, texto, ip, assinatura }) {
    try {
      if (op === 'stripe' && metodo === 'POST') return resposta(await contas.aviso(texto, assinatura), {});
      if (metodo !== 'POST' || (op !== 'sala' && !contas.existe(op))) return resposta(404, erro('Não existe.'));
      // exige JSON: um formulário de outro site não consegue fazer este pedido
      if (!String(tipo).startsWith('application/json')) return resposta(415, erro('Pedido inválido.'));
      // na sala vão os baralhos que o anfitrião criou
      if (texto.length > (op === 'admin' ? 450_000 : op === 'sala' ? 40_000 : 4096)) return resposta(413, erro('Pedido demasiado grande.'));
      let corpo;
      try { corpo = JSON.parse(texto); } catch { return resposta(400, erro('Pedido inválido.')); }
      if (!corpo || typeof corpo !== 'object') return resposta(400, erro('Pedido inválido.'));
      // as salas respondem sempre 200: o telemóvel lê o que vier
      if (op === 'sala') {
        if (['criar', 'entrar'].includes(corpo.t) && (await contas.emManutencao())) {
          const c = corpo.sessao ? await contas.utilizador(corpo.sessao) : null;
          if (!c || !contas.eAdmin(c)) return resposta(200, erro('A Jogatana está em manutenção. Volta daqui a pouco.'));
        }
        return resposta(200, await sala(corpo, ip));
      }
      const r = await contas.executar(op, corpo, ip);
      return resposta(r.erro ? 400 : 200, r);
    } catch (e) {
      console.error(op, e.message);
      await contas.erros.juntar({ msg: e.message, onde: `servidor: ${op}`, pilha: e.stack, aparelho: 'servidor' });
      return resposta(503, erro(op === 'sala' ? 'Sem ligação à sala. Tenta outra vez.' : 'As contas estão indisponíveis. Tenta daqui a pouco.'));
    }
  }
  return { tratar, contas };
}
