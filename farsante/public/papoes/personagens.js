// Os papões são modelados em 3D e fotografados uma vez para imagens; no jogo desenham-se essas imagens.
export const CORES = ['#ffc21c', '#2f9bff', '#3ed66a', '#a45cff', '#ff5fb4', '#ff7a2f', '#f0405a', '#17cfc4'];
export const MARGEM = 1.5;   // o que a imagem tem para além do corpo (cornos, orelhas…)

export function fotografar(lado = 384) {
  const T = window.THREE;
  const render = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  render.setSize(lado, lado); render.outputEncoding = T.sRGBEncoding;
  const camara = new T.OrthographicCamera(-MARGEM, MARGEM, MARGEM, -MARGEM, .1, 20);
  camara.position.set(0, .9, 6); camara.lookAt(0, 0, 0);
  const cor = (h) => new T.Color(h).convertSRGBToLinear();
  const mat = (h, extra) => new T.MeshStandardMaterial({ color: cor(h), roughness: .38, metalness: .05, ...extra });
  const BRANCO = mat('#ffffff', { roughness: .18 }), PRETO = mat('#140c2e', { roughness: .15 }), BOCA = mat('#48102c', { roughness: .7 }),
    LINGUA = mat('#ff6f8d'), OSSO = mat('#fff1d0'), OURO = mat('#ffd23f', { metalness: .5, roughness: .25 });
  const bola = new T.SphereGeometry(1, 48, 36);

  const cena = () => {
    const c = new T.Scene();
    c.add(new T.HemisphereLight(cor('#dfe8ff'), cor('#3a2466'), .75));
    const sol = new T.DirectionalLight(0xffffff, .95); sol.position.set(-3, 4, 5); c.add(sol);
    const beira = new T.DirectionalLight(cor('#b9a6ff'), .9); beira.position.set(4, 1, -3); c.add(beira);
    return c;
  };
  const por = (onde, geo, m, [x, y, z], [sx, sy, sz] = [1, 1, 1]) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); onde.add(o); return o; };
  const esfera = (onde, m, p, r, s = [1, 1, 1]) => por(onde, bola, m, p, [r * s[0], r * s[1], r * s[2]]);
  // um bico que sai do corpo na direção dada
  const bico = (onde, m, dir, base, alto, fundo = .82) => {
    const v = new T.Vector3(...dir).normalize(), o = new T.Mesh(new T.ConeGeometry(base, alto, 24), m);
    o.position.copy(v).multiplyScalar(fundo + alto / 2); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), v); onde.add(o); return o;
  };
  const olho = (c, x, y, z, r) => {
    esfera(c, BRANCO, [x, y, z], r);
    const f = new T.Vector3(x * .25, y * .15, 1).normalize();
    esfera(c, PRETO, [x * .96 + f.x * r * .72, y + f.y * r * .72 - r * .05, z + f.z * r * .72], r * .52);
    esfera(c, BRANCO, [x * .96 - r * .22, y + r * .3, z + r * 1.2], r * .15);
  };

  function papao(i, aberta) {
    const c = cena(), corpo = mat(CORES[i]), escuro = mat('#' + new T.Color(CORES[i]).multiplyScalar(.62).getHexString());
    esfera(c, corpo, [0, 0, 0], 1);
    for (const s of [-1, 1]) {
      esfera(c, escuro, [s * .45, -.93, .35], .27, [1, .62, 1.15]);            // pés
      esfera(c, corpo, [s * 1.02, -.25, .15], .2, [.85, 1.25, 1]);             // braços
    }
    // cada um tem o seu feitio
    if (i === 3) olho(c, 0, .28, .82, .44);
    else if (i === 2) for (const s of [-1, 1]) { esfera(c, corpo, [s * .45, .78, .35], .4); olho(c, s * .45, .84, .62, .27); }
    else for (const s of [-1, 1]) olho(c, s * .34, .22, .8, .28);
    if (i === 0) for (const s of [-1, 1]) bico(c, OSSO, [s * .55, .85, .1], .2, .55);
    if (i === 1) for (const s of [-1, 1]) { bico(c, escuro, [s * .4, 1, 0], .06, .5, .9); esfera(c, OURO, [s * .54, 1.33, 0], .14); }
    if (i === 3) bico(c, OSSO, [0, 1, .15], .17, .45);
    if (i === 4) for (const s of [-1, 1]) { bico(c, corpo, [s * .7, .72, 0], .34, .55, .72); bico(c, LINGUA, [s * .68, .72, .22], .18, .38, .8); }
    if (i === 5) for (const [x, h] of [[-.35, .45], [0, .62], [.35, .45]]) bico(c, escuro, [x, 1, .1], .16, h, .85);
    if (i === 6) {
      const fita = por(c, new T.TorusGeometry(.93, .11, 16, 64), PRETO, [0, .52, 0]); fita.rotation.x = Math.PI / 2 - .12;
      for (const s of [-1, 1]) bico(c, PRETO, [-1, .55 + s * .3, -.2], .14, .55, .95);
    }
    if (i === 7) { bico(c, OURO, [0, 1, .35], .17, .65); for (const s of [-1, 1]) esfera(c, corpo, [s * .72, .68, 0], .27); }
    if (aberta) {
      esfera(c, BOCA, [0, -.27, .86], .4, [1.15, .8, .45]);
      esfera(c, LINGUA, [0, -.43, .98], .22, [1.2, .6, .5]);
      for (const s of [-1, 1]) { const d = por(c, new T.ConeGeometry(.08, .2, 12), BRANCO, [s * .22, -.08, 1.04]); d.rotation.x = Math.PI; }
    } else {
      const s = por(c, new T.TorusGeometry(.3, .055, 12, 40, Math.PI * .72), BOCA, [0, -.03, .97]);
      s.rotation.set(.22, 0, Math.PI * 1.14);
      for (const l of [-1, 1]) esfera(c, LINGUA, [l * .6, -.12, .77], .11, [1.2, .7, .35]);   // bochechas
    }
    return c;
  }
  function espinhoso() {
    const c = cena(), m = mat('#7dff4a', { emissive: cor('#1f7a10'), emissiveIntensity: .55 });
    esfera(c, m, [0, 0, 0], .82);
    for (let k = 0; k < 46; k++) {
      const y = 1 - (k + .5) * 2 / 46, q = Math.sqrt(1 - y * y), a = k * 2.39996;
      bico(c, m, [Math.cos(a) * q, y, Math.sin(a) * q], .17, .42, .7);
    }
    return c;
  }
  function doce(h) { const c = cena(); esfera(c, mat(h, { emissive: cor(h), emissiveIntensity: .35, roughness: .2 }), [0, 0, 0], 1); return c; }

  const foto = (c, tam = lado) => {
    render.render(c, camara);
    const q = document.createElement('canvas'); q.width = q.height = tam;
    q.getContext('2d').drawImage(render.domElement, 0, 0, tam, tam);
    return q;
  };
  const imagens = {
    papoes: CORES.map((_, i) => [foto(papao(i, false)), foto(papao(i, true))]),
    espinhoso: foto(espinhoso(), 256),
    doces: CORES.map((h) => foto(doce(h), 64)),
  };
  render.dispose(); render.forceContextLoss();
  return imagens;
}
