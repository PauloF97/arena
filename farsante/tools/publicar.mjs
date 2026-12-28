// Prepara o que vai para a Hostinger: copia public/ para dist/, com a chave pública e a versão.
//   node tools/publicar.mjs <chave publicável do Supabase>
import { cpSync, mkdirSync, readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { gerar } from './seo.mjs';

const chave = process.argv[2];
if (!/^sb_publishable_|^eyJ/.test(chave ?? '')) { console.error('Falta a chave publicável do Supabase.'); process.exit(1); }
const raiz = new URL('..', import.meta.url).pathname, saida = join(raiz, 'dist');
mkdirSync(saida, { recursive: true });
cpSync(join(raiz, 'public'), saida, { recursive: true });
const editar = (f, de, para) => writeFileSync(join(saida, f), readFileSync(join(saida, f), 'utf8').replace(de, para));
editar('config.js', '__CHAVE_PUBLICA__', chave);
editar('config.js', '__REGIAO__', 'eu-west-1');

await gerar(saida, chave);

const h = createHash('sha256');
for (const f of readdirSync(saida, { recursive: true }).map(String).sort()) if (statSync(join(saida, f)).isFile()) h.update(f).update(readFileSync(join(saida, f)));
const versao = h.digest('hex').slice(0, 12);
editar('sw.js', '__VERSAO__', versao);
editar('config.js', '__VERSAO__', versao);

writeFileSync(join(saida, '.htaccess'), `AddDefaultCharset utf-8
AddType application/manifest+json .webmanifest
AddType font/woff2 .woff2
AddType text/javascript .js
ErrorDocument 404 /404.html
RewriteEngine On
RewriteCond %{HTTPS} !=on
RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]
RewriteCond %{HTTP_HOST} ^www\\.(.+)$ [NC]
RewriteRule ^ https://%1%{REQUEST_URI} [R=301,L]
<IfModule mod_headers.c>
  Header set X-Content-Type-Options "nosniff"
  Header set X-Frame-Options "DENY"
  Header set Referrer-Policy "same-origin"
  Header set Strict-Transport-Security "max-age=31536000"
  Header set Cache-Control "no-cache"
  <FilesMatch "\\.(webp|png|jpg|svg|woff2)$">
    Header set Cache-Control "public, max-age=86400"
  </FilesMatch>
</IfModule>
`);
console.log('pronto em', saida);
