// As variáveis de configuração, seja no Node (testes, computador) seja no Supabase.
// «extra» recebe as que ficam guardadas na base de dados.
export const extra = {};
export const env = new Proxy({}, { get: (_, k) => extra[k] ?? globalThis.process?.env?.[k] });
