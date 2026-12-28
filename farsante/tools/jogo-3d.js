// Jogo de teste com um boneco em 3D: apanhar estrelas e fugir das bombas. Gera public/vendor/jogo-3d.js:
//   npm i three esbuild   (numa pasta à parte)
//   esbuild tools/jogo-3d.js --bundle --minify --format=esm --outfile=public/vendor/jogo-3d.js
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const ALTURA = 1.7, DURACAO = 45, VIDAS = 3;

function estrela() {
  const s = new THREE.Shape();
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.14 : 0.3; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03 });
  g.center();
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xffc21c, emissive: 0x7a4a00, metalness: 0.3, roughness: 0.3 }));
}

function bomba() {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 16), new THREE.MeshStandardMaterial({ color: 0x1b1b24, roughness: 0.35, metalness: 0.4 })));
  const pavio = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.18), new THREE.MeshStandardMaterial({ color: 0x8a6a3a }));
  pavio.position.y = 0.3;
  const chama = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff6a1f }));
  chama.position.y = 0.42;
  g.add(pavio, chama);
  return g;
}

export async function abrirJogo(dados, sair) {
  const caixa = document.createElement('div');
  caixa.id = 'jogo3d';
  caixa.innerHTML = `<canvas></canvas><div class="j-topo"><span class="j-pontos"></span><span class="j-tempo"></span><span class="j-vidas"></span></div>
    <button class="j-fechar" aria-label="Sair">✕</button><button class="j-virar">↻ Virar boneco</button>
    <div class="j-meio"><h2>Apanha as estrelas!</h2><p>Arrasta o dedo para os lados.<br>Foge das bombas.</p><button class="btn ouro j-comecar">Começar</button></div>`;
  document.body.append(caixa);
  const q = (s) => caixa.querySelector(s);

  const tela = q('canvas');
  const desenho = new THREE.WebGLRenderer({ canvas: tela, antialias: true, alpha: true });
  desenho.setPixelRatio(Math.min(2, devicePixelRatio));
  desenho.shadowMap.enabled = true;
  desenho.toneMapping = THREE.NeutralToneMapping;
  const cena = new THREE.Scene();
  cena.environment = new THREE.PMREMGenerator(desenho).fromScene(new RoomEnvironment(), 0.04).texture;
  cena.environmentIntensity = 0.55;
  const camara = new THREE.PerspectiveCamera(42, 1, 0.1, 60);
  const sol = new THREE.DirectionalLight(0xffffff, 1.3);
  sol.position.set(2, 6, 4); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -5, right: 5, top: 6, bottom: -2 });
  cena.add(sol);
  const chao = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 0.3, 64), new THREE.MeshStandardMaterial({ color: 0x4bbf6a, roughness: 0.9 }));
  chao.position.y = -0.15; chao.scale.z = 0.35; chao.receiveShadow = true;
  cena.add(chao);

  // o boneco: seja qual for o tamanho do ficheiro, fica com a mesma altura e os pés no chão
  let meiaLargura = 0.45;
  const gltf = await new GLTFLoader().parseAsync(dados, '');
  const modelo = gltf.scene;
  const caixaM = new THREE.Box3().setFromObject(modelo), tam = caixaM.getSize(new THREE.Vector3()), meio = caixaM.getCenter(new THREE.Vector3());
  const escala = ALTURA / (tam.y || 1);
  meiaLargura = (tam.x * escala) / 2;
  modelo.scale.multiplyScalar(escala);
  modelo.position.set(-meio.x * escala, -caixaM.min.y * escala, -meio.z * escala);
  modelo.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
  const frente = new THREE.Group(), boneco = new THREE.Group();
  frente.add(modelo); boneco.add(frente); cena.add(boneco);
  const animacao = gltf.animations.length ? new THREE.AnimationMixer(modelo) : null;
  animacao?.clipAction(gltf.animations[0]).play();

  let limite = 1.5, alvo = 0, aJogar = false, fim = false, pontos = 0, vidas = VIDAS, resta = DURACAO, espera = 0, salto = 0, tremer = 0;
  const coisas = [];
  const medir = () => {
    const w = caixa.clientWidth, h = caixa.clientHeight;
    desenho.setSize(w, h, false);
    camara.aspect = w / h;
    camara.position.set(0, 2.3, 7.2); camara.lookAt(0, 1.7, 0); camara.updateProjectionMatrix();
    limite = Math.max(0.6, Math.tan(THREE.MathUtils.degToRad(21)) * 7.2 * camara.aspect - Math.min(0.8, Math.max(0.45, meiaLargura)));
  };
  medir();
  addEventListener('resize', medir);

  const marcador = () => { q('.j-pontos').textContent = `⭐ ${pontos}`; q('.j-tempo').textContent = `⏱ ${Math.ceil(resta)}`; q('.j-vidas').textContent = '❤️'.repeat(vidas) || '💔'; };
  marcador();
  const limpar = () => { coisas.splice(0).forEach((c) => cena.remove(c)); };
  function comecar() {
    limpar(); pontos = 0; vidas = VIDAS; resta = DURACAO; espera = 0; fim = false; aJogar = true; alvo = 0;
    q('.j-meio').hidden = true; marcador();
  }
  function acabar() {
    aJogar = false; fim = true; limpar();
    let melhor = 0;
    try { melhor = Number(localStorage.getItem('jogatana.teste3d')) || 0; localStorage.setItem('jogatana.teste3d', Math.max(melhor, pontos)); } catch { /* modo privado */ }
    q('.j-meio h2').textContent = pontos > melhor ? 'Novo recorde!' : 'Fim!';
    q('.j-meio p').textContent = `Apanhaste ${pontos} ${pontos === 1 ? 'estrela' : 'estrelas'}.`;
    q('.j-comecar').textContent = 'Jogar outra vez';
    q('.j-meio').hidden = false;
  }

  const mover = (e) => { if (aJogar) alvo = ((e.clientX / caixa.clientWidth) * 2 - 1) * limite * 1.25; };
  tela.addEventListener('pointerdown', mover);
  tela.addEventListener('pointermove', mover);

  const relogio = new THREE.Clock();
  let t = 0;
  desenho.setAnimationLoop(() => {
    const dt = Math.min(0.05, relogio.getDelta());
    t += dt;
    animacao?.update(dt);
    const antes = boneco.position.x, x = THREE.MathUtils.clamp(alvo, -limite, limite);
    boneco.position.x += (x - antes) * Math.min(1, dt * 12);
    const passo = boneco.position.x - antes, aAndar = Math.min(1, Math.abs(passo) / (dt * 2 || 1));
    // sem esqueleto também parece vivo: saltita, inclina-se e vira-se para onde vai
    salto = Math.max(0, salto - dt * 4);
    boneco.position.y = Math.abs(Math.sin(t * 11)) * 0.14 * aAndar + Math.sin(salto * Math.PI) * 0.25 + (fim ? Math.abs(Math.sin(t * 5)) * 0.3 : 0);
    boneco.rotation.z += (THREE.MathUtils.clamp(-passo * 2.5, -0.25, 0.25) - boneco.rotation.z) * Math.min(1, dt * 10);
    boneco.rotation.y = fim ? boneco.rotation.y + dt * 3 : THREE.MathUtils.lerp(boneco.rotation.y % (Math.PI * 2), THREE.MathUtils.clamp(passo * 8, -0.9, 0.9), Math.min(1, dt * 10));
    const respirar = 1 + Math.sin(t * 3) * 0.012 - Math.sin(salto * Math.PI) * 0.06;
    boneco.scale.set(2 - respirar, respirar, 2 - respirar);

    if (aJogar) {
      resta -= dt; espera -= dt;
      const ritmo = 1 - resta / DURACAO;
      if (espera <= 0) {
        const ma = Math.random() < 0.22 + ritmo * 0.15, c = ma ? bomba() : estrela();
        c.userData = { ma, v: 2 + ritmo * 2 + Math.random() * 0.5 };
        c.position.set((Math.random() * 2 - 1) * limite, 5.2, 0);
        cena.add(c); coisas.push(c);
        espera = 0.75 - ritmo * 0.35;
      }
      for (let i = coisas.length - 1; i >= 0; i--) {
        const c = coisas[i];
        c.position.y -= c.userData.v * dt; c.rotation.y += dt * 3;
        const apanhou = c.position.y < ALTURA + 0.15 && c.position.y > 0.3 && Math.abs(c.position.x - boneco.position.x) < 0.55;
        if (apanhou) {
          if (c.userData.ma) { vidas--; tremer = 0.4; navigator.vibrate?.(120); } else { pontos++; salto = 1; navigator.vibrate?.(15); }
        }
        if (apanhou || c.position.y < -0.3) { cena.remove(c); coisas.splice(i, 1); }
      }
      marcador();
      if (vidas <= 0 || resta <= 0) { resta = Math.max(0, resta); marcador(); acabar(); }
    }
    tremer = Math.max(0, tremer - dt);
    camara.position.x = Math.sin(t * 60) * tremer * 0.25;
    desenho.render(cena, camara);
  });

  q('.j-comecar').addEventListener('click', comecar);
  q('.j-virar').addEventListener('click', () => { frente.rotation.y += Math.PI / 2; });
  q('.j-fechar').addEventListener('click', () => {
    desenho.setAnimationLoop(null); removeEventListener('resize', medir); desenho.dispose(); desenho.forceContextLoss(); caixa.remove(); sair?.();
  });
}
