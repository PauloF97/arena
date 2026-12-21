// Duelo em 3D (WebGL): arena, torres, guerreiros e maquinas de assalto modelados por codigo (low-poly com sombras).
import * as THREE from './vendor/three.module.min.js';
import { dsfx } from './duelo-sfx.js';
import { W, H, RIVER_Y, BRIDGES, CARDS, DEPLOY_SECS, rng } from './duelo-engine.js';

let ME = 0;   // equipa do jogador deste ecra (0 = em baixo). A equipa do jogador aparece sempre a azul.
export const setMe = (m) => { ME = m; };
export const TEAMC = [
  { main: 0x3a6fe0, light: 0x8fb3ff, dark: 0x1d3f91, css: '#3a6fe0', cssL: '#8fb3ff' },
  { main: 0xd8344a, light: 0xff8f9d, dark: 0x8f1c2c, css: '#d8344a', cssL: '#ff8f9d' },
];
const tc = (t) => TEAMC[t === ME ? 0 : 1];
const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (p) => p * p * (3 - 2 * p);
const W2 = W / 2, H2 = H / 2;
const wx = (x) => x - W2, wz = (y) => y - H2;               // tiles -> mundo 3D (z cresce para o lado do jogador)
const STEEL = 0xc9d2de, STEEL_D = 0x8b97a8, WOOD = 0x8a5a2b, WOOD_D = 0x5b3a18, GOLD = 0xf0c04a, SKIN = 0xf0c9a0, STONE = 0xcfc8b8;

const geos = new Map();
function geo(kind, ...a) {
  const k = kind + a.join(','); let g = geos.get(k); if (g) return g;
  g = kind === 'box' ? new THREE.BoxGeometry(...a) : kind === 'cyl' ? new THREE.CylinderGeometry(...a) : kind === 'cap' ? new THREE.CapsuleGeometry(a[0], a[1], 6, 14) : kind === 'sph' ? new THREE.SphereGeometry(a[0], a[1] || 22, a[2] || 16) : kind === 'cone' ? new THREE.ConeGeometry(...a) : kind === 'tor' ? new THREE.TorusGeometry(...a) : new THREE.PlaneGeometry(...a);
  geos.set(k, g); return g;
}
let share = true; const mats = new Map();
function material(color, o) {
  if (!share || o.alpha) return new THREE.MeshLambertMaterial({ color, emissive: o.emissive ?? 0x000000, transparent: !!o.alpha, opacity: o.alpha ?? 1 });
  const k = color + ':' + (o.emissive ?? 0); let m = mats.get(k); if (!m) { m = new THREE.MeshLambertMaterial({ color, emissive: o.emissive ?? 0x000000 }); mats.set(k, m); } return m;
}
function mesh(g, color, o = {}) {
  const m = new THREE.Mesh(g, material(color, o));
  m.castShadow = o.cast !== false; m.receiveShadow = !!o.recv; return m;
}
const box = (w, h, d, c, o) => mesh(geo('box', w, h, d), c, o);
const cap = (r, len, c, o) => mesh(geo('cap', r, len), c, o);
const cyl = (rt, rb, h, c, o, seg = 18) => mesh(geo('cyl', rt, rb, h, seg), c, o);
const sph = (r, c, o) => mesh(geo('sph', r), c, o);
const cone = (r, h, c, o, seg = 12) => mesh(geo('cone', r, h, seg), c, o);
function at(o, x, y, z) { o.position.set(x, y, z); return o; }
function pivot(x, y, z, ...kids) { const g = new THREE.Group(); g.position.set(x, y, z); kids.forEach((k) => g.add(k)); return g; }

// ---------- modelos ----------
// forward do modelo = +z. 'ud' guarda partes para animar.
function human(team, o) {
  const T = tc(team), S = o.scale || 1, root = new THREE.Group(), ud = { parts: {}, kind: 'human', opts: o };
  const armor = o.armor ?? STEEL, tunic = o.robe ? T.main : T.main;
  const body = new THREE.Group(); body.position.y = 0.58; root.add(body);
  // pernas
  const legCol = o.robe ? T.dark : 0x4a4a58, mkLeg = (x) => pivot(x, 0.58, 0, at(cap(0.075, 0.36, legCol), 0, -0.28, 0), (() => { const f = sph(0.1, 0x2b2b36); f.scale.set(0.95, 0.55, 1.5); return at(f, 0, -0.56, 0.05); })());
  const legL = mkLeg(-0.1), legR = mkLeg(0.1);
  root.add(legL, legR);
  // tronco
  if (o.robe) { body.add(at(cyl(0.2, 0.34, 0.85, T.main), 0, 0.12, 0)); body.add(at(cyl(0.21, 0.21, 0.07, 0x5a3b1d), 0, 0.18, 0)); }
  else { const ch = cyl(0.2, 0.17, 0.56, armor); ch.scale.z = 0.75; body.add(at(ch, 0, 0.3, 0)); const sk = cyl(0.19, 0.27, 0.3, T.main); sk.scale.z = 0.8; body.add(at(sk, 0, 0.0, 0)); const bt = cyl(0.19, 0.19, 0.06, 0x5a3b1d); bt.scale.z = 0.8; body.add(at(bt, 0, 0.14, 0)); body.add(at(box(0.07, 0.09, 0.02, GOLD), 0, 0.14, 0.15)); for (const sx of [-1, 1]) body.add(at(sph(0.1, armor), sx * 0.24, 0.52, 0)); }
  if (o.cape) { const c = at(box(0.42, 0.62, 0.05, T.dark), 0, 0.22, -0.17); c.rotation.x = 0.12; body.add(c); ud.parts.cape = c; }
  // cabeca
  const head = new THREE.Group(); head.position.set(0, 0.74, 0); body.add(head);
  head.add(sph(0.2, o.skin ?? SKIN));
  head.add(at(sph(0.035, 0x222222), -0.07, 0.02, 0.18)); head.add(at(sph(0.035, 0x222222), 0.07, 0.02, 0.18));
  const hm = o.helm;
  if (hm === 'helm' || hm === 'plume') {
    const h = mesh(new THREE.SphereGeometry(0.225, 14, 8, 0, TAU, 0, Math.PI * 0.58), armor); head.add(h); head.add(at(box(0.05, 0.22, 0.05, STEEL_D), 0, 0.0, 0.22));
    if (hm === 'plume') { const pl = at(cone(0.07, 0.4, T.main), 0, 0.3, -0.05); pl.rotation.x = -0.5; head.add(pl); ud.parts.plume = pl; }
  } else if (hm === 'cap') { head.add(mesh(new THREE.SphereGeometry(0.22, 14, 8, 0, TAU, 0, Math.PI * 0.5), T.main)); head.add(at(cyl(0.24, 0.24, 0.04, T.dark), 0, 0.04, 0)); }
  else if (hm === 'hood') { head.add(mesh(new THREE.SphereGeometry(0.235, 14, 10, 0, TAU, 0, Math.PI * 0.72), 0x3d6b3a)); head.add(at(cone(0.12, 0.2, 0x3d6b3a), 0, 0.12, -0.15)); }
  else if (hm === 'hat') { head.add(at(cyl(0.34, 0.34, 0.03, T.main), 0, 0.12, 0)); head.add(at(cone(0.2, 0.62, T.dark), 0, 0.42, 0)); head.add(at(sph(0.04, GOLD, { emissive: 0x553300 }), 0, 0.75, 0)); head.add(at(sph(0.14, 0xe8e8e8), 0, -0.1, 0.1)); }
  // bracos
  const mkArm = (side) => { const a = pivot(side * 0.29, 0.5, 0, at(cap(0.058, 0.3, armor), 0, -0.2, 0), at(sph(0.07, o.skin ?? SKIN), 0, -0.42, 0)); body.add(a); return a; };
  const armL = mkArm(-1), armR = mkArm(1); ud.parts.armL = armL; ud.parts.armR = armR; ud.parts.body = body; ud.parts.legL = legL; ud.parts.legR = legR; ud.parts.head = head;
  const W_ = o.weapon, hand = (a) => a.children[1];
  if (W_ === 'sword' || W_ === 'greatsword') {
    const big = W_ === 'greatsword' ? 1.5 : 1, w = new THREE.Group(); w.position.set(0, -0.42, 0.04);
    w.add(at(box(0.07 * big, 0.78 * big, 0.025, STEEL), 0, 0.4 * big, 0)); w.add(at(box(0.2, 0.05, 0.06, GOLD), 0, 0.02, 0)); w.add(at(cyl(0.03, 0.03, 0.16, WOOD_D), 0, -0.08, 0));
    w.rotation.x = Math.PI / 2; armR.add(w); ud.parts.weapon = w;
  } else if (W_ === 'spear') {
    const w = new THREE.Group(); w.position.set(0, -0.42, 0.1); w.add(at(cyl(0.02, 0.02, 1.7, WOOD), 0, 0.1, 0)); w.add(at(cone(0.055, 0.22, STEEL), 0, 1.06, 0)); w.rotation.x = Math.PI / 2 - 0.15; armR.add(w); ud.parts.weapon = w;
  } else if (W_ === 'bow') {
    const bow = new THREE.Group(); bow.add(mesh(new THREE.TorusGeometry(0.34, 0.025, 6, 16, Math.PI), WOOD)); bow.rotation.set(0, Math.PI / 2, 0); bow.position.set(0, -0.42, 0.1); armL.add(bow); ud.parts.weapon = bow;
    const str = at(box(0.01, 0.68, 0.01, 0xeeeeee), 0, -0.42, 0.1); armL.add(str);
  } else if (W_ === 'staff') {
    const w = new THREE.Group(); w.position.set(0, -0.42, 0); w.add(at(cyl(0.025, 0.03, 1.5, WOOD), 0, 0.2, 0)); const orb = at(sph(0.1, 0xd9a8ff, { emissive: 0x9b5bff }), 0, 1.0, 0); w.add(orb); armR.add(w); ud.parts.orb = orb; ud.parts.weapon = w;
  }
  if (o.shield) {
    const s = new THREE.Group(); s.position.set(-0.08, -0.25, 0.06);
    if (o.shield === 'round') { const d = cyl(0.26, 0.26, 0.05, T.main); d.rotation.z = Math.PI / 2; s.add(d); const b = cyl(0.08, 0.08, 0.07, GOLD); b.rotation.z = Math.PI / 2; s.add(b); const rim = mesh(new THREE.TorusGeometry(0.26, 0.025, 6, 18), STEEL_D); rim.rotation.y = Math.PI / 2; s.add(rim); }
    else { const k = box(0.06, 0.55, 0.36, T.main); s.add(k); s.add(at(box(0.075, 0.45, 0.07, T.light), 0, 0, 0)); }
    armL.add(s); ud.parts.shield = s;
  }
  root.scale.setScalar(S); root.userData = ud; ud.h = 1.75 * S; return root;
}

function wheel(r, w) { const g = new THREE.Group(); const t = cyl(r, r, w, 0x4a2f14, {}, 14); t.rotation.z = Math.PI / 2; g.add(t); for (let i = 0; i < 3; i++) { const s = box(w * 1.1, r * 1.9, 0.04, 0x8a5a2b); s.rotation.x = (i * Math.PI) / 3; g.add(s); } return g; }
function ram(team) {
  const T = tc(team), root = new THREE.Group(), ud = { kind: 'ram', parts: {}, h: 1.9 };
  root.add(at(box(1.15, 0.18, 2.3, WOOD_D), 0, 0.42, 0));
  const wh = []; for (const [x, z] of [[-0.6, -0.8], [0.6, -0.8], [-0.6, 0.8], [0.6, 0.8]]) { const w = wheel(0.3, 0.14); w.position.set(x, 0.3, z); root.add(w); wh.push(w); } ud.parts.wheels = wh;
  const roofL = at(box(0.8, 0.08, 2.1, T.main), -0.4, 1.38, 0); roofL.rotation.z = 0.7; const roofR = at(box(0.8, 0.08, 2.1, T.light), 0.4, 1.38, 0); roofR.rotation.z = -0.7; root.add(roofL, roofR);
  for (const [x, z] of [[-0.5, -0.9], [0.5, -0.9], [-0.5, 0.9], [0.5, 0.9]]) root.add(at(box(0.08, 0.9, 0.08, WOOD), x, 0.95, z));
  const log = new THREE.Group(); log.position.set(0, 0.85, 0.1); const lg = cyl(0.2, 0.2, 2.5, WOOD, {}, 10); lg.rotation.x = Math.PI / 2; log.add(lg); const hd = cyl(0.26, 0.2, 0.4, STEEL_D, {}, 10); hd.rotation.x = Math.PI / 2; hd.position.z = 1.35; log.add(hd); log.add(at(cone(0.18, 0.3, STEEL, {}, 10), 0, 0, 1.65).rotateX(Math.PI / 2));
  root.add(log); ud.parts.log = log; root.userData = ud; return root;
}
function catapult(team) {
  const T = tc(team), root = new THREE.Group(), ud = { kind: 'catapult', parts: {}, h: 2.3 };
  root.add(at(box(1.3, 0.16, 1.9, WOOD_D), 0, 0.5, 0)); root.add(at(box(0.9, 0.12, 1.5, WOOD), 0, 0.62, 0));
  const wh = []; for (const [x, z] of [[-0.75, -0.7], [0.75, -0.7], [-0.75, 0.7], [0.75, 0.7]]) { const w = wheel(0.34, 0.16); w.position.set(x, 0.34, z); root.add(w); wh.push(w); } ud.parts.wheels = wh;
  for (const x of [-0.35, 0.35]) { const p = at(box(0.1, 1.1, 0.12, WOOD_D), x, 1.1, 0.05); root.add(p); }
  const arm = new THREE.Group(); arm.position.set(0, 1.5, 0.05);
  arm.add(at(box(0.14, 0.14, 2.3, WOOD), 0, 0, -0.35)); const bucket = at(cyl(0.3, 0.2, 0.22, 0x6b4a2a, {}, 10), 0, 0.08, 0.82); arm.add(bucket);
  const rock = at(sph(0.25, 0x8d867a), 0, 0.3, 0.82); arm.add(rock); ud.parts.rock = rock; arm.add(at(box(0.3, 0.3, 0.3, 0x555555), 0, -0.05, -1.35)); root.add(arm); ud.parts.arm = arm;
  root.add(at(cyl(0.02, 0.02, 1.2, WOOD_D), 0.55, 1.4, -0.8)); const flag = at(box(0.5, 0.3, 0.03, T.main), 0.82, 1.85, -0.8); root.add(flag); ud.parts.flag = flag;
  root.userData = ud; return root;
}
function balloon(team) {
  const T = tc(team), root = new THREE.Group(), ud = { kind: 'balloon', parts: {}, h: 4 };
  const g = new THREE.SphereGeometry(0.9, 18, 14), col = new Float32Array(g.attributes.position.count * 3), pos = g.attributes.position, c1 = new THREE.Color(T.main), c2 = new THREE.Color(T.light);
  for (let i = 0; i < pos.count; i++) { const a = Math.atan2(pos.getX(i), pos.getZ(i)), c = Math.floor(((a + Math.PI) / TAU) * 10) % 2 ? c1 : c2; col.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const env = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); env.scale.set(1, 1.2, 1); env.position.y = 2.7; env.castShadow = true; root.add(env);
  root.add(at(box(0.5, 0.36, 0.5, WOOD), 0, 1.0, 0)); for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) { const r = cyl(0.012, 0.012, 1.0, WOOD_D, {}, 4); r.position.set(x * 1.3, 1.55, z * 1.3); r.rotation.set(z * 0.5, 0, -x * 0.5); root.add(r); }
  const fl = at(cone(0.1, 0.38, 0xffb347, { emissive: 0xff6a00 }), 0, 1.85, 0); fl.castShadow = false; root.add(fl); ud.parts.flame = fl;
  const bomb = at(sph(0.17, 0x2a2a30), 0, 0.9, 0); bomb.visible = false; root.add(bomb); ud.parts.bomb = bomb;
  root.add(at(sph(0.1, SKIN), 0, 1.25, 0)); root.userData = ud; return root;
}
function dragon(team) {
  const T = tc(team), root = new THREE.Group(), ud = { kind: 'dragon', parts: {}, h: 3 };
  const g = new THREE.Group(); root.add(g); ud.parts.g = g;
  const bodyM = sph(0.5, T.main); bodyM.scale.set(0.85, 0.8, 1.5); g.add(bodyM); const belly = sph(0.4, 0xf3d8a4); belly.scale.set(0.8, 0.7, 1.4); belly.position.set(0, -0.1, 0.05); g.add(belly);
  const neck = at(cyl(0.16, 0.24, 0.7, T.main), 0, 0.28, 0.78); neck.rotation.x = 0.7; g.add(neck);
  const head = new THREE.Group(); head.position.set(0, 0.5, 1.15); head.add(sph(0.26, T.main)); head.add(at(box(0.2, 0.14, 0.3, T.main), 0, -0.05, 0.22)); head.add(at(cone(0.06, 0.28, 0xf3d8a4), -0.14, 0.26, -0.05)); head.add(at(cone(0.06, 0.28, 0xf3d8a4), 0.14, 0.26, -0.05)); head.add(at(sph(0.05, 0xfff6a0, { emissive: 0xffee55 }), -0.12, 0.08, 0.18)); head.add(at(sph(0.05, 0xfff6a0, { emissive: 0xffee55 }), 0.12, 0.08, 0.18)); g.add(head); ud.parts.head = head;
  const tail = new THREE.Group(); tail.position.set(0, 0, -0.7); let p = tail; for (let i = 0; i < 3; i++) { const s = at(cone(0.2 - i * 0.05, 0.5, T.main, {}, 8), 0, 0, -0.25); s.rotation.x = -Math.PI / 2; const gr = new THREE.Group(); gr.position.z = -0.45; gr.add(s); p.add(gr); p = gr; } g.add(tail); ud.parts.tail = tail;
  const wingGeo = new THREE.BufferGeometry(); wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, 1.8, 0.25, 0.1, 1.5, 0, -0.6, 0.7, 0, -0.55, 0, 0, -0.3, 1.8, 0.25, 0.1], 3)); wingGeo.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4]); wingGeo.computeVertexNormals();
  const wm = (s) => { const w = new THREE.Mesh(wingGeo, new THREE.MeshLambertMaterial({ color: T.dark, side: THREE.DoubleSide })); w.castShadow = true; const pv = new THREE.Group(); pv.position.set(s * 0.3, 0.35, 0.1); w.scale.x = s; pv.add(w); g.add(pv); return pv; };
  ud.parts.wingL = wm(-1); ud.parts.wingR = wm(1);
  root.userData = ud; return root;
}
function golem(team) {
  const T = tc(team), root = new THREE.Group(), ud = { kind: 'golem', parts: {}, h: 3.4 }, st = 0x9a958a, st2 = 0xb3aea2;
  const body = new THREE.Group(); body.position.y = 1.0; root.add(body); ud.parts.body = body;
  const legL = pivot(-0.4, 1.0, 0, at(box(0.5, 1.0, 0.5, 0x7a766d), 0, -0.5, 0)), legR = pivot(0.4, 1.0, 0, at(box(0.5, 1.0, 0.5, 0x7a766d), 0, -0.5, 0)); root.add(legL, legR); ud.parts.legL = legL; ud.parts.legR = legR;
  body.add(at(box(1.5, 1.3, 1.0, st), 0, 0.65, 0)); body.add(at(box(1.1, 0.8, 0.1, st2), 0, 0.7, 0.52)); body.add(at(box(1.55, 0.2, 1.05, T.main), 0, 0.15, 0));
  const head = at(box(0.7, 0.62, 0.62, 0xa39e92), 0, 1.6, 0.05); body.add(head); head.add(at(box(0.16, 0.1, 0.05, 0x7dff9a, { emissive: 0x39ff6b }), -0.17, 0.06, 0.32)); head.add(at(box(0.16, 0.1, 0.05, 0x7dff9a, { emissive: 0x39ff6b }), 0.17, 0.06, 0.32));
  const mkArm = (s) => { const a = pivot(s * 0.98, 1.2, 0, at(box(0.45, 1.05, 0.45, 0x8a857a), 0, -0.5, 0), at(box(0.6, 0.55, 0.6, 0x767168), 0, -1.1, 0)); body.add(a); return a; };
  ud.parts.armL = mkArm(-1); ud.parts.armR = mkArm(1); root.userData = ud; return root;
}
function cannon(team) {
  const T = tc(team), root = new THREE.Group(), ud = { kind: 'cannon', parts: {}, h: 1.6 };
  root.add(at(cyl(1.0, 1.15, 0.3, 0x8d867a), 0, 0.15, 0)); root.add(at(box(1.3, 0.35, 1.5, WOOD_D), 0, 0.5, 0));
  for (const x of [-0.7, 0.7]) { const w = wheel(0.42, 0.18); w.position.set(x, 0.55, 0); root.add(w); }
  const barrel = new THREE.Group(); barrel.position.set(0, 0.95, -0.1);
  const b = cyl(0.3, 0.38, 1.5, 0x2e3340, {}, 16); b.rotation.x = Math.PI / 2; barrel.add(b); const m = cyl(0.42, 0.42, 0.2, GOLD, { emissive: 0x332200 }, 16); m.rotation.x = Math.PI / 2; m.position.z = 0.75; barrel.add(m);
  const br = cyl(0.4, 0.4, 0.12, T.main, {}, 16); br.rotation.x = Math.PI / 2; br.position.z = -0.4; barrel.add(br); barrel.rotation.x = -0.12; root.add(barrel); ud.parts.barrel = barrel;
  root.add(at(cyl(0.02, 0.02, 1.1, WOOD_D, {}, 5), -0.9, 1.15, -0.5)); const fl = at(box(0.5, 0.3, 0.03, T.main), -0.65, 1.55, -0.5); root.add(fl); ud.parts.flag = fl;
  root.userData = ud; return root;
}
function xbow(team) {
  const T = tc(team), root = new THREE.Group(), ud = { kind: 'xbow', parts: {}, h: 3.0 };
  root.add(at(cyl(1.0, 1.2, 0.3, 0x8d867a), 0, 0.15, 0));
  root.add(at(cyl(0.7, 0.9, 1.7, STONE, {}, 14), 0, 1.15, 0)); root.add(at(cyl(0.95, 0.95, 0.18, T.main, {}, 14), 0, 2.05, 0));
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; const c = box(0.28, 0.3, 0.2, 0xcfc8b8); c.position.set(Math.cos(a) * 0.82, 2.3, Math.sin(a) * 0.82); c.rotation.y = -a; root.add(c); }
  const bow = new THREE.Group(); bow.position.set(0, 2.55, 0);
  bow.add(at(box(0.18, 0.18, 1.5, WOOD), 0, 0, 0.1)); const arm = mesh(new THREE.TorusGeometry(0.75, 0.05, 6, 16, Math.PI), WOOD_D); arm.rotation.set(0, 0, 0); arm.rotation.y = Math.PI / 2; arm.rotation.z = Math.PI / 2; arm.position.z = 0.45; bow.add(arm);
  bow.add(at(box(0.04, 0.04, 1.5, 0xeeeeee), 0, 0, 0.45).rotateY(Math.PI / 2)); const bolt = at(cyl(0.03, 0.03, 1.2, 0xf1e2b8, {}, 4), 0, 0.12, 0.2); bolt.rotation.x = Math.PI / 2; bow.add(bolt); ud.parts.bolt = bolt;
  root.add(bow); ud.parts.bow = bow;
  root.userData = ud; return root;
}
const FACT = {
  esqueletos: (t) => human(t, { weapon: 'sword', scale: 0.72, armor: 0xe6e0c8, skin: 0xe6e0c8 }),
  berserkers: (t) => human(t, { weapon: 'sword', helm: 'helm', scale: 0.95, armor: 0x8a5a2b }),
  besteiro: (t) => human(t, { weapon: 'bow', helm: 'cap', scale: 0.9, armor: 0x6b7a8f }),
  canhao: cannon, besta: xbow,
  lanceiros: (t) => human(t, { weapon: 'spear', shield: 'round', helm: 'cap', scale: 0.78, armor: 0xa8b2c0 }),
  espadachim: (t) => human(t, { weapon: 'sword', helm: 'helm', scale: 0.95, cape: true }),
  arqueiros: (t) => human(t, { weapon: 'bow', helm: 'hood', scale: 0.82, armor: 0x7a8f5a }),
  cavaleiro: (t) => human(t, { weapon: 'greatsword', shield: 'kite', helm: 'plume', scale: 1.25, cape: true, armor: 0xaab4c4 }),
  mago: (t) => human(t, { weapon: 'staff', helm: 'hat', robe: true, scale: 0.95 }),
  ariete: ram, catapulta: catapult, balao: balloon, dragao: dragon, golem,
};
export const model = (id, team) => FACT[id](team);

// animacao de um modelo: ph = fase da marcha, atk = progresso do golpe (-1 se nao ataca), mv = a andar, t = tempo
function animate(root, o) {
  const ud = root.userData, p = ud.parts, sw = Math.sin(o.ph * TAU), a = o.atk, k = a >= 0 ? a : 0;
  const wind = a >= 0 ? (k < 0.44 ? ease(k / 0.44) : 0) : 0, hit = a >= 0 ? (k < 0.44 ? 0 : k < 0.72 ? ease((k - 0.44) / 0.28) : 1 - ease((k - 0.72) / 0.28)) : 0;
  root.position.z = a >= 0 ? hit * 0.45 - wind * 0.2 : 0;
  root.rotation.x = a >= 0 ? -hit * 0.08 : 0;
  if (ud.kind === 'human') {
    const op = ud.opts, mv = o.mv ? 1 : 0, W_ = op.weapon;
    p.legL.rotation.x = sw * 0.95 * mv; p.legR.rotation.x = -sw * 0.95 * mv;
    p.body.position.y = 0.58 + (mv ? Math.abs(sw) * 0.09 : Math.sin(o.t * 2.5 + o.id) * 0.018);
    p.body.rotation.z = mv ? sw * 0.09 : Math.sin(o.t * 1.7 + o.id) * 0.02;
    p.body.rotation.x = mv ? 0.16 : 0; p.head.rotation.x = mv ? -0.1 + Math.abs(sw) * 0.05 : Math.sin(o.t * 1.3 + o.id) * 0.04; p.head.rotation.z = mv ? -sw * 0.05 : 0;
    p.armL.rotation.x = -sw * 0.9 * mv; p.armR.rotation.x = sw * 0.9 * mv; p.armL.rotation.z = 0; p.armR.rotation.z = 0;
    if (p.shield) p.shield.rotation.x = 0;
    if (a >= 0) {
      if (W_ === 'sword' || W_ === 'greatsword') { p.armR.rotation.x = -2.5 * wind + 1.0 * hit - 0.3 * (1 - wind) * 0; p.armR.rotation.z = -0.2 * wind; p.body.rotation.y = -0.45 * wind + 0.6 * hit; p.armL.rotation.x = -0.6 * wind; }
      else if (W_ === 'spear') { p.armR.rotation.x = -1.2 - 0.4 * wind + 0.3 * hit; p.weapon.position.z = 0.1 + (hit - wind * 0.4) * 0.6; p.body.rotation.x = 0.18 * hit; }
      else if (W_ === 'bow') { p.armL.rotation.x = -1.45; p.armR.rotation.x = -1.2 - 0.3 * wind + 0.6 * hit; p.body.rotation.y = -0.2 * wind; }
      else if (W_ === 'staff') { p.armR.rotation.x = -1.8 * wind + 0.7 * hit; if (p.orb) p.orb.scale.setScalar(1 + wind * 1.4 - hit * 0.6); p.body.rotation.x = -0.1 * wind + 0.15 * hit; }
    } else { p.body.rotation.y = 0; if (p.orb) p.orb.scale.setScalar(1 + Math.sin(o.t * 5 + o.id) * 0.15); if (W_ === 'spear') p.weapon.position.z = 0.1; }
    if (p.plume) p.plume.rotation.x = -0.5 + sw * 0.15 * mv;
    if (p.cape) p.cape.rotation.x = 0.12 + (mv ? Math.abs(sw) * 0.18 : 0);
  } else if (ud.kind === 'cannon') {
    p.barrel.position.z = -0.1 - (a >= 0 ? (k < 0.5 ? hit * 0.5 : (1 - hit) * 0.5 * 0) : 0) ; p.barrel.rotation.x = a >= 0 ? -0.12 + hit * 0.15 : -0.12; p.flag.rotation.y = Math.sin(o.t * 4 + o.id) * 0.3;
  } else if (ud.kind === 'xbow') {
    p.bow.position.z = a >= 0 ? -hit * 0.25 : 0; p.bolt.visible = !(a >= 0 && k > 0.44 && k < 0.8);
  } else if (ud.kind === 'ram') {
    p.wheels.forEach((w) => { w.rotation.x = o.ph * TAU * 1.4; });
    p.log.position.z = 0.1 + (a >= 0 ? (-wind * 0.45 + hit * 1.0) : 0); p.log.position.y = 0.85 + (o.mv ? Math.abs(sw) * 0.03 : 0);
    root.rotation.z = o.mv ? Math.sin(o.ph * TAU * 2) * 0.012 : 0;
  } else if (ud.kind === 'catapult') {
    p.wheels.forEach((w) => { w.rotation.x = o.ph * TAU * 1.4; });
    const aa = a >= 0 ? (k < 0.44 ? -0.9 * wind : -0.9 + 2.5 * hit - (k >= 0.72 ? 0.2 : 0)) : 0.1;
    p.arm.rotation.x = a >= 0 ? (k < 0.44 ? 0.9 * wind : 0.9 - 2.2 * hit) : 0;
    p.rock.visible = a < 0 || k < 0.5; p.flag.rotation.y = Math.sin(o.t * 4 + o.id) * 0.3;
  } else if (ud.kind === 'balloon') {
    root.position.y += 0;
    p.flame.scale.set(1, 0.8 + Math.abs(Math.sin(o.t * 14 + o.id)) * 0.5, 1);
    if (a >= 0 && k > 0.2 && k < 0.7) { p.bomb.visible = true; p.bomb.position.y = 0.9 - ((k - 0.2) / 0.5) * 2.2; } else p.bomb.visible = false;
  } else if (ud.kind === 'dragon') {
    const f = Math.sin(o.t * 7 + o.id);
    p.wingL.rotation.z = 0.5 + f * 0.7; p.wingR.rotation.z = -0.5 - f * 0.7; p.tail.rotation.y = Math.sin(o.t * 3 + o.id) * 0.4;
    p.head.rotation.x = a >= 0 ? -0.5 * wind + 0.3 * hit : 0; p.g.rotation.x = Math.sin(o.t * 3.5 + o.id) * 0.04;
  } else if (ud.kind === 'golem') {
    const mv = o.mv ? 1 : 0;
    p.legL.rotation.x = sw * 0.45 * mv; p.legR.rotation.x = -sw * 0.45 * mv; p.body.position.y = 1.0 + (mv ? Math.abs(sw) * 0.06 : Math.sin(o.t * 1.8 + o.id) * 0.02);
    p.body.rotation.z = mv ? sw * 0.05 : 0;
    const up = a >= 0 ? -2.7 * wind + 2.4 * hit : -sw * 0.35 * mv; p.armL.rotation.x = up; p.armR.rotation.x = up;
    p.body.rotation.x = a >= 0 ? -0.15 * wind + 0.25 * hit : 0;
  }
}

// ---------- torres ----------
function makeTower(team, kind) {
  share = false;
  try { return makeTower_(team, kind); } finally { share = true; }
}
function makeTower_(team, kind) {
  const T = tc(team), K = kind === 'king', root = new THREE.Group(), ud = { mats: [], K }, R = K ? 1.45 : 1.15, bodyH = K ? 3.2 : 2.6;
  const st = (c, o) => { const m = mesh(...[]); return m; };
  const base = cyl(R + 0.25, R + 0.35, 0.35, 0x9d968a); base.position.y = 0.17; base.receiveShadow = true; root.add(base);
  const body = cyl(R * 0.85, R, bodyH, STONE, {}, 16); body.position.y = 0.35 + bodyH / 2; body.receiveShadow = true; root.add(body); ud.body = body;
  for (let i = 1; i <= 3; i++) root.add(at(cyl(R * (1.0 - i * 0.04) + 0.015, R * (1.0 - i * 0.04) + 0.015, 0.05, 0x8d867a, {}, 16), 0, 0.35 + bodyH * i / 4, 0));
  const topY = 0.35 + bodyH;
  root.add(at(cyl(R * 0.98, R * 0.9, 0.3, 0xdcd5c5, {}, 16), 0, topY + 0.1, 0));
  const n = K ? 10 : 8; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, m = box(0.38, 0.42, 0.3, 0xcfc8b8); m.position.set(Math.cos(a) * R * 0.95, topY + 0.4, Math.sin(a) * R * 0.95); m.rotation.y = -a; root.add(m); }
  const roof = cone(R * 0.88, K ? 1.5 : 1.25, T.main, {}, 16); roof.position.y = topY + 0.35 + (K ? 0.75 : 0.62); root.add(roof); ud.roof = roof;
  const roof2 = cone(R * 0.9, K ? 1.5 : 1.25, T.light, { alpha: 0.0001 }, 16); roof2.visible = false;
  const band = cyl(R * 0.9, R * 0.9, 0.12, T.dark, {}, 16); band.position.y = topY + 0.42; root.add(band);
  // porta e fendas
  root.add(at(box(0.55, 0.9, 0.2, 0x3a2a18), 0, 0.8, R * 0.9)); root.add(at(box(0.6, 0.1, 0.22, 0x5a3b1d), 0, 1.28, R * 0.9));
  for (let i = 0; i < 3; i++) { const a = (-0.6 + i * 0.6) + Math.PI / 2 * 0 + 0.0; const sl = box(0.12, 0.38, 0.1, 0x2a2018); sl.position.set(Math.sin(a) * R * 0.88, 1.9 + (i === 1 ? 0.3 : 0), Math.cos(a) * R * 0.88); sl.rotation.y = a; root.add(sl); }
  if (K) {
    const crown = new THREE.Group(); crown.position.y = topY + 0.35 + 1.5 + 0.15; crown.add(at(cyl(0.42, 0.34, 0.3, GOLD, { emissive: 0x553300 }, 8), 0, 0, 0)); for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU, c = cone(0.1, 0.34, GOLD, { emissive: 0x553300 }, 6); c.position.set(Math.cos(a) * 0.32, 0.3, Math.sin(a) * 0.32); crown.add(c); crown.add(at(sph(0.06, 0xff3355, { emissive: 0x880011 }), Math.cos(a) * 0.32, 0.5, Math.sin(a) * 0.32)); }
    root.add(crown); ud.crown = crown;
    root.add(at(cyl(R + 0.02, R + 0.02, 0.12, GOLD, { emissive: 0x332200 }, 16), 0, 0.35 + bodyH * 0.55, 0));
  }
  // bandeira
  const fy = topY + 0.35 + (K ? 1.5 : 1.25);
  root.add(at(cyl(0.025, 0.025, 1.0, WOOD_D, {}, 5), 0, fy + 0.45, 0));
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.42, 6, 1), new THREE.MeshLambertMaterial({ color: T.light, side: THREE.DoubleSide })); flag.position.set(0.38, fy + 0.8, 0); root.add(flag); ud.flag = flag; ud.flagBase = flag.geometry.attributes.position.array.slice();
  ud.top = topY + (K ? 2.9 : 1.9); ud.R = R; root.userData = ud;
  root.traverse((o) => { if (o.isMesh) { o.castShadow = true; ud.mats.push(o.material); } });
  return root;
}
function rubble(R) {
  const g = new THREE.Group(), r = rng(Math.floor(R * 1000));
  const sc = cyl(R * 1.5, R * 1.5, 0.03, 0x251a10, { cast: false }, 18); sc.position.y = 0.02; g.add(sc);
  for (let i = 0; i < 9; i++) { const b = box(0.3 + r() * 0.45, 0.2 + r() * 0.3, 0.3 + r() * 0.4, [0x8d867a, 0x6d675d, 0xa39c8f][i % 3]); b.position.set((r() - 0.5) * R * 2, 0.15, (r() - 0.5) * R * 1.6); b.rotation.set(r() * 0.7, r() * 3, r() * 0.7); g.add(b); }
  return g;
}

// ---------- cenario ----------
function paintGround() {
  const GW = W + 12, GH = H + 12, ppt = 52, c = document.createElement('canvas'); c.width = GW * ppt; c.height = GH * ppt;
  const g = c.getContext('2d'), X = (x) => (x + 6) * ppt, Y = (y) => (y + 6) * ppt, r = rng(77);
  const gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#2f7f46'); gr.addColorStop(0.5, '#3ea05a'); gr.addColorStop(1, '#2f7f46'); g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
  for (let y = -6; y < H + 6; y++) for (let x = -6; x < W + 6; x++) if ((x + y) % 2 === 0) { g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(X(x), Y(y), ppt, ppt); }
  for (const bx of BRIDGES) for (const [y0, y1] of [[RIVER_Y + 1.6, 26.8], [5.2, RIVER_Y - 1.6]]) {
    const grd = g.createLinearGradient(0, Y(y0), 0, Y(y1)); grd.addColorStop(0, '#cfa96c'); grd.addColorStop(1, '#b58c52'); g.fillStyle = grd;
    g.beginPath(); g.roundRect(X(bx - 1.5), Y(y0), 3 * ppt, (y1 - y0) * ppt, 0.7 * ppt); g.fill(); g.strokeStyle = 'rgba(90,60,20,.4)'; g.lineWidth = 3; g.stroke();
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(90,60,25,.18)'; g.beginPath(); g.arc(X(bx - 1.3 + r() * 2.6), Y(y0 + r() * (y1 - y0)), 2 + r() * 3, 0, TAU); g.fill(); }
  }
  for (let i = 0; i < 420; i++) {
    const x = -6 + r() * GW, y = -6 + r() * GH, k = r(); if (Math.abs(y - RIVER_Y) < 1.6) continue;
    g.save(); g.translate(X(x), Y(y));
    if (k < 0.55) { g.strokeStyle = 'rgba(20,80,35,.6)'; g.lineWidth = 2; for (let j = -1; j <= 1; j++) { g.beginPath(); g.moveTo(j * 4, 0); g.lineTo(j * 6, -9); g.stroke(); } }
    else if (k < 0.85) { g.fillStyle = ['#ffe27a', '#ff9fc2', '#ffffff', '#c9a8ff'][Math.floor(r() * 4)]; g.beginPath(); g.arc(0, 0, 3, 0, TAU); g.fill(); g.fillStyle = '#ffd35a'; g.beginPath(); g.arc(0, 0, 1.2, 0, TAU); g.fill(); }
    else { g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(0, 3, 7, 3, 0, 0, TAU); g.fill(); g.fillStyle = '#9aa39d'; g.beginPath(); g.ellipse(0, 0, 6, 4, 0, 0, TAU); g.fill(); }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function waterTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, '#3aa6ea'); gr.addColorStop(0.5, '#2a86d0'); gr.addColorStop(1, '#2272b8'); g.fillStyle = gr; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = 'rgba(255,255,255,.28)'; g.lineWidth = 3;
  for (let k = 0; k < 5; k++) { g.beginPath(); for (let i = 0; i <= 64; i++) { const x = (i / 64) * 512, y = 14 + k * 24 + Math.sin(i * 0.6 + k * 2) * 5; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.repeat.set(4, 1); return t;
}

const PART_VS = 'attribute float size; attribute float alpha; attribute vec3 color; varying float vA; varying vec3 vC; uniform float scale; void main(){ vA=alpha; vC=color; vec4 mv=modelViewMatrix*vec4(position,1.0); gl_PointSize=size*scale/-mv.z; gl_Position=projectionMatrix*mv; }';
const PART_FS = 'varying float vA; varying vec3 vC; void main(){ float d=length(gl_PointCoord-0.5); if(d>0.5) discard; float a=smoothstep(0.5,0.15,d)*vA; gl_FragColor=vec4(vC,a); }';
const NP = 520, VS = 1.5;   // VS: aumento visual das personagens (so aspeto, nao afeta o jogo)

export class Renderer {
  constructor(canvas, overlay) {
    this.cv = canvas; this.ov = overlay; this.sfx = null; this.drag = null;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: (window.devicePixelRatio || 1) < 2, powerPreference: 'high-performance' });
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.outputColorSpace = THREE.SRGBColorSpace; r.setClearColor(0x1d4a2b);
    const sc = this.scene = new THREE.Scene(); sc.fog = new THREE.Fog(0x2d7a45, 70, 140);
    this.cam = new THREE.PerspectiveCamera(34, 1, 1, 200);
    sc.add(new THREE.HemisphereLight(0xd7ecff, 0x3a6b3a, 0.95));
    const sun = this.sun = new THREE.DirectionalLight(0xfff1d2, 1.55); sun.position.set(-10, 26, 14); sun.castShadow = true;
    sun.shadow.mapSize.set(1536, 1536); const sh = sun.shadow.camera; sh.left = -14; sh.right = 14; sh.top = 21; sh.bottom = -21; sh.near = 5; sh.far = 70; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03;
    sc.add(sun); sc.add(sun.target); sun.shadow.autoUpdate = false;
    // chao e rio
    const far = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), new THREE.MeshLambertMaterial({ color: 0x2f7f46 })); far.rotation.x = -Math.PI / 2; far.position.y = -0.02; sc.add(far);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(W + 12, H + 12), new THREE.MeshLambertMaterial({ map: paintGround() })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; sc.add(ground);
    this.water = waterTexture(); const river = new THREE.Mesh(new THREE.PlaneGeometry(W + 12, 2.3), new THREE.MeshLambertMaterial({ map: this.water, emissive: 0x0a3a66 })); river.rotation.x = -Math.PI / 2; river.position.y = 0.04; river.receiveShadow = true; sc.add(river);
    for (const z of [-1.2, 1.2]) { const bank = box(W + 12, 0.14, 0.34, 0xbfae8a, { cast: false }); bank.position.set(0, 0.05, z); sc.add(bank); }
    for (const bx of BRIDGES) sc.add(this.bridge(bx));
    this.decor();
    // torres
    this.towerObj = []; this.rub = [];
    this.labels = [];
    this.parts = this.makeParticles(); this.rings = []; this.ents = new Map(); this.projs = new Map(); this.fx = []; this.dying = []; this.floats = [];
    this.shake = 0; this.t0 = performance.now(); this.camBase = new THREE.Vector3(); this.ray = new THREE.Raycaster(); this.gp = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    this.zone = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true, opacity: 0.18, depthWrite: false })); this.zone.rotation.x = -Math.PI / 2; this.zone.position.y = 0.06; this.zone.visible = false; sc.add(this.zone);
    this.zone2 = [0, 1].map(() => { const m = this.zone.clone(); m.material = this.zone.material.clone(); m.material.color.set(0xffd35a); m.visible = false; sc.add(m); return m; });
    this.ghost = null; this.ghostId = null; this.mark = new THREE.Mesh(new THREE.RingGeometry(0.8, 1, 32), new THREE.MeshBasicMaterial({ color: 0x8fe0ff, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); this.mark.rotation.x = -Math.PI / 2; this.mark.position.y = 0.08; this.mark.visible = false; sc.add(this.mark);
    this.built = false; this.ctxLost = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ctxLost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.ctxLost = false; });
  }
  bridge(bx) {
    const g = new THREE.Group(); g.position.set(wx(bx), 0, 0);
    g.add(at(box(2.5, 0.22, 3.1, 0x9a6a36), 0, 0.12, 0)); for (let i = 0; i < 9; i++) g.add(at(box(2.5, 0.05, 0.03, 0x5b3a18, { cast: false }), 0, 0.245, -1.4 + i * 0.35));
    for (const s of [-1, 1]) { g.add(at(box(0.14, 0.12, 3.2, 0x5b3a18), s * 1.2, 0.62, 0)); for (let i = 0; i < 4; i++) g.add(at(cyl(0.07, 0.07, 0.62, 0x7a4f24, {}, 6), s * 1.2, 0.4, -1.4 + i * 0.93)); }
    return g;
  }
  decor() {
    const r = rng(1234), trees = [];
    for (let i = 0; i < 80; i++) { const side = r() < 0.5 ? -1 : 1, x = side * (W2 + 1.2 + r() * 4.2), z = -H2 - 4 + r() * (H + 8); if (Math.abs(z) < 1.6 && Math.abs(x) < W2 + 4) continue; trees.push([x, z, 0.8 + r() * 0.7, r()]); }
    for (let i = 0; i < 24; i++) { const x = -W2 - 2 + r() * (W + 4), z = (r() < 0.5 ? -1 : 1) * (H2 + 1.2 + r() * 3.5); trees.push([x, z, 0.8 + r() * 0.7, r()]); }
    const trunk = new THREE.InstancedMesh(geo('cyl', 0.14, 0.2, 1.1, 6), new THREE.MeshLambertMaterial({ color: 0x6b4a2a }), trees.length), top1 = new THREE.InstancedMesh(geo('cone', 1.0, 1.7, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }), trees.length), top2 = new THREE.InstancedMesh(geo('cone', 0.75, 1.4, 8), new THREE.MeshLambertMaterial({ color: 0xffffff }), trees.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
    trees.forEach(([x, z, s, k], i) => { m4.compose(new THREE.Vector3(x, 0.55 * s, z), q, new THREE.Vector3(s, s, s)); trunk.setMatrixAt(i, m4); m4.compose(new THREE.Vector3(x, 1.7 * s, z), q, new THREE.Vector3(s, s, s)); top1.setMatrixAt(i, m4); m4.compose(new THREE.Vector3(x, 2.55 * s, z), q, new THREE.Vector3(s, s, s)); top2.setMatrixAt(i, m4); c.setHSL(0.33 + k * 0.05, 0.55, 0.22 + k * 0.1); top1.setColorAt(i, c); top2.setColorAt(i, c); });
    for (const m of [trunk, top1, top2]) { m.castShadow = false; this.scene.add(m); }
    const rocks = new THREE.InstancedMesh(geo('sph', 0.5, 6, 5), new THREE.MeshLambertMaterial({ color: 0x9aa39d }), 26);
    for (let i = 0; i < 26; i++) { const side = r() < 0.5 ? -1 : 1, s = 0.3 + r() * 0.6; m4.compose(new THREE.Vector3(side * (W2 + 0.6 + r() * 3), 0.15, -H2 + r() * H), q, new THREE.Vector3(s * 1.3, s * 0.7, s)); rocks.setMatrixAt(i, m4); }
    rocks.castShadow = false; this.scene.add(rocks);
  }
  makeParticles() {
    const g = new THREE.BufferGeometry(); this.pPos = new Float32Array(NP * 3); this.pCol = new Float32Array(NP * 3); this.pSize = new Float32Array(NP); this.pAlpha = new Float32Array(NP);
    g.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.pCol, 3)); g.setAttribute('size', new THREE.BufferAttribute(this.pSize, 1)); g.setAttribute('alpha', new THREE.BufferAttribute(this.pAlpha, 1));
    this.pu = { scale: { value: 600 } };
    const m = new THREE.ShaderMaterial({ vertexShader: PART_VS, fragmentShader: PART_FS, uniforms: this.pu, transparent: true, depthWrite: false });
    const pts = new THREE.Points(g, m); pts.frustumCulled = false; this.scene.add(pts); this.pg = g; this.plist = []; return pts;
  }
  puff(x, y, z, n, color, speed, life, size = 0.35, grav = 6, up = 1.2) {
    const c = new THREE.Color(color);
    for (let i = 0; i < n; i++) { if (this.plist.length >= NP) break; const a = Math.random() * TAU, v = (0.3 + Math.random()) * speed;
      this.plist.push({ x, y, z, vx: Math.cos(a) * v, vy: Math.random() * speed * up * 0.7 + 0.5, vz: Math.sin(a) * v, life: life * (0.6 + Math.random() * 0.6), max: life, size: size * (0.7 + Math.random() * 0.6), c, grav }); }
  }
  ring(x, z, rad, color, life, y = 0.1) {
    const m = new THREE.Mesh(geo('plane', 2, 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85, depthWrite: false }));
    const rg = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide })); rg.rotation.x = -Math.PI / 2; rg.position.set(x, y, z); this.scene.add(rg);
    this.rings.push({ m: rg, rad, life, max: life });
  }

  confettiBurst(n = 140) {
    const host = this.ov.parentElement, cols = ['#ffd35a', '#ff5a7a', '#5ac8ff', '#7dff9a', '#c58bff', '#ffffff'];
    for (let i = 0; i < Math.min(n, 90); i++) { const d = document.createElement('i'); d.className = 'cf'; d.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % 6]};animation-delay:${Math.random() * 0.8}s;animation-duration:${1.6 + Math.random() * 1.4}s;--dx:${(Math.random() - 0.5) * 120}px`; host.appendChild(d); setTimeout(() => d.remove(), 3500); }
  }
  resize() {
    const rc = this.cv.parentElement.getBoundingClientRect(), cw = Math.max(50, rc.width), ch = Math.max(50, rc.height), dpr = this.dpr = this.dprMax = Math.min(window.devicePixelRatio || 1, 2.5);
    this.cw = cw; this.ch = ch; this.r.setPixelRatio(this.dprCur || dpr); this.r.setSize(cw, ch, false); this.cam.aspect = cw / ch;
    this.pu.scale.value = ch * (this.dprCur || dpr) * 0.9;
    // afasta a camara ate caber toda a arena (incl. as torres de cima e a margem de baixo)
    const sg = ME ? -1 : 1, pitch = 0.98, tgt = new THREE.Vector3(0, 0, 0.6 * sg), pts = [[-W2 + 0.1, 0, H2 + 0.4], [W2 - 0.1, 0, H2 + 0.4], [-W2 + 0.1, 0, -H2 - 0.2], [W2 - 0.1, 0, -H2 - 0.2], [0, 7.2, -H2 + 3.2], [-W2 + 3.6, 4.0, -H2 + 6.8]];
    let D = 18;
    for (; D < 120; D += 0.5) { this.cam.position.set(0, tgt.y + Math.sin(pitch) * D, tgt.z + sg * Math.cos(pitch) * D); this.cam.lookAt(tgt); this.cam.updateMatrixWorld(); this.cam.updateProjectionMatrix();
      let ok = true; for (const p of pts) { const v = new THREE.Vector3(p[0], p[1], p[2] * sg).project(this.cam); if (Math.abs(v.x) > 0.97 || v.y > 0.92 || v.y < -0.97) { ok = false; break; } } if (ok) break; }
    this.camBase.copy(this.cam.position); this.tgt = tgt;
  }
  toWorld(px, py) {
    const v = new THREE.Vector2((px / this.cw) * 2 - 1, -(py / this.ch) * 2 + 1); this.ray.setFromCamera(v, this.cam);
    const p = new THREE.Vector3(); if (!this.ray.ray.intersectPlane(this.gp, p)) return { x: W2, y: H2 + 8 };
    return { x: p.x + W2, y: p.z + H2 };
  }
  project(x, y, z) { const v = new THREE.Vector3(wx(x), z, wz(y)).project(this.cam); return { x: (v.x * 0.5 + 0.5) * this.cw, y: (-v.y * 0.5 + 0.5) * this.ch }; }

  build(game) {
    this.towerObj = game.towers.map((t) => { const o = makeTower(t.team, t.kind); o.position.set(wx(t.x), 0, wz(t.y)); this.scene.add(o); return o; });
    this.labels = game.towers.map((t) => { const d = document.createElement('div'); d.className = `dtl t${t.team === ME ? 0 : 1}${t.kind === 'king' ? ' k' : ''}`; d.innerHTML = '<b></b><i><s></s><u></u></i>'; this.ov.appendChild(d); return { d, b: d.firstChild, u: d.querySelector('u'), s: d.querySelector('s'), v: -1 }; });
    this.built = true; this.sun.shadow.needsUpdate = true;
  }

  // ---------- eventos ----------
  onEvents(evs, game) {
    const sf = this.sfx;
    for (const e of evs) {
      const X = wx(e.x ?? 0), Z = wz(e.y ?? 0);
      switch (e.k) {
        case 'deploy': this.ring(X, Z, 1.5, tc(e.team).light, 0.55); this.puff(X, 0.2, Z, 14, 0xe9d9b0, 2.6, 0.55, 0.45, 2, 0.4); dsfx.deploy(); break;
        case 'swing': dsfx.swing(e.card); this.puff(wx(e.tx), 0.8, wz(e.ty), 5, 0xffffff, 3, 0.25, 0.25); if (e.card === 'balao') { this.ring(wx(e.tx), wz(e.ty), 1.3, 0xffb347, 0.4); this.puff(wx(e.tx), 0.5, wz(e.ty), 16, 0xff9a3a, 5, 0.5, 0.5); this.shake = Math.max(this.shake, 3); } if (e.card === 'ariete' || e.card === 'golem') this.shake = Math.max(this.shake, 3); break;
        case 'shoot': dsfx.shoot(e.shot); if (e.shot === 'bolt') this.puff(X, 2.4, Z, 3, tc(e.team).light, 2, 0.2, 0.25); else if (e.shot === 'rock') { this.puff(X, 1.2, Z, 8, 0xd9c7a0, 2, 0.4, 0.4, 1, 0.3); } break;
        case 'hit': this.hitFx(e); break;
        case 'death': { this.puff(X, 0.8, Z, 18, e.team === ME ? 0x7aa8ff : 0xff8d8d, 4, 0.7, 0.4); this.puff(X, 0.5, Z, 10, 0xdddddd, 2, 0.8, 0.6, 0, 0.3); break; }
        case 'tower': this.towerBlast(e); break;
        case 'spell': this.spellFx(e); break;
        case 'boom': this.boom(e); break;
        case 'splash': this.ring(X, Z, e.rad, e.shot === 'fire' ? 0xffb347 : 0xd9a8ff, 0.35); this.puff(X, 0.5, Z, 8, e.shot === 'fire' ? 0xff9a3a : 0xd9a8ff, 3, 0.4, 0.35); break;
        case 'over': this.flashV = 0.6; break;
      }
    }
  }
  hitFx(e) {
    const big = e.dmg >= 300; const now = performance.now();
    const d = document.createElement('span'); d.className = `dn k-${e.dk || 'phys'}${e.tower ? ' tw' : ''}${big ? ' big' : ''}${e.team === ME ? ' me' : ''}`; d.textContent = e.dmg;
    const p = this.project(e.x + (Math.random() - 0.5) * 0.8, e.y, e.tower ? 3 : 1.7); d.style.left = `${p.x}px`; d.style.top = `${p.y}px`;
    if (this.floats.length < 16) { this.ov.appendChild(d); this.floats.push(d); setTimeout(() => { d.remove(); this.floats = this.floats.filter((x) => x !== d); }, 850); }
    this.puff(wx(e.x), e.tower ? 1.5 : 0.9, wz(e.y), big ? 14 : 4, ({ fire: 0xff9a3a, magic: 0xd9a8ff, bolt: 0x9fd4ff, blunt: 0xd9c7a0 })[e.dk] ?? (e.team === ME ? 0xff9a9a : 0xffffff), big ? 5 : 2.6, 0.35, 0.28);
    const ent = this.ents.get(e.id); if (ent) ent.flash = 0.14; const ti = this.towerIdx?.get(e.id); if (ti != null) this.tflash[ti] = 0.14;
    if (e.dmg >= 400) this.shake = Math.max(this.shake, 0.35);
    dsfx.hit(e.dk, e.tower);
  }
  towerBlast(e) {
    const X = wx(e.x), Z = wz(e.y);
    this.puff(X, 1.5, Z, 70, 0xff8a2a, 9, 1.1, 0.8); this.puff(X, 2, Z, 34, 0xffe27a, 8, 0.9, 0.6); this.puff(X, 1, Z, 30, 0x333333, 4, 1.7, 1.1, -0.5, 1.4);
    this.ring(X, Z, 4, 0xffb347, 0.8, 0.12); this.ring(X, Z, 2.2, 0xffffff, 0.45, 0.13);
    this.shake = 1.2; this.flashV = 0.5; dsfx.tower(); this.sfx?.crown();
    this.sun.shadow.needsUpdate = true; const idx = this.towerIdx?.get(e.id); if (idx != null) { this.towerObj[idx].visible = false; const rb = rubble(e.kind === 'king' ? 1.45 : 1.15); rb.position.set(X, 0, Z); this.scene.add(rb); }
    const pop = document.createElement('div'); pop.className = 'crownpop'; pop.textContent = '👑'; const p = this.project(e.x, e.y, 3); pop.style.left = `${p.x}px`; pop.style.top = `${p.y}px`; this.ov.appendChild(pop); setTimeout(() => pop.remove(), 1900);
  }
  spellFx(e) {
    const X = wx(e.x), Z = wz(e.y);
    this.ring(X, Z, e.rad, 0xffffff, 0.5, 0.1);
    if (e.card === 'raio') {
      const g = new THREE.Group(), r = rng(Math.floor(Math.random() * 1e6)); dsfx.thunder();
      for (let k = 0; k < 3; k++) { let x = (k - 1) * 0.7, y = 16, z = 0; while (y > 0.2) { const ny = Math.max(0, y - 1.7), nx = k === 1 ? 0 : x + (r() - 0.5) * 1.6, nz = (r() - 0.5) * 1.0, len = Math.hypot(nx - x, ny - y, nz - z); const s = box(0.14 - k * 0.03, len, 0.14 - k * 0.03, 0xdff2ff, { emissive: 0xaedcff, cast: false }); s.position.set((x + nx) / 2, (y + ny) / 2, (z + nz) / 2); s.lookAt(nx, ny, nz); s.rotateX(Math.PI / 2); g.add(s); x = nx; y = ny; z = nz; } }
      g.position.set(X, 0, Z); this.scene.add(g); this.fx.push({ obj: g, life: 0.45, max: 0.45, kind: 'bolt' });
    } else {
      const f = sph(0.7, 0xff8a2a, { emissive: 0xff5a00, cast: false }); f.position.set(X + 6, 20, Z - 4); this.scene.add(f); this.fx.push({ obj: f, life: 0.45, max: 0.45, kind: 'fall', tx: X, tz: Z }); dsfx.shoot('fire');
    }
  }
  boom(e) {
    const X = wx(e.x), Z = wz(e.y), bolt = e.card === 'raio', col = bolt ? 0x9fd4ff : 0xff9a3a;
    this.ring(X, Z, e.rad * 1.15, col, 0.55, 0.12); this.ring(X, Z, e.rad * 0.6, 0xffffff, 0.3, 0.13);
    this.puff(X, 0.5, Z, bolt ? 30 : 46, col, bolt ? 8 : 7, 0.85, 0.7); this.puff(X, 0.4, Z, 16, 0x444444, 3, 1.1, 0.9, -0.5, 1.3);
    const orb = sph(1, col, { emissive: col, alpha: 0.75, cast: false }); orb.position.set(X, 0.8, Z); this.scene.add(orb); this.fx.push({ obj: orb, life: 0.4, max: 0.4, kind: 'orb', rad: e.rad });
    const sc = cyl(e.rad * 0.9, e.rad * 0.9, 0.02, 0x1a120a, { alpha: 0.5, cast: false }, 20); sc.position.set(X, 0.07, Z); this.scene.add(sc); this.fx.push({ obj: sc, life: 3, max: 3, kind: 'scorch' });
    this.shake = Math.max(this.shake, bolt ? 0.7 : 1.0); this.flashV = Math.max(this.flashV || 0, 0.25); if (bolt) { /* o trovao ja tocou */ } else dsfx.boom();
  }

  // ---------- frame ----------
  frame(game, dt, alpha) {
    if (this.ctxLost) return;
    if (!this.built) { this.build(game); this.towerIdx = new Map(game.towers.map((t, i) => [t.id, i])); this.tflash = game.towers.map(() => 0); }
    const now = (performance.now() - this.t0) / 1000;
    this.fa = (this.fa || 0.016) * 0.95 + dt * 0.05; this.fc = (this.fc || 0) + 1;
    if (this.fc % 45 === 0 && this.fc > 90) {
      const cur = this.dprCur || this.dprMax;
      if (this.fa > 0.021 && cur > 1) { this.dprCur = Math.max(1, cur - 0.4); this.r.setPixelRatio(this.dprCur); this.r.setSize(this.cw, this.ch, false); this.pu.scale.value = this.ch * this.dprCur * 0.9; this.fa = 0.016; }
    }
    this.syncUnits(game, dt, alpha, now); this.syncTowers(game, dt, now); this.syncProjs(game, alpha, now);
    this.updateFx(dt, now); this.updateDrag(game, now);
    this.water.offset.x = (now * 0.03) % 1;
    // camara com tremor
    this.cam.position.copy(this.camBase);
    if (this.shake > 0.01) { const s = this.shake; this.cam.position.x += (Math.random() - 0.5) * s * 0.9; this.cam.position.y += (Math.random() - 0.5) * s * 0.6; this.cam.position.z += (Math.random() - 0.5) * s * 0.5; this.shake *= Math.pow(0.002, dt); } else this.shake = 0;
    this.cam.lookAt(this.tgt);
    this.r.render(this.scene, this.cam);
    if (this.flashV > 0.01) { this.fl ??= this.ov.parentElement.querySelector('.dl-flash'); if (this.fl) this.fl.style.opacity = this.flashV * 0.7; this.flashV *= Math.pow(0.003, dt); } else if (this.flashV) { this.flashV = 0; if (this.fl) this.fl.style.opacity = 0; }
  }
  syncUnits(game, dt, alpha, now) {
    const seen = new Set();
    for (const u of game.units) {
      seen.add(u.id); let e = this.ents.get(u.id);
      if (!e) { const m = FACT[u.card](u.team); const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.64, 24), new THREE.MeshBasicMaterial({ color: tc(u.team).main, transparent: true, opacity: 0.95, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.07;
        const disc = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), new THREE.MeshBasicMaterial({ color: tc(u.team).main, transparent: true, opacity: 0.25, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = 0.065;
        const rs = (CARDS[u.card].r * 2.2 + 0.3) * 1.3; ring.scale.setScalar(rs); disc.scale.setScalar(rs);
        m.traverse((o) => { if (o.isMesh) o.castShadow = false; });
        const blob = new THREE.Mesh(geo('sph', 0.5, 12, 8), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false })); blob.scale.set(rs * 0.8, 0.02, rs * 0.8); blob.position.y = 0.06;
        const g = new THREE.Group(); g.add(m); this.scene.add(g); this.scene.add(ring); this.scene.add(disc); this.scene.add(blob);
        e = { g, m, ring, disc, blob, ph: Math.random(), ang: u.team === 0 ? Math.PI : 0, lx: u.x, ly: u.y, flash: 0, mats: null, bar: null, landed: false, fly: !!u.fly, h: m.userData.h }; this.ents.set(u.id, e); }
      const x = u.px + (u.x - u.px) * alpha, y = u.py + (u.y - u.py) * alpha, dx = x - e.lx, dy = y - e.ly, d = Math.hypot(dx, dy), mv = d > 0.0008;
      if (mv) e.ph = (e.ph + d * 0.42) % 1;
      // vira-se para o alvo (se estiver a atacar) ou para onde anda
      let ta = e.ang; const tg = u.atk > 0 ? game.byId(u.tgt) : null;
      if (tg) ta = Math.atan2(wx(tg.x) - wx(x), wz(tg.y) - wz(y)); else if (mv) ta = Math.atan2(dx, dy);
      let da = ((ta - e.ang + Math.PI * 3) % TAU) - Math.PI; e.ang += da * Math.min(1, dt * 14);
      e.lx = x; e.ly = y;
      let lift = 0, sc = 1, vis = true;
      if (u.dep > 0) { const p = clamp(u.dep / DEPLOY_SECS, 0, 1); lift = p * p * 9; sc = 1 - p * 0.3; }
      else if (!e.landed) { e.landed = true; e.landT = 0.35; this.ring(wx(x), wz(y), 1 + CARDS[u.card].r, 0xffffff, 0.35); this.puff(wx(x), 0.15, wz(y), 8, 0xd9c7a0, 2.4, 0.45, 0.5, 1, 0.3); this.shake = Math.max(this.shake, CARDS[u.card].cost >= 5 ? 0.45 : 0.1); }
      const fly = u.fly ? 1.7 + Math.sin(now * 2.2 + u.id) * 0.12 : 0;
      e.g.position.set(wx(x), lift + fly, wz(y)); e.g.rotation.y = e.ang; e.g.scale.setScalar(sc * VS);
      e.ring.position.x = e.disc.position.x = e.blob.position.x = wx(x); e.ring.position.z = e.disc.position.z = e.blob.position.z = wz(y); e.blob.visible = !u.fly || true; e.blob.position.y = 0.06; e.blob.scale.y = 0.02; e.ring.visible = e.disc.visible = u.dep <= 0 || lift < 3;
      animate(e.m, { ph: e.ph, atk: u.atk > 0 ? 1 - u.atk / 0.5 : -1, mv: mv && u.atk <= 0, t: now, id: u.id });
      if (e.flash > 0) { e.flash -= dt; this.flashMats(e, e.flash > 0 ? 0.55 : 0); }
      { const k = Math.max(0, e.flash) / 0.14, lk = e.landT > 0 ? (e.landT -= dt, Math.sin((1 - e.landT / 0.35) * Math.PI * 3) * e.landT / 0.35) : 0; e.m.scale.set(1 + 0.12 * k - 0.18 * lk, 1 - 0.14 * k + 0.22 * lk, 1 + 0.12 * k - 0.18 * lk); e.m.position.z = -0.12 * k; }
      // barra de vida
      if (u.dep <= 0) this.unitBar(e, u, x, y, lift + fly);
      else if (e.bar) e.bar.visible = false;
    }
    for (const [id, e] of this.ents) if (!seen.has(id)) { this.ents.delete(id); this.dying.push({ e, t: 0.5 }); if (e.bar) this.scene.remove(e.bar); }
    for (const dy of this.dying) { dy.t -= dt; const p = 1 - clamp(dy.t / 0.5, 0, 1); dy.e.g.scale.setScalar(Math.max(0.01, 1 - p)); dy.e.g.position.y -= dt * (dy.e.fly ? 6 : 0.4); dy.e.g.rotation.z += dt * 4;
      if (dy.t <= 0) { this.scene.remove(dy.e.g); this.scene.remove(dy.e.ring); this.scene.remove(dy.e.disc); this.scene.remove(dy.e.blob); } }
    this.dying = this.dying.filter((d) => d.t > 0);
  }
  flashMats(e, v) {
    if (!e.mats) { e.mats = []; const cl = new Map(); e.m.traverse((o) => { if (o.isMesh && o.material.emissive) { let m = cl.get(o.material); if (!m) { m = o.material.clone(); cl.set(o.material, m); e.mats.push([m, m.emissive.getHex()]); } o.material = m; } }); }
    for (const [m, base] of e.mats) { if (v) m.emissive.setRGB(v, v, v); else m.emissive.setHex(base); }
  }
  unitBar(e, u, x, y, h) {
    if (!e.bar) {
      const g = new THREE.Group(), mk = (w, hh, c, z) => { const m = new THREE.Mesh(geo('plane', w, hh), new THREE.MeshBasicMaterial({ color: c, depthTest: false, transparent: true })); m.renderOrder = 10 + z; m.position.z = z * 0.001; return m; };
      const frame = mk(1.06, 0.26, 0xffffff, 0), bg = mk(1.0, 0.2, 0x10131f, 1), trail = mk(1, 0.2, 0xffffff, 2), fl = mk(1, 0.2, u.team === ME ? 0x3d9bff : 0xff4a5c, 3);
      g.add(frame, bg, trail, fl); this.scene.add(g); e.bar = g; e.barFill = fl; e.barTrail = trail; e.tr = u.hp / u.maxhp;
    }
    const b = e.bar, p = clamp(u.hp / u.maxhp, 0, 1), w = 1.5 + CARDS[u.card].r * 1.6;
    e.tr = p < e.tr ? Math.max(p, e.tr - 0.012 - (e.tr - p) * 0.06) : p;
    b.visible = true; b.position.set(wx(x), h + e.h * VS * 1.02 + 0.35, wz(y)); b.quaternion.copy(this.cam.quaternion); b.scale.set(w, 1.15, 1);
    e.barFill.scale.x = Math.max(0.01, p); e.barFill.position.x = -(1 - p) * 0.5;
    e.barTrail.scale.x = Math.max(0.01, e.tr); e.barTrail.position.x = -(1 - e.tr) * 0.5;
    e.barFill.material.color.setHex(p < 0.3 ? 0xffd23a : u.team === ME ? 0x3d9bff : 0xff4a5c);
  }
  syncTowers(game, dt, now) {
    game.towers.forEach((t, i) => {
      const o = this.towerObj[i], L = this.labels[i], ud = o.userData;
      if (t.dead) { L.d.style.display = 'none'; return; }
      const hp = t.hp / t.maxhp;
      // bandeira a ondular
      const arr = ud.flag.geometry.attributes.position.array, base = ud.flagBase; for (let k = 0; k < arr.length; k += 3) { const x = base[k]; arr[k + 2] = Math.sin(now * 5 + x * 5 + i) * 0.09 * (x + 0.375); } ud.flag.geometry.attributes.position.needsUpdate = true;
      // danificada: escurece e inclina um pouco; fumo
      const dark = hp < 0.34 ? 0.55 : hp < 0.67 ? 0.8 : 1; o.rotation.z = hp < 0.34 ? 0.025 : 0; ud.body.material.color.setRGB(0.81 * dark, 0.78 * dark, 0.72 * dark);
      if (this.tflash[i] > 0) { this.tflash[i] -= dt; const v = this.tflash[i] > 0 ? 0.5 : 0; ud.mats.forEach((m) => m.emissive.setRGB(v, v, v)); }
      if (hp < 0.34 && Math.random() < dt * 5) this.puff(wx(t.x) + (Math.random() - 0.5), ud.top - 0.6, wz(t.y), 1, 0x555555, 0.5, 1.3, 0.8, -0.3, 1.0);
      if (ud.crown) ud.crown.rotation.y = now * 0.8;
      // etiqueta de vida
      const p = this.project(t.x, t.y, ud.top + 0.5); L.d.style.display = ''; L.d.style.transform = `translate(${p.x}px,${p.y}px) translate(-50%,-100%)`;
      const v = Math.ceil(t.hp); if (v !== L.v) { L.v = v; L.b.textContent = v; L.u.style.width = `${hp * 100}%`; L.s.style.width = `${hp * 100}%`; }
    });
  }
  syncProjs(game, alpha, now) {
    const seen = new Set();
    for (const p of game.projs) {
      if (p.spell) continue; seen.add(p.id); let m = this.projs.get(p.id);
      const x = p.px + (p.x - p.px) * alpha, y = p.py + (p.y - p.py) * alpha;
      if (!m) {
        m = p.shot === 'arrow' ? new THREE.Group() : p.shot === 'ball' ? sph(0.26, 0x23262e) : p.shot === 'orb' ? sph(0.24, 0xd9a8ff, { emissive: 0xa05bff, cast: false }) : p.shot === 'fire' ? sph(0.34, 0xffb347, { emissive: 0xff6a00, cast: false }) : p.shot === 'rock' ? sph(0.3, 0x8d867a) : sph(0.14, tc(p.team).light, { emissive: tc(p.team).main, cast: false });
        if (p.shot === 'arrow') { const sh = cyl(0.015, 0.015, 0.7, 0xf1e2b8, { cast: false }, 4); sh.rotation.x = Math.PI / 2; const hd = cone(0.04, 0.12, 0xd0d0d0, { cast: false }, 5); hd.rotation.x = Math.PI / 2; hd.position.z = 0.4; m.add(sh, hd); }
        this.scene.add(m); this.projs.set(p.id, m); m.userData.x0 = p.x; m.userData.y0 = p.y;
      }
      let h = p.shot === 'bolt' ? 2.4 : 1.1;
      if (p.shot === 'rock') { const tg = game.byId(p.tgt), d = tg ? Math.hypot(tg.x - x, tg.y - y) : 0, pr = clamp(1 - d / Math.max(0.5, p.d0 || 8), 0, 1); h = 1.4 + Math.sin(pr * Math.PI) * 3.4 * Math.min(1, (p.d0 || 8) / 8) + 0.2; }
      m.position.set(wx(x), h, wz(y));
      if (p.shot === 'arrow') { const dx = wx(p.x) - wx(p.px), dz = wz(p.y) - wz(p.py); if (Math.abs(dx) + Math.abs(dz) > 1e-4) m.rotation.y = Math.atan2(dx, dz); }
      if (p.shot === 'fire' && Math.random() < 0.6) this.puff(wx(x), h, wz(y), 1, 0xff8a2a, 0.6, 0.35, 0.5, 0, 0.2);
      if (p.shot === 'rock') this.puff(wx(x), h, wz(y), 1, 0x999999, 0.3, 0.3, 0.25, 0, 0.1);
    }
    for (const [id, m] of this.projs) if (!seen.has(id)) { this.projs.delete(id); this.scene.remove(m); }
  }
  updateFx(dt, now) {
    for (const r of this.rings) { r.life -= dt; const p = 1 - r.life / r.max; if (p >= 1) { this.scene.remove(r.m); continue; } r.m.scale.setScalar(r.rad * (0.3 + 0.85 * p)); r.m.material.opacity = (1 - p) * 0.9; }
    this.rings = this.rings.filter((r) => r.life > 0);
    for (const f of this.fx) {
      f.life -= dt; const p = clamp(1 - f.life / f.max, 0, 1);
      if (f.kind === 'fall') { f.obj.position.set(f.tx + 6 * (1 - p), 20 * (1 - p) * (1 - p) + 0.7, f.tz - 4 * (1 - p)); this.puff(f.obj.position.x, f.obj.position.y, f.obj.position.z, 2, 0xff8a2a, 0.8, 0.4, 0.7, 0, 0.1); }
      else if (f.kind === 'orb') { f.obj.scale.setScalar(f.rad * (0.3 + 0.9 * p)); f.obj.material.opacity = (1 - p) * 0.75; }
      else if (f.kind === 'bolt') f.obj.visible = ((f.life * 30) | 0) % 2 === 0 || p < 0.3;
      else if (f.kind === 'scorch') f.obj.material.opacity = 0.5 * (1 - p);
      if (f.life <= 0) { this.scene.remove(f.obj); f.obj.traverse?.((o) => { if (o.material && o.userData?.own) o.material.dispose(); }); }
    }
    this.fx = this.fx.filter((f) => f.life > 0);
    // particulas
    const L = this.plist; let n = 0;
    for (let i = 0; i < L.length; i++) { const q = L[i]; q.life -= dt; if (q.life <= 0) continue; q.vy -= q.grav * dt; q.x += q.vx * dt; q.y = Math.max(0.05, q.y + q.vy * dt); q.z += q.vz * dt; L[n++] = q; }
    L.length = n;
    for (let i = 0; i < NP; i++) { const q = L[i]; if (!q) { this.pAlpha[i] = 0; continue; } const k = q.life / q.max; this.pPos[i * 3] = q.x; this.pPos[i * 3 + 1] = q.y; this.pPos[i * 3 + 2] = q.z; this.pCol[i * 3] = q.c.r; this.pCol[i * 3 + 1] = q.c.g; this.pCol[i * 3 + 2] = q.c.b; this.pSize[i] = q.size * (0.5 + 0.8 * k) * 3; this.pAlpha[i] = Math.min(1, k * 1.6); }
    for (const a of ['position', 'color', 'size', 'alpha']) this.pg.attributes[a].needsUpdate = true;
  }
  // zona de largada, fantasma da carta e marcador
  updateDrag(game, now) {
    const d = this.drag, z = this.zone;
    if (!d || !d.card) { z.visible = false; this.zone2.forEach((m) => { m.visible = false; }); this.mark.visible = false; if (this.ghost) { this.scene.remove(this.ghost); this.ghost = null; this.ghostId = null; } return; }
    const c = CARDS[d.card], pulse = 0.14 + 0.07 * Math.sin(now * 6);
    this.mark.visible = true;
    if (c.k === 'spell') {
      z.visible = false; this.zone2.forEach((m) => { m.visible = false; });
      this.mark.scale.setScalar(c.rad); this.mark.material.color.set(d.ok ? 0xff9a3a : 0x888888); this.mark.position.set(wx(d.x), 0.08, wz(d.y));
      if (this.ghostId !== d.card) { if (this.ghost) this.scene.remove(this.ghost); const gg = new THREE.Group(); const s = sph(0.55, d.card === 'raio' ? 0x9fd4ff : 0xff8a2a, { emissive: d.card === 'raio' ? 0x4488ff : 0xff5a00, cast: false, alpha: 0.85 }); s.position.y = 1.4; gg.add(s); this.scene.add(gg); this.ghost = gg; this.ghostId = d.card; }
      this.ghost.position.set(wx(d.x), 0, wz(d.y)); this.ghost.children[0].position.y = 1.4 + Math.sin(now * 6) * 0.12;
    } else {
      z.visible = true; if (ME) { z.scale.set(W, RIVER_Y - 1.6, 1); z.position.set(0, 0.06, wz((RIVER_Y - 1.6) / 2)); } else { z.scale.set(W, (H - RIVER_Y - 1.6), 1); z.position.set(0, 0.06, wz(RIVER_Y + 1.6 + (H - RIVER_Y - 1.6) / 2)); } z.material.opacity = pulse;
      this.zone2.forEach((m, l) => { const dead = game.towers[(ME ? 0 : 3) + l].dead; m.visible = dead; if (dead) { const y0 = ME ? RIVER_Y + 1 : 11, y1 = ME ? 21 : RIVER_Y - 1; m.scale.set(W / 2, y1 - y0, 1); m.position.set(wx(l * W / 2 + W / 4), 0.06, wz((y0 + y1) / 2)); m.material.opacity = pulse; } });
      this.mark.scale.setScalar(0.85); this.mark.material.color.set(d.ok ? 0x8fe0ff : 0xff6b6b); this.mark.position.set(wx(d.x), 0.08, wz(d.y));
      if (this.ghostId !== d.card) { if (this.ghost) this.scene.remove(this.ghost); const gm = FACT[d.card](0); gm.traverse((o) => { if (o.isMesh) { o.material.transparent = true; o.material.opacity = 0.7; o.castShadow = false; } }); const gg = new THREE.Group(); gg.add(gm); gg.rotation.y = Math.PI; this.scene.add(gg); gg.rotation.y = ME ? 0 : Math.PI; this.ghost = gg; this.ghostId = d.card; }
      this.ghost.position.set(wx(d.x), 0.05 + Math.abs(Math.sin(now * 5)) * 0.08, wz(d.y)); this.ghost.children[0].userData.phase = 0;
    }
  }
  dispose() {
    this.scene.traverse((o) => { if (o.geometry) o.geometry.dispose?.(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.map?.dispose?.(); m.dispose?.(); }); });
    this.r.dispose(); this.r.forceContextLoss?.();
  }
}
