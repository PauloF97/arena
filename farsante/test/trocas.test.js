import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarContas, emMemoria } from '../contas.js';
import { cifrar } from '../notificacoes.js';
import { RONDAS_MERCADO } from '../public/catalogo.js';

const email = { ligado: () => false, enviar: async () => {} };
function montar() {
  const armazem = emMemoria(), enviados = [];
  const pendentes = [];
  const contas = criarContas(armazem, email, { adiar: (p) => { pendentes.push(p); return p; }, enviarPush: async (url, o) => { enviados.push({ url, ...o }); return { ok: !url.includes('morto'), status: url.includes('morto') ? 410 : 201 }; } });
  let n = 0;
  const api = (op, corpo) => contas.executar(op, corpo, `ip${n}`);
  const criar = async (nome, troc) => {
    n++;
    const r = await api('registar', { nome, email: `${nome}@exemplo.pt`, pass: 'segredo-123', consentimento: true, nasc: '1990-01-01' });
    const c = await armazem.porEmail(`${nome}@exemplo.pt`);
    await armazem.gravarDados(c.id, { ...c.dados, moedas: 0, inv: Object.keys(troc), troc, fixo: [], tot: { rondas: RONDAS_MERCADO, vitorias: 0, caixas: 0, vendas: 0, trocas: 0, impostor: 0 } }, c.versao);
    return { sessao: r.sessao, codigo: r.conta.codigo, id: c.id };
  };
  const dados = async (p) => (await armazem.porId(p.id)).dados;
  const esperar = async () => { while (pendentes.length) await pendentes.shift(); };
  return { api, criar, dados, enviados, esperar };
}

test('troca com vários itens, contraproposta e devoluções certas', async () => {
  const { api, criar, dados } = montar();
  const ana = await criar('ana', { 'b-rei': 2, 'm-fogo': 1 }), rui = await criar('rui', { 'c-galaxia': 1, 't-lenda': 1 });
  const tenho = async (p) => (await dados(p)).troc;
  assert.ok((await api('propor', { sessao: ana.sessao, para: rui.codigo, dou: [], quero: ['t-lenda'] })).erro);
  assert.ok((await api('propor', { sessao: ana.sessao, para: rui.codigo, dou: ['b-rei', 'b-rei', 'b-rei'], quero: ['t-lenda'] })).erro);
  assert.deepEqual(await tenho(ana), { 'b-rei': 2, 'm-fogo': 1 });
  let r = await api('propor', { sessao: ana.sessao, para: rui.codigo, dou: ['b-rei', 'm-fogo'], quero: ['t-lenda'] });
  assert.equal(r.trocas[0].paraNome, 'rui');
  assert.equal((await tenho(ana))['m-fogo'] ?? 0, 0);
  // o Rui responde com outra proposta: os itens da Ana voltam e saem os dele
  r = await api('mercado', { sessao: rui.sessao });
  r = await api('propor', { sessao: rui.sessao, para: ana.codigo, dou: ['c-galaxia'], quero: ['b-rei', 'b-rei'], contra: r.trocas[0].id });
  assert.equal(r.trocas.length, 1);
  assert.deepEqual(await tenho(ana), { 'b-rei': 2, 'm-fogo': 1 });
  r = await api('mercado', { sessao: ana.sessao });
  assert.deepEqual([r.trocas[0].dou, r.trocas[0].quero], [['c-galaxia'], ['b-rei', 'b-rei']]);
  assert.ok(!(await api('aceitar', { sessao: ana.sessao, troca: r.trocas[0].id })).erro);
  assert.deepEqual([(await tenho(ana))['b-rei'] ?? 0, (await tenho(ana))['c-galaxia'], (await tenho(rui))['b-rei']], [0, 1, 2]);
});

test('notificações: só para endereços de telemóveis, respeitam as escolhas e limpam os aparelhos mortos', async () => {
  const { api, criar, dados, enviados, esperar } = montar();
  const ana = await criar('ana', { 'b-rei': 3 }), rui = await criar('rui', { 'c-galaxia': 3 });
  const keys = { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' };
  for (const endpoint of ['http://fcm.googleapis.com/x', 'https://exemplo.pt/x', 'https://fcm.googleapis.com.mau.pt/x', 'https://127.0.0.1/x']) assert.ok((await api('pushligar', { sessao: rui.sessao, sub: { endpoint, keys } })).erro, endpoint);
  assert.ok((await api('pushligar', { sessao: rui.sessao, sub: { endpoint: 'https://fcm.googleapis.com/fcm/send/vivo', keys } })).ok);
  assert.ok((await api('pushligar', { sessao: rui.sessao, sub: { endpoint: 'https://web.push.apple.com/morto', keys } })).ok);
  await api('propor', { sessao: ana.sessao, para: rui.codigo, dou: ['b-rei'], quero: ['c-galaxia'] });
  await esperar();
  assert.equal(enviados.length, 2);
  assert.match(enviados[0].headers.authorization, /^vapid t=[\w-]+\.[\w-]+\.[\w-]+, k=[\w-]{87}$/);
  assert.equal((await dados(rui)).push.length, 1);
  await api('definicoes', { sessao: rui.sessao, priv: { n_trocas: false } });
  await api('propor', { sessao: ana.sessao, para: rui.codigo, dou: ['b-rei'], quero: ['c-galaxia'] });
  await esperar();
  assert.equal(enviados.length, 2);
  await api('pushdesligar', { sessao: rui.sessao, endpoint: 'https://fcm.googleapis.com/fcm/send/vivo' });
  assert.equal((await dados(rui)).push.length, 0);
});

test('a cifra das notificações bate com o exemplo da norma (RFC 8291)', async () => {
  const saida = await cifrar('When I grow up, I want to be a watermelon',
    'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', 'BTBZMqHH6r4Tts7J_aSIgg',
    { privada: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', publica: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8', sal: 'DGv6ra1nlYgDCS1FRnbzlw' });
  assert.equal(Buffer.from(saida).toString('base64url'), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
