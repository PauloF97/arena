// Impostor ("Fakeit"): ecrã online (mesa de amigos / treino) + modo "um só telemóvel" (passar o telemóvel).
import { CATS, pickWord, norm } from './impostor-data.js';
import { charSvg } from './impostor-art.js';

const maxImp = (n) => Math.max(1, Math.min(3, Math.floor((n - 1) / 2)));
export const TALKS = [60, 90, 120, 180];
const fmtT = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

export function impViews({ t, esc, avatar, S, send, render, toast, sfx }) {
  const nm = (room, s) => esc((room.players[s]?.name ?? `#${s + 1}`).replace(' 🤖', ''));
  const av = (room, s, size = 'sm', mask = false) => `<span class="imp-ch ${size}">${charSvg(s, { mask })}</span>`;
  const catName = (id) => t('imp.cat.' + id);
  const catIcon = (id) => CATS.find((c) => c.id === id)?.icon ?? '❓';
  const clock = (g) => `<div class="imp-clock"><b data-cd="${g.end}">${Math.max(0, Math.ceil((g.end - Date.now()) / 1000))}</b><small>s</small></div>`;
  const bar = (g) => `<div class="st-bar"><i data-dl="${g.end}" data-total="${Math.max(500, g.end - g.start)}"></i></div>`;
  const draft = (key) => { if (S.impDraft?.key !== key) S.impDraft = { key, v: '' }; return S.impDraft.v; };

  /* ----- a minha carta (papel + palavra) ----- */
  function myCard(g) {
    if (g.role === 'imp') {
      const cat = g.cat ? `<small>${t('imp.catis', { c: `${catIcon(g.cat)} ${catName(g.cat)}` })}</small>` : `<small>${t('imp.nohint')}</small>`;
      return `<div class="imp-card imp"><span class="imp-ch xl">${charSvg(g.you, { mask: true })}</span><div><b>${t('imp.you.imp')}</b>${cat}<small>${g.k > 1 ? t('imp.others', { n: g.k - 1 }) : ''}</small></div></div>`;
    }
    return `<div class="imp-card crew"><span class="imp-ch xl">${charSvg(g.you, { lens: true })}</span><div><small>${t('imp.word')} · ${catIcon(g.cat)} ${catName(g.cat)}</small><b class="imp-word">${esc(g.word)}</b></div></div>`;
  }
  const cluesList = (room, g, withTurn) => `<div class="imp-clues">${g.order.map((s) => {
    const c = g.clues.find((x) => x.s === s), now = withTurn && g.turn === s;
    return `<div class="imp-cl ${now ? 'now' : ''} ${s === g.you ? 'imp-mine' : ''}">${av(room, s)}<span class="n">${nm(room, s)}</span><span class="w">${c ? (c.w ? esc(c.w) : '<i>—</i>') : now ? '<i class="dots">…</i>' : ''}</span></div>`;
  }).join('')}</div>`;
  const head = (g, label) => `<div class="imp-head"><div><b>${label}</b><small>${t('imp.info', { n: g.n, k: g.k })}</small></div>${clock(g)}</div>${bar(g)}`;

  /* ----- fases ----- */
  function clues(room, g) {
    const mine = g.turn === g.you, key = `clue:${room.id}`, v = draft(key);
    const act = mine
      ? `<div class="imp-say"><input class="imp-in" data-k="clue" value="${esc(v)}" maxlength="20" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="send" placeholder="${esc(g.role === 'imp' ? t('imp.clue.ph.imp') : t('imp.clue.ph'))}"><button class="btn" data-act="imp-clue">${t('imp.send')}</button></div><p class="tag center">${t('imp.clue.rule')}</p>`
      : `<p class="imp-wait">${t('imp.waiting', { name: g.turn == null ? '…' : nm(room, g.turn) })}</p>`;
    return `${head(g, t('imp.p.clues'))}${myCard(g)}${cluesList(room, g, true)}${act}`;
  }
  function talk(room, g) {
    const me = g.ready.includes(g.you), humans = room.players.filter((p) => p && !p.bot).length;
    return `${head(g, t('imp.p.talk'))}${myCard(g)}${cluesList(room, g, false)}
      <p class="tag center">💬 ${t('imp.talk.t')}</p>
      <div class="row center"><button class="btn ${me ? 'ghost' : ''}" data-act="imp-ready">${me ? '✓ ' + t('imp.ready.on') : t('imp.ready')} <small>${g.ready.length}/${humans}</small></button></div>`;
  }
  function vote(room, g) {
    const btns = room.players.map((p, s) => (s === g.you ? '' : `<button class="imp-vb ${g.mine === s ? 'on' : ''}" data-act="imp-vote" data-s="${s}">${av(room, s, 'lg')}<b>${nm(room, s)}</b><small>${g.clues.find((c) => c.s === s)?.w ? esc(g.clues.find((c) => c.s === s).w) : '—'}</small><i class="dot ${g.voted[s] ? 'ok' : ''}" title="${t('imp.voted')}"></i></button>`)).join('');
    return `${head(g, t('imp.p.vote'))}${myCard(g)}<p class="tag center">${t(g.k > 1 ? 'imp.vote.t2' : 'imp.vote.t', { k: g.k })}</p><div class="imp-votes">${btns}</div>
      <div class="row center"><button class="btn ghost sm ${g.mine === -1 ? 'on' : ''}" data-act="imp-vote" data-s="-1">${t('imp.skip')}</button></div>`;
  }
  function guess(room, g) {
    const key = `guess:${room.id}`, v = draft(key);
    const who = g.accused.map((s) => nm(room, s)).join(', ');
    const box = g.canGuess
      ? `<p class="imp-wait">${t('imp.guess.you')}</p><div class="imp-say"><input class="imp-in" data-k="guess" value="${esc(v)}" maxlength="24" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="send" placeholder="${esc(t('imp.guess.ph'))}"><button class="btn" data-act="imp-guess">${t('imp.guess.go')}</button></div>`
      : `<p class="imp-wait">${t('imp.guess.wait', { who })}</p>`;
    return `${head(g, t('imp.p.guess'))}${myCard(g)}<div class="imp-caught">🎭 ${t('imp.caught', { who })}</div>${box}`;
  }
  function reveal(room, g) {
    const r = g.reveal, win = (r.winner === 'imp') === (g.role === 'imp');
    const why = t('imp.why.' + r.reason, { word: esc(g.word) });
    const impChips = r.imp.map((s) => `<span class="imp-chip">${av(room, s, 'sm', true)}<b>${nm(room, s)}</b></span>`).join('');
    const rows = room.players.map((p, s) => {
      const vt = r.votes[s], gs = r.guesses[s];
      return `<div class="imp-rv ${r.imp.includes(s) ? 'bad' : ''} ${s === g.you ? 'imp-mine' : ''}">${av(room, s, 'sm', r.imp.includes(s))}<span class="n">${nm(room, s)}${r.imp.includes(s) ? ' 🎭' : ''}</span><span class="c">${esc(g.clues.find((c) => c.s === s)?.w || '—')}</span><span class="v">${t('imp.votes', { n: r.tally[s] })}${r.accused.includes(s) ? ' ⚠️' : ''}</span>${gs ? `<span class="gs ${gs.ok ? 'ok' : ''}">${gs.ok ? '✓' : '✗'} ${esc(gs.w)}</span>` : ''}</div>`;
    }).join('');
    return `<div class="imp-head"><div><b>${t('imp.p.reveal')}</b></div></div>
      <div class="imp-banner ${win ? 'win' : 'lose'}">${win ? '🏆 ' + t('imp.win') : '🎭 ' + t('imp.lose')}<small>${r.winner === 'imp' ? t('imp.win.imp') : t('imp.win.crew')}</small></div>
      <p class="imp-why">${why}</p><div class="imp-chips">${impChips}</div>
      <div class="imp-word-reveal">${catIcon(g.cat)} ${catName(g.cat)} · <b>${esc(g.word)}</b></div><div class="imp-rvs">${rows}</div>`;
  }
  const impView = (room, g) => `<div class="impwrap">${g.phase === 'clues' ? clues(room, g) : g.phase === 'talk' ? talk(room, g) : g.phase === 'vote' ? vote(room, g) : g.phase === 'guess' ? guess(room, g) : reveal(room, g)}</div>`;

  /* ----- sala de espera da mesa ----- */
  function impWait(room) {
    const me = S.room.seat, cd = room.status === 'countdown', humans = room.players.filter((p) => p && !p.bot).length;
    const slots = room.players.map((p, s) => (p ? `<div class="imp-slot ${s === me ? 'imp-me' : ''}">${av(room, s, 'xl')}<b>${esc(p.name)}${s === me ? ` (${t('you')})` : ''}</b></div>` : `<div class="imp-slot empty"><span class="av lg empty">＋</span><b>${t('fr.free')}</b></div>`)).join('');
    const o = room.imp ?? {};
    const share = navigator.share ? `<button class="btn sm ghost" data-act="fr-share" data-code="${esc(room.code)}">💬 ${t('fr.share')}</button>` : '';
    const start = room.hostMine
      ? `<button class="btn big" data-act="fstart" ${cd ? 'disabled' : ''}>${cd ? t('fr.starting') : t('fr.start', { h: humans, b: room.seats - humans })}</button><p class="tag center">${t('fr.start.hint')}</p>`
      : `<p class="tag center">${cd ? t('fr.starting') : t('fr.wait.host', { name: esc(room.host ?? '') })}</p>`;
    return `<div class="waitroom friends"><div class="codebox"><small>${t('code.share')}</small><b>${esc(room.code)}</b><button class="btn sm ghost" data-act="copy" data-code="${esc(room.code)}">${t('code.copy')}</button>${share}</div>
      <div class="imp-rules"><span>👥 ${t('imp.seats', { n: room.seats })}</span><span>🎭 ${t('imp.nimp', { n: o.k ?? 1 })}</span><span>💡 ${t(o.hints ? 'imp.hints.on' : 'imp.hints.off')}</span><span>⏱ ${fmtT(o.talk ?? 90)}</span></div>
      <div class="imp-slots">${slots}</div>${cd ? `<p class="waitmsg center"><b data-cd="${room.countdownEnd}">5</b></p>` : ''}${start}
      <div class="row center"><button class="btn ghost" data-act="leave">${t('fr.leave')}</button></div></div>`;
  }

  /* ----- modo um só telemóvel ----- */
  const newLocal = () => ({ step: 'setup', names: ['', '', ''], k: 1, hints: true, talk: 120, cats: [], i: 0, show: false });
  const L = () => (S.impLocal ??= newLocal());
  const lname = (l, i) => (l.names[i] || '').trim() || t('imp.player', { n: i + 1 });
  function deal(l) {
    const n = l.names.length, ids = l.cats.length ? l.cats : CATS.map((c) => c.id), { cat, entry } = pickWord(Math.random, ids);
    const order = [...Array(n).keys()].sort(() => Math.random() - 0.5), imp = Array(n).fill(false);
    order.slice(0, Math.min(l.k, maxImp(n))).forEach((s) => (imp[s] = true));
    Object.assign(l, { cat, word: entry.w, imp, first: Math.floor(Math.random() * n), i: 0, show: false, step: 'pass', start: 0, shown: false });
  }
  function localView() {
    const l = L(), n = l.names.length;
    if (l.step === 'setup') {
      const rows = l.names.map((v, i) => `<div class="imp-nrow"><span class="imp-ch sm">${charSvg(i)}</span><input class="imp-name" data-i="${i}" value="${esc(v)}" maxlength="14" placeholder="${esc(t('imp.player', { n: i + 1 }))}" autocomplete="off">${n > 3 ? `<button class="imp-x" data-act="imp-l-del" data-i="${i}" aria-label="✕">✕</button>` : ''}</div>`).join('');
      const cats = CATS.map((c) => `<button type="button" class="imp-cat ${!l.cats.length || l.cats.includes(c.id) ? 'on' : ''}" data-act="imp-l-cat" data-c="${c.id}">${c.icon} ${catName(c.id)}</button>`).join('');
      const kmax = maxImp(n);
      return `<div class="impwrap"><div class="imp-head"><div><b>📱 ${t('imp.local')}</b><small>${t('imp.local.d')}</small></div></div>
        <div class="imp-set"><h4>${t('imp.players')}</h4>${rows}${n < 10 ? `<button class="imp-add" data-act="imp-l-add">＋ ${t('imp.addp')}</button>` : ''}</div>
        <div class="imp-set"><h4>${t('imp.nimp.l')}</h4><div class="imp-step"><button data-act="imp-l-k" data-d="-1" ${l.k <= 1 ? 'disabled' : ''}>−</button><b>${Math.min(l.k, kmax)}</b><button data-act="imp-l-k" data-d="1" ${l.k >= kmax ? 'disabled' : ''}>＋</button></div><small class="dim">${t('imp.nimp.max', { m: kmax })}</small></div>
        <div class="imp-set"><h4>${t('imp.talk.l')}</h4><div class="imp-opts">${TALKS.map((s) => `<button class="imp-cat ${l.talk === s ? 'on' : ''}" data-act="imp-l-talk" data-s="${s}">${fmtT(s)}</button>`).join('')}</div></div>
        <div class="imp-set"><button class="imp-tg ${l.hints ? 'on' : ''}" data-act="imp-l-hints"><span>💡 ${t('imp.hints.l')}</span><i></i></button><small class="dim">${t('imp.hints.d')}</small></div>
        <div class="imp-set"><h4>${t('imp.cats')}</h4><div class="imp-opts">${cats}</div></div>
        <div class="row center"><button class="btn big" data-act="imp-l-go">${t('imp.start')}</button><button class="btn ghost" data-act="imp-l-exit">${t('res.back')}</button></div></div>`;
    }
    if (l.step === 'pass') {
      const name = esc(lname(l, l.i));
      return `<div class="impwrap center"><div class="imp-pass"><span class="imp-ch big">${charSvg(l.i)}</span><h3>${t('imp.pass', { n: name })}</h3><p class="tag">${t('imp.pass.d')}</p>
        ${l.show ? roleCard(l) : `<button class="btn big" data-act="imp-l-show">👁 ${t('imp.see')}</button>`}
        ${l.show ? `<button class="btn" data-act="imp-l-next">${l.i + 1 < n ? t('imp.next') : t('imp.done')}</button>` : ''}</div>
        <p class="dim center">${l.i + 1}/${n}</p></div>`;
    }
    if (l.step === 'play') {
      if (!l.start) l.start = Date.now() + l.talk * 1000;
      return `<div class="impwrap center"><div class="imp-head"><div><b>${t('imp.local.play')}</b><small>${t('imp.info', { n, k: Math.min(l.k, maxImp(n)) })}</small></div>${clock({ end: l.start })}</div>${bar({ end: l.start, start: l.start - l.talk * 1000 })}
        <div class="imp-pass"><span class="imp-ch big">${charSvg(l.first)}</span><h3>${t('imp.first', { n: esc(lname(l, l.first)) })}</h3><p class="tag">${t('imp.local.how')}</p></div>
        <div class="row center"><button class="btn big" data-act="imp-l-reveal">${t('imp.reveal')}</button></div></div>`;
    }
    const imps = l.imp.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
    return `<div class="impwrap center"><div class="imp-chips">${imps.map((i) => `<span class="imp-ch big">${charSvg(i, { mask: true })}</span>`).join('')}</div><div class="imp-banner lose">🎭 ${t('imp.l.who')}<small>${imps.map((i) => esc(lname(l, i))).join(' · ')}</small></div>
      <div class="imp-word-reveal">${catIcon(l.cat)} ${catName(l.cat)} · <b>${esc(l.word)}</b></div>
      <div class="row center"><button class="btn" data-act="imp-l-again">${t('imp.again')}</button><button class="btn ghost" data-act="imp-l-exit">${t('res.back')}</button></div></div>`;
  }
  function roleCard(l) {
    if (l.imp[l.i]) return `<div class="imp-card imp"><span class="imp-ch xl">${charSvg(l.i, { mask: true })}</span><div><b>${t('imp.you.imp')}</b>${l.hints ? `<small>${t('imp.catis', { c: `${catIcon(l.cat)} ${catName(l.cat)}` })}</small>` : `<small>${t('imp.nohint')}</small>`}</div></div>`;
    return `<div class="imp-card crew"><span class="imp-ch xl">${charSvg(l.i, { lens: true })}</span><div><small>${t('imp.word')} · ${catIcon(l.cat)} ${catName(l.cat)}</small><b class="imp-word">${esc(l.word)}</b></div></div>`;
  }

  /* ----- cliques ----- */
  function click(a, el) {
    const g = S.room?.game, local = S.impLocal;
    if (a === 'imp-clue') { const v = S.impDraft?.v ?? ''; if (v.trim()) send({ t: 'act', a: { t: 'clue', w: v } }), S.impDraft = null; return true; }
    if (a === 'imp-guess') { const v = S.impDraft?.v ?? ''; if (v.trim()) send({ t: 'act', a: { t: 'guess', w: v } }), S.impDraft = null; return true; }
    if (a === 'imp-ready') { send({ t: 'act', a: { t: 'ready' } }); sfx?.chip?.(); return true; }
    if (a === 'imp-vote') { send({ t: 'act', a: { t: 'vote', seat: Number(el.dataset.s) } }); sfx?.chip?.(); return true; }
    if (a === 'imp-local') { S.impLocal = newLocal(); S.view = 'imp-local'; render(); return true; }
    if (!local) return false;
    const l = local;
    if (a === 'imp-l-add') { if (l.names.length < 10) l.names.push(''); }
    else if (a === 'imp-l-del') { l.names.splice(Number(el.dataset.i), 1); l.k = Math.min(l.k, maxImp(l.names.length)); }
    else if (a === 'imp-l-k') l.k = Math.max(1, Math.min(maxImp(l.names.length), l.k + Number(el.dataset.d)));
    else if (a === 'imp-l-talk') l.talk = Number(el.dataset.s);
    else if (a === 'imp-l-hints') l.hints = !l.hints;
    else if (a === 'imp-l-cat') { const c = el.dataset.c, all = CATS.map((x) => x.id); let sel = l.cats.length ? l.cats : all.slice(); sel = sel.includes(c) ? sel.filter((x) => x !== c) : [...sel, c]; l.cats = sel.length === all.length || !sel.length ? [] : sel; }
    else if (a === 'imp-l-go') { if (l.names.length < 3) return true; deal(l); sfx?.chip?.(); }
    else if (a === 'imp-l-show') { l.show = true; sfx?.chip?.(); }
    else if (a === 'imp-l-next') { l.show = false; l.i++; if (l.i >= l.names.length) { l.step = 'play'; l.start = 0; } }
    else if (a === 'imp-l-reveal') l.step = 'end';
    else if (a === 'imp-l-again') deal(l);
    else if (a === 'imp-l-exit') { S.impLocal = null; S.view = 'lobby'; }
    else return false;
    render(); return true;
  }
  function onInput(e) {
    const el = e.target;
    if (el.classList?.contains('imp-in')) { S.impDraft = { key: S.impDraft?.key, v: el.value }; return true; }
    if (el.classList?.contains('imp-name') && S.impLocal) { S.impLocal.names[Number(el.dataset.i)] = el.value; return true; }
    return false;
  }
  function onKey(e) {
    if (e.key !== 'Enter' || !e.target.classList?.contains('imp-in')) return false;
    e.preventDefault(); document.querySelector(e.target.dataset.k === 'guess' ? '[data-act=imp-guess]' : '[data-act=imp-clue]')?.click(); return true;
  }
  return { impView, impWait, localView, click, onInput, onKey, norm };
}
