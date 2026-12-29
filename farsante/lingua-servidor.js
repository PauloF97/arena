// Traduz no servidor (emails e notificações) para a língua guardada na conta.
import { criarTradutor } from './public/i18n.js';
import en from './public/i18n/en.js';
import es from './public/i18n/es.js';
import { CORREIO } from './correio-traducoes.js';

const DIC = { en: { ...en, ...CORREIO.en }, es: { ...es, ...CORREIO.es } };
const feitos = {};
export const LINGUAS_CONTA = ['pt', 'en', 'es'];
export const tradutorServidor = (l) => (DIC[l] ? (feitos[l] ??= criarTradutor(DIC[l])) : (x) => x);
