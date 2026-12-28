// Compacta um GLB dentro do próprio telemóvel (corre num worker). Gera public/vendor/comprimir-3d.js:
//   npm i @gltf-transform/core@4 @gltf-transform/extensions@4 @gltf-transform/functions@4 meshoptimizer esbuild   (numa pasta à parte)
//   esbuild tools/comprimir-3d.js --bundle --minify --format=esm --external:node:fs --external:node:path --outfile=public/vendor/comprimir-3d.js
import { WebIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTTextureWebP } from '@gltf-transform/extensions';
import { dedup, prune, weld, simplify, quantize } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';

const TRIANGULOS = 60000, LADO = 1024;

const contar = (doc) => doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())
  .reduce((n, p) => n + (p.getIndices() ?? p.getAttribute('POSITION')).getCount() / 3, 0);

async function encolher(textura) {
  const img = await createImageBitmap(new Blob([textura.getImage()], { type: textura.getMimeType() }));
  const k = Math.min(1, LADO / Math.max(img.width, img.height));
  const tela = new OffscreenCanvas(Math.max(1, Math.round(img.width * k)), Math.max(1, Math.round(img.height * k)));
  tela.getContext('2d').drawImage(img, 0, 0, tela.width, tela.height);
  img.close();
  const novo = await tela.convertToBlob({ type: 'image/webp', quality: 0.85 });
  if (novo.type !== 'image/webp' || novo.size >= textura.getImage().byteLength) return false;
  textura.setImage(new Uint8Array(await novo.arrayBuffer())).setMimeType('image/webp').setURI('');
  return true;
}

onmessage = async ({ data: ficheiro }) => {
  const passo = (texto) => postMessage({ passo: texto });
  try {
    passo('A ler o modelo…');
    const io = new WebIO().registerExtensions(ALL_EXTENSIONS);
    const doc = await io.readBinary(new Uint8Array(await ficheiro.arrayBuffer()));
    const antes = contar(doc);

    passo('A encolher as imagens…');
    let webp = false;
    for (const t of doc.getRoot().listTextures()) {
      try { webp = (await encolher(t)) || webp; } catch { /* formato que o telemóvel não abre: fica como está */ }
    }
    if (webp) doc.createExtension(EXTTextureWebP).setRequired(true);

    passo(`A simplificar ${Math.round(antes).toLocaleString('pt-PT')} triângulos… (pode demorar)`);
    await MeshoptSimplifier.ready;
    for (const p of doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives())) p.setAttribute('TANGENT', null);
    await doc.transform(dedup(), weld());
    if (antes > TRIANGULOS) await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio: TRIANGULOS / antes, error: 1 }));
    await doc.transform(prune(), quantize());

    passo('A gravar…');
    const glb = await io.writeBinary(doc);
    postMessage({ glb, antes: Math.round(antes), depois: Math.round(contar(doc)) }, [glb.buffer]);
  } catch (e) {
    postMessage({ erro: String(e?.message ?? e) });
  }
};
