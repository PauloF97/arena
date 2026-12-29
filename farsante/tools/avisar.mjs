// Depois de publicar: avisa o Bing (IndexNow) das páginas do mapa do site. A chave é pública
// por natureza: serve só para provar que o aviso vem de quem manda no site.
//   node tools/avisar.mjs
const SITE = 'https://jogatana.com', CHAVE = '86226a40e55708cd44e613dc31c186dc';
const mapa = await (await fetch(`${SITE}/sitemap.xml`)).text();
const urlList = [...mapa.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const r = await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ host: 'jogatana.com', key: CHAVE, keyLocation: `${SITE}/${CHAVE}.txt`, urlList }) });
console.log(r.status, urlList.length, 'páginas');
