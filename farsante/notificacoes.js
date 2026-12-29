// Notificações no telemóvel (Web Push), sem bibliotecas: RFC 8291 (cifra) e RFC 8292 (VAPID),
// com a Web Crypto, que é igual no Node e no Supabase. As chaves são criadas pelo próprio servidor
// e guardadas na base de dados: nunca passam por mais ninguém.
import { tradutorServidor } from './lingua-servidor.js';
import { Buffer } from 'node:buffer';
import { privacidade } from './privacidade.js';

const { subtle } = globalThis.crypto;
const b64 = (x) => Buffer.from(x).toString('base64url');
const de64 = (x) => new Uint8Array(Buffer.from(String(x), 'base64url'));
const txt = (t) => new TextEncoder().encode(t);
const juntar = (...l) => new Uint8Array(Buffer.concat(l.map((x) => Buffer.from(x))));
const CURVA = { name: 'ECDH', namedCurve: 'P-256' };
// só se fala com os serviços de notificações dos telemóveis: o endereço vem do cliente
const SERVICOS = /^https:\/\/(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com|[a-z0-9.-]+\.push\.apple\.com)\//;
export const MAX_APARELHOS = 5;

const hkdf = async (sal, chave, info, n) => new Uint8Array(await subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, await subtle.importKey('raw', chave, 'HKDF', false, ['deriveBits']), n * 8));
const jwkDe = (publica, privada) => ({ kty: 'EC', crv: 'P-256', x: b64(publica.slice(1, 33)), y: b64(publica.slice(33, 65)), ...(privada && { d: privada }) });

// cifra a mensagem para um telemóvel; «fixo» serve só para confirmar contra o exemplo da norma
export async function cifrar(texto, p256dh, auth, fixo = {}) {
  const dele = de64(p256dh);
  let minha, minhaPublica;
  if (fixo.privada) {
    minhaPublica = de64(fixo.publica);
    minha = await subtle.importKey('jwk', jwkDe(minhaPublica, fixo.privada), CURVA, false, ['deriveBits']);
  } else {
    const par = await subtle.generateKey(CURVA, false, ['deriveBits']);
    minha = par.privateKey; minhaPublica = new Uint8Array(await subtle.exportKey('raw', par.publicKey));
  }
  const sal = fixo.sal ? de64(fixo.sal) : globalThis.crypto.getRandomValues(new Uint8Array(16));
  const segredo = new Uint8Array(await subtle.deriveBits({ name: 'ECDH', public: await subtle.importKey('raw', dele, CURVA, false, []) }, minha, 256));
  const base = await hkdf(de64(auth), segredo, juntar(txt('WebPush: info\0'), dele, minhaPublica), 32);
  const chave = await subtle.importKey('raw', await hkdf(sal, base, txt('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const cifrado = await subtle.encrypt({ name: 'AES-GCM', iv: await hkdf(sal, base, txt('Content-Encoding: nonce\0'), 12) }, chave, juntar(txt(texto), [2]));
  return juntar(sal, [0, 0, 16, 0, minhaPublica.length], minhaPublica, cifrado);
}

export async function novasChaves() {
  const par = await subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { publica: b64(await subtle.exportKey('raw', par.publicKey)), privada: (await subtle.exportKey('jwk', par.privateKey)).d };
}
export async function assinatura(endereco, chaves, agora = Date.now()) {
  const parte = (o) => b64(txt(JSON.stringify(o)));
  const dados = `${parte({ typ: 'JWT', alg: 'ES256' })}.${parte({ aud: new URL(endereco).origin, exp: Math.floor(agora / 1000) + 12 * 3600, sub: 'https://jogatana.com' })}`;
  const chave = await subtle.importKey('jwk', jwkDe(de64(chaves.publica), chaves.privada), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  return `vapid t=${dados}.${b64(await subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, chave, txt(dados)))}, k=${chaves.publica}`;
}

export function criarNotificacoes({ armazem, utilizador, mutar, demais, gestao, adiar, enviar = (u, o) => fetch(u, o) }) {
  let guardadas = null;
  async function chaves() {
    guardadas ??= (await armazem.chavePush(null)) ?? (await armazem.chavePush(await novasChaves()));
    return guardadas;
  }

  async function mandar(id, aviso) {
    const c = await armazem.porId(id);
    const aparelhos = c?.dados?.push ?? [];
    if (!aparelhos.length || c.dados.bloqueado) return 0;
    const icone = (await gestao.ler()).capas?.notificacao ?? null;
    const t = tradutorServidor(c.dados.lingua);
    const corpo = JSON.stringify({ ...aviso, titulo: t(aviso.titulo), corpo: t(aviso.corpo), ...(icone && { icone }) });
    const mortos = [];
    let entregues = 0;
    await Promise.all(aparelhos.map(async (a) => {
      try {
        const r = await enviar(a.endpoint, { method: 'POST', redirect: 'error', signal: AbortSignal.timeout(8000), body: await cifrar(corpo, a.p256dh, a.auth),
          headers: { authorization: await assinatura(a.endpoint, await chaves()), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: String(aviso.validade ?? 86_400), urgency: 'high' } });
        if (r.status === 404 || r.status === 410) mortos.push(a.endpoint);
        else if (r.ok) entregues++;
        else console.error('push:', r.status);
      } catch (e) { console.error('push:', e.message); }
    }));
    if (mortos.length) await mutar(id, (d) => { d.push = (d.push ?? []).filter((a) => !mortos.includes(a.endpoint)); return true; });
    return entregues;
  }

  // avisa uma conta, se ela quiser este tipo de aviso; não atrasa nem estraga o pedido que o provocou
  function notificar(id, tipo, aviso) {
    adiar((async () => {
      const c = await armazem.porId(id);
      if (c && privacidade(c.dados)[`n_${tipo}`]) await mandar(id, aviso);
    })().catch((e) => console.error('push:', e.message)));
  }

  const comConta = (fn) => async (args) => {
    const c = await utilizador(args.sessao);
    return c ? fn(c, args) : { erro: 'Volta a entrar na tua conta.' };
  };
  const OPS = {
    pushchave: comConta(async () => ({ chave: (await chaves()).publica })),
    pushligar: comConta(async (c, { sub }) => {
      const endpoint = String(sub?.endpoint ?? ''), p256dh = String(sub?.keys?.p256dh ?? ''), auth = String(sub?.keys?.auth ?? '');
      if (endpoint.length > 600 || !SERVICOS.test(endpoint) || !/^[\w-]{87}=?$/.test(p256dh) || !/^[\w-]{22}(==)?$/.test(auth)) return { erro: 'Este telemóvel não dá para receber notificações.' };
      await mutar(c.id, (d) => { d.push = [...(d.push ?? []).filter((a) => a.endpoint !== endpoint), { endpoint, p256dh, auth }].slice(-MAX_APARELHOS); return true; });
      return { ok: true };
    }),
    pushdesligar: comConta(async (c, { endpoint }) => {
      await mutar(c.id, (d) => { d.push = (d.push ?? []).filter((a) => a.endpoint !== endpoint); return true; });
      return { ok: true };
    }),
    pushtestar: comConta(async (c) => {
      if (await demais('pt|' + c.id, 5, 10 * 60_000)) return { erro: 'Muitas tentativas. Espera um pouco.' };
      const n = await mandar(c.id, { titulo: 'Jogatana', corpo: 'As notificações estão a funcionar!', abrir: 'inicio', validade: 600 });
      return n ? { ok: true } : { erro: 'Não consegui enviar. Desliga e volta a ligar as notificações.' };
    }),
  };
  return { OPS, notificar, mandar };
}
