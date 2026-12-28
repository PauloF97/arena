import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarNucleo } from '../nucleo.js';
import { emMemoria } from '../contas.js';

function montar() {
  const armazem = emMemoria(), nucleo = criarNucleo({ armazem, difundir: async () => {}, exigeConta: true });
  const pedir = async (op, corpo, ip = '1.1.1.1') => (await nucleo.tratar(op, { metodo: 'POST', tipo: 'application/json', texto: JSON.stringify(corpo), ip })).corpo;
  return { armazem, pedir };
}

test('os erros iguais juntam-se e não levam emails nem chaves', async () => {
  const { armazem, pedir } = montar();
  const erro = { msg: 'falhou em ana@exemplo.pt com sala-0123456789abcdef0123456789abcdef', onde: 'sala', pilha: 'x\n at https://jogatana.com/app.js?sala=1234:2:3', versao: 'abc', aparelho: 'Android · Chrome' };
  await pedir('erro', erro);
  await pedir('erro', erro);
  const [e, ...resto] = await armazem.errosLer();
  assert.equal(resto.length, 0);
  assert.equal(e.n, 2);
  assert.ok(!JSON.stringify(e).match(/exemplo\.pt|0123456789abcdef|jogatana\.com|sala=/));
});

test('um telemóvel em ciclo não enche a lista', async () => {
  const { armazem, pedir } = montar();
  for (let i = 0; i < 40; i++) await pedir('erro', { msg: `erro ${i}`, onde: 'hub' });
  assert.equal((await armazem.errosLer()).length, 20);
});

test('uma avaria no servidor fica registada', async () => {
  const { armazem, pedir } = montar();
  armazem.porEmail = async () => { throw new Error('base em baixo'); };
  await pedir('entrar', { email: 'x@exemplo.pt', pass: 'segredo-123' });
  const [e] = await armazem.errosLer();
  assert.equal(e.msg, 'base em baixo');
  assert.equal(e.onde, 'servidor: entrar');
});
