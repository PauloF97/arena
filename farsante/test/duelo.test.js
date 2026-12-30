import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { criarNucleo } from '../nucleo.js';
import { emMemoria } from '../contas.js';

const sha = (t) => createHash('sha256').update(t).digest('hex');
async function montar(modo = 'todos') {
  const armazem = emMemoria(), n = criarNucleo({ armazem, email: { ligado: () => false }, difundir: async () => {}, exigeConta: true });
  await armazem.configGravar({ carrinha: { modo } });
  const conta = async (nome) => {
    const c = await armazem.criar({ email: nome + '@exemplo.pt', nome, pass: 'x' });
    await armazem.gravar(c.id, { nome, sessoes: [sha(sha(nome))] });
    return { sessao: sha(nome), id: c.id };
  };
  const pedir = async (op, corpo) => (await n.tratar(op, { metodo: 'POST', tipo: 'application/json', texto: JSON.stringify(corpo), ip: '1' })).corpo;
  return { armazem, conta, pedir };
}

test('corrida: entrar, começar, avançar e chegar', async (t) => {
  const { conta, pedir } = await montar(), a = await conta('Ana'), b = await conta('Ines'), c = await conta('Paulo');
  const criada = await pedir('duelo', { sessao: a.sessao, t: 'criar' });
  const codigo = criada.sala.codigo;
  assert.match(codigo, /^[A-Z2-9]{4}$/);
  assert.equal((await pedir('duelo', { sessao: a.sessao, t: 'comecar', codigo })).erro, 'Espera que entre um amigo.');
  assert.equal((await pedir('duelo', { sessao: b.sessao, t: 'entrar', codigo: codigo.toLowerCase() })).sala.jogadores.length, 2);
  assert.equal((await pedir('duelo', { sessao: b.sessao, t: 'comecar', codigo })).erro, 'Só quem criou a sala pode começar.');
  const comecou = await pedir('duelo', { sessao: a.sessao, t: 'comecar', codigo });
  assert.equal(comecou.sala.fase, 'corrida');
  assert.ok(comecou.sala.faltam > 0);
  assert.equal((await pedir('duelo', { sessao: c.sessao, t: 'entrar', codigo })).erro, 'A corrida já começou.');
  // antes do fim da contagem não se chega
  let r = await pedir('duelo', { sessao: b.sessao, t: 'ver', codigo, pc: 40, fim: true });
  assert.equal(r.sala.jogadores.find((j) => j.eu).seg, null);
  const real = Date.now;
  t.after(() => (Date.now = real));
  Date.now = () => real() + 10_000;
  await pedir('duelo', { sessao: a.sessao, t: 'ver', codigo, pc: 50 });
  r = await pedir('duelo', { sessao: b.sessao, t: 'ver', codigo, pc: 100, fim: true });
  assert.ok(r.sala.jogadores.find((j) => j.eu).seg >= 6);
  assert.equal(r.sala.fase, 'corrida');
  r = await pedir('duelo', { sessao: a.sessao, t: 'ver', codigo, pc: 100, fim: true });
  assert.equal(r.sala.fase, 'fim');
  // quem entra depois do fim não reabre a corrida
  r = await pedir('duelo', { sessao: c.sessao, t: 'entrar', codigo });
  assert.equal(r.sala.fase, 'fim');
  assert.equal(r.sala.jogadores.find((j) => j.eu).corre, false);
  assert.equal((await pedir('duelo', { sessao: a.sessao, t: 'comecar', codigo })).sala.jogadores.filter((j) => j.corre).length, 3);
  for (const x of [a, b, c]) await pedir('duelo', { sessao: x.sessao, t: 'sair', codigo });
  assert.equal((await pedir('duelo', { sessao: a.sessao, t: 'entrar', codigo })).erro, 'Não existe nenhuma sala com esse código.');
});

test('corrida: bloqueados não se juntam; só quem pode jogar', async () => {
  const { conta, pedir } = await montar(), a = await conta('Ana'), b = await conta('Ines');
  const codigo = (await pedir('duelo', { sessao: a.sessao, t: 'criar' })).sala.codigo;
  const cod = (id) => id.replace(/-/g, '').slice(0, 8).toUpperCase();
  await pedir('bloquear', { sessao: b.sessao, codigo: cod(a.id) });
  assert.equal((await pedir('duelo', { sessao: b.sessao, t: 'entrar', codigo })).erro, 'Não existe nenhuma sala com esse código.');
  assert.equal((await pedir('desafio', { sessao: b.sessao, de: cod(a.id) })).de, null);
  const fechado = await montar('admin'), d = await fechado.conta('Rui');
  assert.equal((await fechado.pedir('duelo', { sessao: d.sessao, t: 'criar' })).erro, 'Ainda não está disponível.');
  assert.equal((await fechado.pedir('desafio', { de: cod(d.id) })).fechado, true);
});

test('desafio: sem conta vê-se o nome de quem desafia, vindo da conta', async () => {
  const { conta, pedir } = await montar(), a = await conta('Ana');
  const r = await pedir('desafio', { de: a.id.replace(/-/g, '').slice(0, 8).toUpperCase() });
  assert.equal(r.de.nome, 'Ana');
  assert.equal(r.eu, null);
  assert.equal(r.de.email, undefined);
  assert.equal((await pedir('desafio', { de: 'ZZZ' })).de, null);
});
