import { test } from 'node:test';
import assert from 'node:assert/strict';
import { criarContas, emMemoria } from '../contas.js';

test('o administrador troca um som, só com um ficheiro de som a sério', async () => {
  process.env.JOGATANA_ADMIN = 'chefe@exemplo.pt';
  const armazem = emMemoria(), contas = criarContas(armazem, { ligado: () => false, enviar: async () => {} });
  const api = (op, corpo) => contas.executar(op, corpo, 'ip');
  const { sessao } = await api('registar', { nome: 'Chefe', email: 'chefe@exemplo.pt', pass: 'segredo-123', consentimento: true, nasc: '1990-01-01' });
  const dono = await armazem.porEmail('chefe@exemplo.pt');
  await armazem.gravarDados(dono.id, { ...dono.dados, emailOk: true }, dono.versao);
  const enviar = (imagem, jogo = 'som-vitoria') => api('admin', { sessao, acao: 'capa', jogo, imagem });
  const mp3 = `data:audio/mpeg;base64,${Buffer.from('ID3 musica').toString('base64')}`;
  assert.ok((await enviar(`data:audio/mpeg;base64,${Buffer.from('<html>').toString('base64')}`)).erro);
  assert.ok((await enviar(mp3, 'logo')).erro, 'um som não serve de imagem');
  assert.ok((await enviar(mp3, 'som-inventado')).erro);
  assert.ok((await enviar(mp3)).capas['som-vitoria'].startsWith('data:audio/mpeg'));
  assert.equal((await enviar(null)).capas['som-vitoria'], undefined);
});
