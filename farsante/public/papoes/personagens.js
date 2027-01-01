// Os papões são modelados em 3D e fotografados uma vez para imagens; no jogo desenham-se essas imagens.
export const CORES = ['#ffc21c', '#2f9bff', '#3ed66a', '#a45cff', '#ff5fb4', '#ff7a2f', '#f0405a', '#17cfc4'];
export const MARGEM = 1.06;  // o boneco é uma bola: a imagem quase não tem borda

export function fotografar(lado = 512) {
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

  // redondos: o feitio de cada um está só na cara
  function papao(i, aberta) {
    const c = cena(), corpo = mat(CORES[i]);
    esfera(c, corpo, [0, 0, 0], 1);
    const argola = (x, y, z, r, grosso, m) => por(c, new T.TorusGeometry(r, grosso, 12, 48), m, [x, y, z]);
    const barra = (x, y, z, comp, grosso, incl, m) => { const o = por(c, new T.CylinderGeometry(grosso, grosso, comp, 16), m, [x, y, z]); o.rotation.z = Math.PI / 2 + incl; return o; };
    if (i === 3) olho(c, 0, .28, .82, .42);
    else if (i === 7) { olho(c, -.34, .22, .8, .28); esfera(c, PRETO, [.34, .24, .9], .24, [1, 1, .4]); barra(.08, .5, .9, 1.15, .035, -.38, PRETO); }
    else for (const s of [-1, 1]) olho(c, s * .34, .22, .8, .28);
    if (i === 1) { for (const s of [-1, 1]) argola(s * .34, .22, 1.12, .32, .045, PRETO); barra(0, .25, 1.12, .12, .04, 0, PRETO); }
    if (i === 2) for (const s of [-1, 1]) barra(s * .34, .57, .82, .4, .06, s * .36, PRETO);
    if (i === 4) for (const s of [-1, 1]) for (const k of [0, 1, 2]) barra(s * (.5 + k * .07), .5 - k * .09, .86, .2, .032, s * (.85 - k * .33), PRETO);
    if (i === 5 && !aberta) for (const s of [-1, 1]) { const o = esfera(c, PRETO, [s * .2, -.1, 1], .19, [1.25, .5, .5]); o.rotation.z = -s * .28; }
    if (i === 6) { const fita = argola(0, .5, 0, .86, .09, PRETO); fita.rotation.x = Math.PI / 2 - .1; }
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
    esfera(c, m, [0, 0, 0], .78);
    for (let k = 0; k < 46; k++) {
      const y = 1 - (k + .5) * 2 / 46, q = Math.sqrt(1 - y * y), a = k * 2.39996;
      bico(c, m, [Math.cos(a) * q, y, Math.sin(a) * q], .16, .38, .66);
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
  // as texturas das skins, pintadas numa tela
  let s = 3;
  const dado = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const textura = (pinta) => { s = 3; const q = document.createElement('canvas'); q.width = 1024; q.height = 512; pinta(q.getContext('2d')); const t = new T.CanvasTexture(q); t.encoding = T.sRGBEncoding; return t; };
  const fundo = (g, cor) => { g.fillStyle = cor; g.fillRect(0, 0, 1024, 512); };
  const PINTAR = {
    melancia: (g) => { fundo(g, '#2faa4a'); for (let x = 0; x < 1024; x += 85) { g.strokeStyle = '#14632a'; g.lineWidth = 30; g.beginPath(); for (let y = 0; y <= 512; y += 30) g.lineTo(x + Math.sin(y / 25 + x) * 14, y); g.stroke(); } },
    bola: (g) => { fundo(g, '#f6f6fb'); for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) { const x = i * 150 + (j % 2) * 75 + 60, y = j * 140 + 50; g.fillStyle = '#1b1240'; g.beginPath(); for (let k = 0; k < 5; k++) { const a = k * 1.2566 - 1.57; g.lineTo(x + Math.cos(a) * 44, y + Math.sin(a) * 44); } g.fill(); } },
    jupiter: (g) => { const c = ['#ff9d3c', '#ffc46b', '#e8702a', '#ffd9a0', '#d95f20']; for (let y = 0, i = 0; y < 512; i++) { const h = 18 + dado() * 46; g.fillStyle = c[i % 5]; g.fillRect(0, y, 1024, h + 14); y += h; } for (let i = 0; i < 14; i++) { g.fillStyle = '#fff3'; g.beginPath(); g.ellipse(dado() * 1024, dado() * 512, 30 + dado() * 60, 8 + dado() * 10, 0, 0, 7); g.fill(); } },
    arcoiris: (g) => ['#f0405a', '#ff7a2f', '#ffc21c', '#3ed66a', '#17cfc4', '#2f9bff', '#a45cff'].forEach((c, i) => { g.fillStyle = c; g.fillRect(0, i * 74, 1024, 75); }),
    lava: (g) => { fundo(g, '#2a0f14'); for (let i = 0; i < 46; i++) { let x = dado() * 1024, y = dado() * 512; g.strokeStyle = i % 3 ? '#ff5a1f' : '#ffc21c'; g.lineWidth = 4 + dado() * 10; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) { x += dado() * 90 - 45; y += dado() * 70 - 35; g.lineTo(x, y); } g.stroke(); } },
    galaxia: (g) => { fundo(g, '#1a0b45'); for (let i = 0; i < 40; i++) { const x = dado() * 1024, y = 150 + dado() * 220, r = 30 + dado() * 90, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, ['#ff5fb4aa', '#7a4dffaa', '#17cfc4aa'][i % 3]); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); } g.fillStyle = '#fff'; for (let i = 0; i < 300; i++) { g.beginPath(); g.arc(dado() * 1024, dado() * 512, dado() * 2.6, 0, 7); g.fill(); } },
    discoteca: (g) => { fundo(g, '#6a6f99'); for (let y = 0; y < 512; y += 42) for (let x = 0; x < 1024; x += 42) { g.fillStyle = ['#dfe6ff', '#9fb2ff', '#ffd3f1', '#a8f0ff', '#8890c4'][Math.floor(dado() * 5)]; g.fillRect(x + 3, y + 3, 36, 36); } },
  };
  function cara(c, aberta) {
    for (const s of [-1, 1]) olho(c, s * .34, .22, .8, .28);
    if (aberta) { esfera(c, BOCA, [0, -.27, .86], .4, [1.15, .8, .45]); esfera(c, LINGUA, [0, -.43, .98], .22, [1.2, .6, .5]); }
    else { const m = por(c, new T.TorusGeometry(.3, .055, 12, 40, Math.PI * .72), BOCA, [0, -.03, .98]); m.rotation.set(.22, 0, Math.PI * 1.14); }
  }
  function skin(id, aberta) {
    const c = cena(), pinta = PINTAR[id];
    const corpo = esfera(c, pinta ? mat('#ffffff', { map: textura(pinta), roughness: .3 }) : mat(id === 'rei' ? '#f0405a' : CORES[0]), [0, 0, 0], 1);
    if (pinta) corpo.rotation.set(.35, .4, .12);
    if (id === 'amarelo' || id === 'galaxia' || id === 'rei') cara(c, aberta);
    if (id === 'rei') { por(c, new T.CylinderGeometry(.36, .33, .16, 32, 1, true), OURO, [0, .84, .5]); for (let k = -2; k <= 2; k++) por(c, new T.ConeGeometry(.09, .24, 12), OURO, [k * .15, 1.01, .5 + (2 - Math.abs(k)) * .04]); }
    return c;
  }

  const imagens = {
    papoes: CORES.map((_, i) => [foto(papao(i, false)), foto(papao(i, true))]),
    espinhoso: foto(espinhoso(), 256),
    doces: CORES.map((h) => foto(doce(h), 64)),
  };
  imagens.skin = (id) => (id === 'amarelo' ? imagens.papoes[0] : [foto(skin(id, false)), foto(skin(id, true))]);
  return imagens;
}
