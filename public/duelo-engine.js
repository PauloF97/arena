// Duelo: motor de batalha em tempo real (1 contra 1), deterministico e sem DOM.
// Corre no browser (jogo fluido) e no servidor (repete a partida para validar o resultado).
// Regras de determinismo: passo fixo de 50 ms, aleatorio com semente, sem Math.sin/cos/random no motor.

export const TICK = 0.05;                 // segundos por passo (20 por segundo)
export const W = 18, H = 32;              // arena em "tiles"
export const RIVER_Y = 16;                // linha central do rio
export const BRIDGES = [4, 13];           // centro x das pontes (largura 2)
export const MATCH_SECS = 180;
export const OT_SECS = 60;               // prorrogacao (morte subita) se acabar empatado em coroas
export const START_ELIXIR = 5, MAX_ELIXIR = 10, ELIXIR_SECS = 2.8;
const BOT_REGEN = { easy: 0.85, normal: 1.0, hard: 1.15 };   // o adversario de nivel dificil enche a energia um pouco mais depressa
export const DEPLOY_SECS = 0.9;           // tempo que uma tropa demora a "aterrar"

// raridades como nas caixas: com / rar / epi / len / myt
// k: troop | spell. n: quantas unidades. hp, dmg, hit (s), spd (tiles/s), rng (tiles), r (raio fisico)
export const CARDS = {
  lanceiros:  { cost: 2, k: 'troop', n: 3, hp: 125, dmg: 48, hit: 0.9, spd: 2.3, rng: 0.8, r: 0.38, rar: 'com', ground: true },
  espadachim: { cost: 3, k: 'troop', n: 1, hp: 430, dmg: 100, hit: 0.95, spd: 2.1, rng: 0.9, r: 0.5, rar: 'rar', ground: true },
  arqueiros:  { cost: 3, k: 'troop', n: 2, hp: 160, dmg: 52, hit: 1.0, spd: 1.6, rng: 5.0, r: 0.42, rar: 'com', ground: true, shot: 'arrow' },
  cavaleiro:  { cost: 4, k: 'troop', n: 1, hp: 1050, dmg: 125, hit: 1.1, spd: 1.5, rng: 1.0, r: 0.65, rar: 'rar', ground: true },
  mago:       { cost: 4, k: 'troop', n: 1, hp: 300, dmg: 95, hit: 1.4, spd: 1.5, rng: 5.5, r: 0.5, rar: 'epi', ground: true, shot: 'orb', splash: 1.1 },
  ariete:     { cost: 5, k: 'troop', n: 1, hp: 1400, dmg: 210, hit: 1.4, spd: 1.35, rng: 1.0, r: 0.75, rar: 'epi', ground: true, towers: true },
  balao:      { cost: 5, k: 'troop', n: 1, hp: 1100, dmg: 240, hit: 2.0, spd: 1.0, rng: 0.6, r: 0.7, rar: 'epi', fly: true, towers: true },
  catapulta:  { cost: 5, k: 'troop', n: 1, hp: 650, dmg: 240, hit: 2.8, spd: 0.8, rng: 8.5, r: 0.75, rar: 'rar', ground: true, shot: 'rock', splash: 1.3 },
  dragao:     { cost: 5, k: 'troop', n: 1, hp: 820, dmg: 110, hit: 1.3, spd: 1.9, rng: 3.6, r: 0.75, rar: 'len', fly: true, shot: 'fire', splash: 1.0 },
  golem:      { cost: 6, k: 'troop', n: 1, hp: 2800, dmg: 170, hit: 1.6, spd: 0.95, rng: 1.1, r: 0.95, rar: 'len', ground: true, towers: true },
  esqueletos: { cost: 1, k: 'troop', n: 3, hp: 45, dmg: 34, hit: 0.9, spd: 2.6, rng: 0.7, r: 0.3, rar: 'com', ground: true },
  besteiro:   { cost: 3, k: 'troop', n: 1, hp: 330, dmg: 105, hit: 1.2, spd: 1.6, rng: 6.0, r: 0.45, rar: 'rar', ground: true, shot: 'arrow' },
  berserkers: { cost: 5, k: 'troop', n: 3, hp: 270, dmg: 70, hit: 0.9, spd: 2.4, rng: 0.8, r: 0.42, rar: 'rar', ground: true },
  canhao:     { cost: 3, k: 'building', n: 1, hp: 600, life: 30, dmg: 70, hit: 0.8, spd: 0, rng: 5.5, r: 0.7, rar: 'com', ground: true, shot: 'ball', noair: true },
  besta:      { cost: 5, k: 'building', n: 1, hp: 900, life: 35, dmg: 40, hit: 0.3, spd: 0, rng: 6.8, r: 0.75, rar: 'epi', ground: true, shot: 'arrow' },
  flechas:    { cost: 3, k: 'spell', rad: 4.2, dmg: 115, tower: 0.35, rar: 'com' },
  bolafogo:   { cost: 4, k: 'spell', rad: 2.2, dmg: 640, tower: 0.3, rar: 'epi' },
  raio:       { cost: 3, k: 'spell', rad: 2.6, dmg: 330, tower: 0.4, rar: 'rar' },
};
export const MELEE_KIND = { ariete: 'blunt', golem: 'blunt', balao: 'fire' }, SPELL_KIND = { bolafogo: 'fire', raio: 'bolt', flechas: 'phys' }, SHOT_KIND = { arrow: 'phys', orb: 'magic', fire: 'fire', rock: 'blunt', ball: 'blunt' };
// progressao: troféus (o melhor que a conta ja teve) necessarios para usar cada carta. As restantes 8 sao as iniciais.
export const UNLOCK = { esqueletos: 50, canhao: 100, besteiro: 150, catapulta: 200, flechas: 300, balao: 400, berserkers: 550, dragao: 700, besta: 900, golem: 1200 };
export const unlockAt = (id) => UNLOCK[id] || 0;
export const CARD_IDS = Object.keys(CARDS);
export const DEFAULT_DECK = ['lanceiros', 'espadachim', 'arqueiros', 'cavaleiro', 'mago', 'ariete', 'bolafogo', 'raio'];
export const validDeck = (d) => Array.isArray(d) && d.length === 8 && new Set(d).size === 8 && d.every((c) => CARDS[c]);

const TOWER = {
  princess: { hp: 1400, dmg: 62, hit: 0.8, rng: 7.5, r: 1.1 },
  king: { hp: 2400, dmg: 80, hit: 1.0, rng: 7.0, r: 1.3 },
};

export function rng(seed) {                // mulberry32
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return f;
}

const dist = (a, b) => { const dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); };

export class Duel {
  // opts: { seed, decks: [deck0, deck1], level: 'easy'|'normal'|'hard', bot: true }
  constructor(opts) {
    this.seed = opts.seed >>> 0;
    this.rand = rng(this.seed);
    this.level = opts.level || 'normal';
    this.decks = opts.decks;
    this.tick = 0; this.ot = false; this.lastMult = 1; this.over = false; this.result = null;     // result: 0 ganhou a equipa 0, 1 a equipa 1, -1 empate
    this.units = []; this.projs = []; this.events = []; this.nid = 1;
    this.elixir = [START_ELIXIR, START_ELIXIR];
    this.hand = [0, 1].map((tm) => { const d = this.shuffle(this.decks[tm]); return { hand: d.slice(0, 4), queue: d.slice(4) }; });
    this.towers = [];
    for (const tm of [0, 1]) {
      const sy = tm === 0 ? 1 : -1, by = tm === 0 ? 25.2 : 6.8, ky = tm === 0 ? 28.8 : 3.2;
      this.towers.push(this.mkTower(tm, 'princess', 3.6, by), this.mkTower(tm, 'princess', 14.4, by), this.mkTower(tm, 'king', 9, ky));
    }
    this.crowns = [0, 0];
    this.botT = 40 + Math.floor(this.rand() * 30);            // 2-3 s antes da 1a jogada
    this.stats = { plays: [0, 0], dealt: [0, 0] };
  }
  shuffle(a) { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(this.rand() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; }
  mkTower(team, kind, x, y) { const s = TOWER[kind]; return { id: this.nid++, tower: true, kind, team, x, y, px: x, py: y, hp: s.hp, maxhp: s.hp, r: s.r, dmg: s.dmg, hit: s.hit, rng: s.rng, cd: 0.4 + (this.nid % 3) * 0.1, dead: false, tgt: 0 }; }
  get secsLeft() { return Math.max(0, MATCH_SECS + (this.ot ? OT_SECS : 0) - this.tick * TICK); }
  get mult() { return this.ot ? 3 : this.tick * TICK >= MATCH_SECS - 60 ? 2 : 1; }   // energia x2 no ultimo minuto, x3 na prorrogacao
  get doubleElixir() { return this.mult > 1; }
  ev(o) { this.events.push(o); }

  // zona onde a equipa pode largar tropas
  canPlace(team, x, y, spell) {
    if (x < 0.6 || x > W - 0.6 || y < 0.6 || y > H - 0.6) return false;
    if (spell) return true;
    if (team === 0) {
      if (y >= RIVER_Y + 1.6) return true;
      // faixa do inimigo desbloqueada se a torre dessa faixa caiu
      const lane = x < W / 2 ? 0 : 1, tw = this.towers[3 + lane];
      return tw.dead && y >= 11 && y < RIVER_Y - 1;
    }
    if (y <= RIVER_Y - 1.6) return true;
    const lane = x < W / 2 ? 0 : 1, tw = this.towers[lane];
    return tw.dead && y <= 21 && y > RIVER_Y + 1;
  }

  // joga a carta numa das 4 posicoes da mao (0-3). devolve true se foi jogada
  play(team, slot, x, y) {
    if (this.over) return false;
    const h = this.hand[team], id = h.hand[slot], c = CARDS[id];
    if (!c || this.elixir[team] < c.cost - 1e-9) return false;
    if (!this.canPlace(team, x, y, c.k === 'spell')) return false;
    this.elixir[team] -= c.cost;
    h.hand[slot] = h.queue.shift(); h.queue.push(id);
    this.stats.plays[team]++;
    if (c.k === 'spell') this.cast(team, id, c, x, y); else this.spawn(team, id, c, x, y);
    return true;
  }
  spawn(team, id, c, x, y) {
    const offs = c.n === 1 ? [[0, 0]] : c.n === 2 ? [[-0.55, 0], [0.55, 0]] : [[-0.7, 0.2], [0.7, 0.2], [0, -0.45]];
    for (const [ox, oy] of offs) {
      const u = { id: this.nid++, card: id, team, x: x + ox, y: y + oy, px: x + ox, py: y + oy, hp: c.hp, maxhp: c.hp, dmg: c.dmg, hit: c.hit, spd: c.spd, rng: c.rng, r: c.r,
        fly: !!c.fly, bld: c.k === 'building', life: c.life || 0, noair: !!c.noair, towers: !!c.towers, shot: c.shot || null, splash: c.splash || 0, cd: 0, dep: DEPLOY_SECS, tgt: 0, dead: false, face: team === 0 ? -1 : 1, atk: 0 };
      this.units.push(u);
    }
    this.ev({ k: 'deploy', x, y, team, card: id });
  }
  cast(team, id, c, x, y) {
    this.ev({ k: 'spell', card: id, x, y, team, rad: c.rad, t: this.tick });
    // o dano chega depois de 0,45 s (tempo de a bola cair)
    this.projs.push({ id: this.nid++, spell: id, team, x, y, px: x, py: y, dmg: c.dmg, tower: c.tower, rad: c.rad, delay: 0.45 });
  }

  enemyAlive(team) { return this.units.filter((u) => u.team !== team && !u.dead); }
  hurt(t, dmg, srcTeam, kind = 'phys') {
    if (t.dead) return;
    t.hp -= dmg; t.hurt = 0.18;
    this.ev({ k: 'hit', x: t.x, y: t.y, dmg: Math.round(dmg), tower: !!t.tower, id: t.id, team: t.team, dk: kind });
    if (t.hp <= 0) this.kill(t, srcTeam);
  }
  kill(t, srcTeam) {
    t.dead = true; t.hp = 0;
    if (t.tower) {
      this.ev({ k: 'tower', x: t.x, y: t.y, team: t.team, kind: t.kind, id: t.id });
      if (t.kind === 'king') { this.crowns[1 - t.team] = 3; this.finish(1 - t.team); }
      else this.crowns[1 - t.team] = Math.min(3, this.crowns[1 - t.team] + 1);
    } else this.ev({ k: 'death', x: t.x, y: t.y, team: t.team, card: t.card, fly: t.fly });
  }
  finish(winner) {
    if (this.over) return;
    this.over = true; this.result = winner;
    this.ev({ k: 'over', winner });
  }

  step() {
    if (this.over) return;
    this.tick++;
    const dt = TICK;
    // elixir
    const m = this.mult; if (m !== this.lastMult) { this.lastMult = m; if (m > 1) this.ev({ k: 'mult', m }); }
    const rate = m * dt / ELIXIR_SECS;
    for (const tm of [0, 1]) this.elixir[tm] = Math.min(MAX_ELIXIR, this.elixir[tm] + rate * (tm === 1 ? BOT_REGEN[this.level] ?? 1 : 1));
    for (const u of this.units) { u.px = u.x; u.py = u.y; if (u.hurt > 0) u.hurt -= dt; if (u.atk > 0) u.atk -= dt; }
    for (const t of this.towers) if (t.hurt > 0) t.hurt -= dt;
    this.botAI();
    this.updateUnits(dt);
    this.updateTowers(dt);
    this.updateProjs(dt);
    this.units = this.units.filter((u) => !u.dead);
    this.projs = this.projs.filter((p) => !p.done);
    if (this.ot && !this.over && this.crowns[0] !== this.crowns[1]) return this.finish(this.crowns[0] > this.crowns[1] ? 0 : 1);   // morte subita
    if (!this.over && !this.ot && this.tick * TICK >= MATCH_SECS) {
      if (this.crowns[0] === this.crowns[1]) { this.ot = true; this.ev({ k: 'ot' }); } else this.timeUp();
    } else if (!this.over && this.ot && this.tick * TICK >= MATCH_SECS + OT_SECS) this.timeUp();
  }
  timeUp() {
    if (this.crowns[0] !== this.crowns[1]) return this.finish(this.crowns[0] > this.crowns[1] ? 0 : 1);
    const hp = (tm) => this.towers.filter((t) => t.team === tm).reduce((a, t) => a + Math.max(0, t.hp), 0);
    const a = hp(0), b = hp(1);
    this.finish(Math.abs(a - b) < 1 ? -1 : a > b ? 0 : 1);
  }

  // alvo mais proximo que esta unidade pode atacar
  pickTarget(u) {
    const sight = u.rng > 2 ? u.rng + 1.5 : 6.5;
    let best = null, bd = 1e9;
    for (const e of this.units) {
      if (e.dead || e.team === u.team) continue;
      if (u.towers && !e.bld) continue;
      if (e.fly && (u.noair || !(u.rng > 1.5 || u.fly))) continue;      // so ranged e voadores atingem voadores
      const d = dist(u, e); if (d < bd && d <= sight) { bd = d; best = e; }
    }
    if (best) return best;
    for (const t of this.towers) {
      if (t.dead || t.team === u.team) continue;
      const d = dist(u, t) - (t.kind === 'king' ? 0.6 : 0);
      if (d < bd) { bd = d; best = t; }
    }
    return best;
  }

  updateUnits(dt) {
    const U = this.units;
    for (const u of U) {
      if (u.dead) continue;
      if (u.dep > 0) { u.dep -= dt; continue; }
      if (u.bld) { u.hp -= (u.maxhp / u.life) * dt; if (u.hp <= 0) { this.kill(u, -1); continue; } }
      if (u.cd > 0) u.cd -= dt;
      if (u.pend) { u.pend.left -= dt; if (u.pend.left <= 0) this.strike(u); if (u.dead) continue; }
      let t = u.tgt ? this.byId(u.tgt) : null;
      if (!t || t.dead || (!t.tower && dist(u, t) > (u.rng > 2 ? u.rng + 3 : 9))) t = null;
      if (!t || ((this.tick + u.id) % 8 === 0)) t = this.pickTarget(u) || t;
      u.tgt = t ? t.id : 0;
      if (!t) continue;
      const d = dist(u, t), reach = u.rng + u.r * 0.5 + (t.r || 0.4) * 0.85;
      if (u.atk > 0) continue;                                // a meio de um golpe: fica parado
      if (d <= reach) {
        if (u.cd <= 0) { u.cd = u.hit; this.attack(u, t); }
        continue;
      }
      if (!u.bld) this.moveToward(u, t, dt);
    }
    // separacao entre tropas terrestres (empurrao suave)
    for (let i = 0; i < U.length; i++) {
      const a = U[i]; if (a.dead || a.dep > 0 || a.bld) continue;
      for (let j = i + 1; j < U.length; j++) {
        const b = U[j]; if (b.dead || b.dep > 0 || b.bld || a.fly !== b.fly) continue;
        const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy, min = (a.r + b.r) * 0.85;
        if (d2 < min * min) {
          const d = Math.sqrt(d2) || 0.001, push = (min - d) * 0.5, nx = dx / d, ny = dy / d;
          if (d2 === 0) { a.x -= 0.02; b.x += 0.02; continue; }
          a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
        }
      }
    }
    for (const u of U) this.clampUnit(u);
  }
  byId(id) { for (const u of this.units) if (u.id === id) return u; for (const t of this.towers) if (t.id === id) return t; return null; }

  moveToward(u, t, dt) {
    let tx = t.x, ty = t.y;
    if (!u.fly) {
      const side = u.y > RIVER_Y ? 1 : -1, tside = ty > RIVER_Y ? 1 : -1, inRiver = Math.abs(u.y - RIVER_Y) < 1.5;
      if (side !== tside || inRiver) {                       // atravessa o rio so pela ponte mais proxima
        const bx = Math.abs(u.x - BRIDGES[0]) <= Math.abs(u.x - BRIDGES[1]) ? BRIDGES[0] : BRIDGES[1];
        tx = bx;
        ty = inRiver || Math.abs(u.x - bx) < 0.6 ? RIVER_Y + tside * 1.8 : RIVER_Y + side * 1.7;
      }
    }
    const dx = tx - u.x, dy = ty - u.y, d = Math.sqrt(dx * dx + dy * dy) || 1, s = Math.min(u.spd * dt, d);
    u.x += dx / d * s; u.y += dy / d * s;
    if (Math.abs(dx) > 0.05) u.face = dx > 0 ? 1 : -1;
  }
  clampUnit(u) {
    u.x = Math.max(0.4, Math.min(W - 0.4, u.x)); u.y = Math.max(0.4, Math.min(H - 0.4, u.y));
    if (!u.fly && Math.abs(u.y - RIVER_Y) < 1.05) {      // no rio so se pode estar na ponte
      const bx = Math.abs(u.x - BRIDGES[0]) <= Math.abs(u.x - BRIDGES[1]) ? BRIDGES[0] : BRIDGES[1];
      u.x = Math.max(bx - 0.85, Math.min(bx + 0.85, u.x));
    }
    for (const t of this.towers) {                      // nao entra dentro das torres
      if (t.dead || u.fly) continue;
      const dx = u.x - t.x, dy = u.y - t.y, d = Math.sqrt(dx * dx + dy * dy), min = t.r + u.r * 0.6;
      if (d < min && d > 0.001) { u.x = t.x + dx / d * min; u.y = t.y + dy / d * min; }
    }
  }

  // o golpe demora: levanta o braco (0,22 s) e so depois acerta ou larga o projetil
  attack(u, t) { u.atk = 0.5; u.pend = { tgt: t.id, left: 0.22 }; this.ev({ k: 'windup', id: u.id, card: u.card, team: u.team }); }
  strike(u) {
    const t = this.byId(u.pend.tgt); u.pend = null;
    if (!t || t.dead) return;
    if (u.shot) {
      const d0 = dist(u, t);
      this.projs.push({ id: this.nid++, from: u.id, team: u.team, x: u.x, y: u.y, px: u.x, py: u.y, tgt: t.id, dmg: u.dmg, spd: u.shot === 'rock' ? 8 : u.shot === 'fire' ? 9 : 14, shot: u.shot, splash: u.splash, d0, done: false });
      this.ev({ k: 'shoot', x: u.x, y: u.y, shot: u.shot, team: u.team, card: u.card });
    } else {
      this.ev({ k: 'swing', x: u.x, y: u.y, tx: t.x, ty: t.y, id: u.id, card: u.card, team: u.team });
      this.hurt(t, u.dmg, u.team, MELEE_KIND[u.card] || 'phys');
      if (u.splash) this.splashAt(t.x, t.y, u.splash, u.dmg * 0.6, u.team, t);
    }
  }
  splashAt(x, y, rad, dmg, team, skip, kind = 'phys') {
    for (const e of this.units) if (!e.dead && e.team !== team && e !== skip && Math.abs(e.x - x) < rad + e.r && Math.abs(e.y - y) < rad + e.r && dist({ x, y }, e) <= rad + e.r) this.hurt(e, dmg, team, kind);
  }

  updateTowers(dt) {
    for (const t of this.towers) {
      if (t.dead) continue;
      if (t.cd > 0) t.cd -= dt;
      let tg = t.tgt ? this.byId(t.tgt) : null;
      if (!tg || tg.dead || tg.team === t.team || dist(t, tg) > t.rng + tg.r) tg = null;
      if (!tg) { let bd = 1e9; for (const e of this.units) if (!e.dead && e.team !== t.team && e.dep <= 0.4) { const d = dist(t, e); if (d <= t.rng + e.r && d < bd) { bd = d; tg = e; } } }
      t.tgt = tg ? tg.id : 0;
      if (tg && t.cd <= 0) {
        t.cd = t.hit;
        this.projs.push({ id: this.nid++, from: t.id, team: t.team, x: t.x, y: t.y, px: t.x, py: t.y, tgt: tg.id, dmg: t.dmg, spd: 16, shot: 'bolt', done: false });
        this.ev({ k: 'shoot', x: t.x, y: t.y, shot: 'bolt', team: t.team, tower: t.id });
      }
    }
  }

  updateProjs(dt) {
    for (const p of this.projs) {
      p.px = p.x; p.py = p.y;
      if (p.spell) {
        p.delay -= dt; if (p.delay > 0) continue;
        p.done = true;
        for (const e of this.units) if (!e.dead && e.team !== p.team && dist(p, e) <= p.rad + e.r * 0.6) this.hurt(e, p.dmg, p.team, SPELL_KIND[p.spell]);
        for (const t of this.towers) if (!t.dead && t.team !== p.team && dist(p, t) <= p.rad + t.r * 0.6) this.hurt(t, p.dmg * p.tower, p.team, SPELL_KIND[p.spell]);
        this.ev({ k: 'boom', x: p.x, y: p.y, rad: p.rad, card: p.spell, team: p.team });
        continue;
      }
      const t = this.byId(p.tgt);
      if (!t || t.dead) { p.done = true; continue; }
      const dx = t.x - p.x, dy = t.y - p.y, d = Math.sqrt(dx * dx + dy * dy), s = p.spd * dt;
      if (d <= s + (t.r || 0.3) * 0.6) {
        p.done = true; this.hurt(t, p.dmg, p.team, SHOT_KIND[p.shot] || 'phys');
        if (p.splash) { this.splashAt(t.x, t.y, p.splash, p.dmg * 0.55, p.team, t, SHOT_KIND[p.shot] || 'phys'); this.ev({ k: 'splash', x: t.x, y: t.y, rad: p.splash, shot: p.shot }); }
      } else { p.x += dx / d * s; p.y += dy / d * s; p.ang = dx / d; p.angy = dy / d; }
    }
  }

  // ---------- adversario controlado pelo computador (equipa 1) ----------
  botAI() {
    if (this.level === 'none' || this.over) return;
    if (--this.botT > 0) return;
    const L = this.level, el = this.elixir[1], h = this.hand[1].hand;
    const wait = L === 'easy' ? 60 : L === 'hard' ? 16 : 26;            // passos entre jogadas
    this.botT = wait + Math.floor(this.rand() * wait);
    // 1) ameaca: tropas do jogador do lado do bot
    const threats = this.units.filter((u) => u.team === 0 && u.y < RIVER_Y + 1 && !u.dead);
    let best = -1, why = '';
    const aff = (i) => CARDS[h[i]].cost <= el;
    if (threats.length) {
      const big = threats.reduce((m, u) => (u.maxhp > m.maxhp ? u : m), threats[0]);
      const spells = [0, 1, 2, 3].filter((i) => aff(i) && CARDS[h[i]].k === 'spell');
      const cluster = threats.filter((u) => dist(u, big) < 2.4).length;
      if (spells.length && (cluster >= 3 || big.hp > 600) && L !== 'easy') { best = spells[0]; why = 'spell'; this.botTarget = { x: big.x, y: big.y }; }
      else { const tr = [0, 1, 2, 3].filter((i) => aff(i) && CARDS[h[i]].k !== 'spell'); if (tr.length) { best = tr[Math.floor(this.rand() * tr.length)]; why = 'def'; this.botTarget = { x: big.x + (this.rand() - 0.5) * 2, y: Math.max(2, big.y - 3) }; } }
    } else if (el >= (L === 'hard' ? 5 : L === 'easy' ? 9 : 6)) {
      const tr = [0, 1, 2, 3].filter((i) => aff(i) && CARDS[h[i]].k === 'troop');
      if (tr.length) { best = tr.reduce((m, i) => (CARDS[h[i]].cost > CARDS[h[m]].cost ? i : m), tr[0]); why = 'atk'; const lane = this.rand() < 0.5 ? 0 : 1; this.botTarget = { x: BRIDGES[lane] + (this.rand() - 0.5), y: 11 + this.rand() * 2 }; }
    }
    if (best < 0) { this.botT = 8; return; }
    const tg = this.botTarget;
    if (CARDS[h[best]].k === 'building') tg.y = Math.max(5, Math.min(12, tg.y - 3));
    this.play(1, best, Math.max(0.8, Math.min(W - 0.8, tg.x)), Math.max(1, Math.min(H - 1, tg.y)));
  }
}

export const cardCost = (id) => CARDS[id]?.cost ?? 0;
// repete uma partida completa a partir de jogadas registadas [{t: passo, s: slot, x, y}]
export const makeDuel = (seed, level, deck) => new Duel({ seed, level, decks: [deck, shuffleDeck(DEFAULT_DECK, seed)] });
export function simulate({ seed, level, deck, plays }) {
  const g = makeDuel(seed, level, deck);
  let i = 0;
  const list = [...plays].sort((a, b) => a.t - b.t);
  const max = ((MATCH_SECS + OT_SECS) / TICK) + 5;
  while (!g.over && g.tick < max) {
    while (i < list.length && list[i].t <= g.tick) { const p = list[i++]; g.play(0, p.s, p.x, p.y); }
    g.step(); g.events.length = 0;
  }
  return { result: g.result, crowns: g.crowns, ticks: g.tick, plays: g.stats.plays[0] };
}
export function shuffleDeck(d, seed) { const r = rng((seed ^ 0x9e3779b9) >>> 0); const a = d.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
