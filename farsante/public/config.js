// Onde está o servidor. No site é o Supabase; no computador é o server.js.
const REF = 'butumvharhbfdudtfwkv';
const PUBLICA = '__CHAVE_PUBLICA__';
export const VERSAO = '__VERSAO__';
const noSite = /(^|\.)jogatana\.com$|\.hostingersite\.com$/.test(location.hostname);

export const API = noSite ? `https://${REF}.supabase.co/functions/v1/jogatana` : '/api';
export const CABECALHOS = noSite ? { apikey: PUBLICA, 'x-region': '__REGIAO__' } : {};
export const TEMPO_REAL = noSite ? `wss://${REF}.supabase.co/realtime/v1/websocket?apikey=${PUBLICA}&vsn=1.0.0`
  : `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/realtime/v1/websocket?vsn=1.0.0`;
