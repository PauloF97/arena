import { test } from 'node:test';
import assert from 'node:assert/strict';
import { censurar, temPalavrao } from '../moderacao.js';
import { criarNucleo } from '../nucleo.js';
import { emMemoria } from '../contas.js';

test('o filtro apanha palavrões disfarçados sem estragar palavras normais', () => {
  for (const x of ['caralho', 'CARALHO!', 'c4r4lh0', 'puuuta', 'és um paneleiro', 'fuck']) assert.ok(temPalavrao(x), x);
  for (const x of ['carro', 'computador', 'pilar', 'o Paulo pediu um café', 'curral', 'Conan', 'pasta']) assert.ok(!temPalavrao(x), x);
  assert.equal(censurar('que merda, caralho'), 'que merda, •••••••');
});

async function montar(...nomes) {
  const armazem = emMemoria(), nucleo = criarNucleo({ armazem, difundir: async () => {}, exigeConta: true });
  const pedir = async (op, corpo) => (await nucleo.tratar(op, { metodo: 'POST', tipo: 'application/json', texto: JSON.stringify(corpo), ip: '1.1.1.1' })).corpo;
  const gente = [];
  for (const nome of nomes) {
    const r = await pedir('registar', { nome, email: `${nome}@exemplo.pt`, pass: 'segredo-123', consentimento: true, nasc: '1990-01-01' });
    gente.push({ nome, sessao: r.sessao, codigo: r.conta.codigo, id: (await armazem.porEmail(`${nome.toLowerCase()}@exemplo.pt`)).id });
  }
  return { armazem, pedir, gente };
}

test('nomes com palavrões não passam no registo nem nas salas', async () => {
  const { pedir, gente: [a] } = await montar('Ana');
  assert.ok((await pedir('registar', { nome: 'Puta', email: 'x@exemplo.pt', pass: 'segredo-123', consentimento: true, nasc: '1990-01-01' })).erro);
  assert.ok((await pedir('perfil', { sessao: a.sessao, nome: 'caralho' })).erro);
  assert.ok((await pedir('sala', { t: 'criar', nome: 'foda', id: 'telemovel-1', sessao: a.sessao })).erro);
});

test('bloquear desfaz a amizade e impede pedidos, trocas e salas', async () => {
  const { armazem, pedir, gente: [a, b] } = await montar('Ana', 'Rui');
  await pedir('amigopedir', { sessao: a.sessao, codigo: b.codigo });
  await pedir('amigoresponder', { sessao: b.sessao, codigo: a.codigo, aceito: true });
  assert.deepEqual(await pedir('bloquear', { sessao: a.sessao, codigo: b.codigo }), { ok: true });
  assert.deepEqual((await armazem.porId(b.id)).dados.amigos, []);
  assert.ok((await pedir('amigopedir', { sessao: b.sessao, codigo: a.codigo })).erro);
  const sala = await pedir('sala', { t: 'criar', nome: 'Ana', id: 'telemovel-a', sessao: a.sessao });
  assert.match((await pedir('sala', { t: 'entrar', codigo: sala.sala.codigo, nome: 'Rui', id: 'telemovel-b', sessao: b.sessao })).erro, /Não podes/);
  assert.equal((await pedir('bloqueados', { sessao: a.sessao })).bloqueados[0].nome, 'Rui');
  assert.deepEqual((await pedir('desbloquear', { sessao: a.sessao, codigo: b.codigo })).bloqueados, []);
  const nova = await pedir('sala', { t: 'criar', nome: 'Ana', id: 'telemovel-a', sessao: a.sessao });
  assert.ok((await pedir('sala', { t: 'entrar', codigo: nova.sala.codigo, nome: 'Rui', id: 'telemovel-b', sessao: b.sessao })).chave);
});

test('na sala: a conversa é filtrada, denuncia-se e bloqueia-se, e nunca saem ids de contas', async () => {
  const { armazem, pedir, gente: [a, b] } = await montar('Ana', 'Rui');
  const sa = await pedir('sala', { t: 'criar', nome: 'Ana', id: 'telemovel-a', sessao: a.sessao }), codigo = sa.sala.codigo;
  const sb = await pedir('sala', { t: 'entrar', codigo, nome: 'Rui', id: 'telemovel-b', sessao: b.sessao });
  const dito = await pedir('sala', { t: 'chat', codigo, chave: sb.chave, texto: 'és uma puta' });
  assert.equal(dito.sala.chat.at(-1).texto, 'és uma ••••');
  assert.ok(!JSON.stringify(dito).includes(b.id) && !JSON.stringify(dito).includes(a.id));
  assert.deepEqual(await pedir('sala', { t: 'denunciar', codigo, chave: sa.chave, quem: 1, motivo: 'insultos' }), { ok: true });
  const guardada = (await armazem.porId(b.id)).dados.denuncias;
  assert.equal(guardada.length, 1);
  assert.equal(guardada[0].de, a.id);
  const depois = await pedir('sala', { t: 'bloquear', codigo, chave: sa.chave, quem: 1 });
  assert.deepEqual(depois.sala.chat, [], 'quem bloqueei deixa de me aparecer');
  // o outro continua a ver o que escreveu
  assert.equal((await pedir('sala', { t: 'vivo', codigo, chave: sb.chave })).sala.chat.length, 1);
});

test('dentro da aplicação da loja não há baralhos para adultos', async () => {
  const { pedir, gente: [a] } = await montar('Ana');
  const no = await pedir('palavras', { sessao: a.sessao, loja: true });
  assert.ok(!no.testa.some((x) => x.acesso === 'adultos'));
});
