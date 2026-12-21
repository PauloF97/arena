// Jogos de 2 jogadores: Galo (melhor de 3) e Moinho.
export function duelViews({ t, esc, avatar, turnBanner, S }) {
  const plate = (room, g, seat, you, mid) => {
    const p = room.players[seat], turn = g.turn === seat;
    const ring = turn && room.deadline ? `data-ring="${room.deadline}" data-total="${Math.max(500, room.deadline - Date.now())}"` : '';
    return `<div class="dpl ${turn ? 'turn' : ''}"><span class="avwrap ${turn ? 'ring' : ''}" ${ring}>${avatar(p.name, { bot: p.bot, size: 'sm', av: p.av, fx: p.fx })}</span>
      <b>${esc(p.name)}${you ? ` (${t('you')})` : ''}</b><span class="dsp"></span>${mid(seat)}</div>`;
  };

  /* ---------- Galo ---------- */
  function galoView(room, g) {
    const me = g.you, opp = 1 - me, mv = new Set(g.moves || []), mine = g.turn === me;
    const sym = (s) => (s === 0 ? 'X' : 'O');
    const cells = g.board.map((v, i) => `<button class="gc ${v === null ? '' : 's' + v} ${mine && mv.has(i) ? 'can' : ''} ${g.last?.i === i ? 'new' : ''}" data-act="gcell" data-i="${i}" ${mine && mv.has(i) ? '' : 'tabindex="-1"'} aria-label="${i + 1}">${v === null ? '' : `<span>${sym(v)}</span>`}</button>`).join('');
    const prev = g.prev && !g.done && g.prev.round === g.round - 1
      ? `<p class="tag center galo-prev">${g.prev.winner === null ? t('galo.rounddraw') : g.prev.winner === me ? t('galo.roundwon') : t('galo.roundlost')}</p>` : '<p class="tag center galo-prev">&nbsp;</p>';
    const mid = (seat) => `<span class="gsym s${seat}">${sym(seat)}</span><span class="gwins" title="${t('galo.wins')}">${[0, 1].map((k) => `<i class="${k < g.wins[seat] ? 'on' : ''}"></i>`).join('')}</span>`;
    const banner = turnBanner({ ...g, hand: [], trick: [] }, room, t('turn.galo'), room.id);
    return `${plate(room, g, opp, false, mid)}${banner}<div class="galowrap"><div class="gboard">${cells}</div></div>${prev}${plate(room, g, me, true, mid)}
      <p class="tag center">${t('galo.round', { n: Math.min(g.round, 5) })} · ${t('galo.legend')}</p>`;
  }

  /* ---------- Moinho ---------- */
  const OFF = [6, 24, 42];
  const xy = (p) => { const r = p >> 3, k = p & 7, o = OFF[r], m = 50, f = 100 - o; const X = [o, m, f, f, f, m, o, o][k], Y = [o, o, o, m, f, f, f, m][k]; return [X, Y]; };
  function moinhoView(room, g) {
    const me = g.you, opp = 1 - me, mine = g.turn === me, mv = g.moves || [];
    const phase = g.rem ? 'rem' : g.hand[me] > 0 ? 'place' : 'move';
    const froms = new Set(mv.filter((m) => m.t === 'move').map((m) => m.from));
    const sel = S.msel != null && froms.has(S.msel) ? S.msel : null;
    const tos = new Set(phase === 'place' ? mv.map((m) => m.to) : phase === 'move' && sel != null ? mv.filter((m) => m.from === sel).map((m) => m.to) : []);
    const rem = new Set(phase === 'rem' ? mv.map((m) => m.at) : []);
    const sq = [0, 1, 2].map((r) => `<rect x="${OFF[r]}" y="${OFF[r]}" width="${100 - 2 * OFF[r]}" height="${100 - 2 * OFF[r]}" class="ml"/>`).join('');
    const spokes = [1, 3, 5, 7].map((k) => { const [x1, y1] = xy(k), [x2, y2] = xy(16 + k); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="ml"/>`; }).join('');
    const pts = g.board.map((v, i) => {
      const [x, y] = xy(i), cls = ['mp'];
      if (v !== null) cls.push(v === 0 ? 'w' : 'b');
      if (sel === i) cls.push('sel');
      if (mine && phase === 'move' && froms.has(i) && sel !== i) cls.push('can');
      if (rem.has(i)) cls.push('rem');
      if (g.last && (g.last.to === i || g.last.from === i)) cls.push('trail');
      const hint = tos.has(i) && v === null;
      const act = (mine && (hint || rem.has(i) || froms.has(i))) ? 'data-act="mcell"' : '';
      return `<g class="mpt ${act ? 'tap' : ''}" ${act} data-i="${i}">${v === null && !hint ? `<circle cx="${x}" cy="${y}" r="1.7" class="mdot"/>` : ''}${hint ? `<circle cx="${x}" cy="${y}" r="3.2" class="mhint"/>` : ''}${v !== null ? `<circle cx="${x}" cy="${y}" r="4.6" class="${cls.join(' ')}"/>` : ''}<circle cx="${x}" cy="${y}" r="6.5" class="mhit"/></g>`;
    }).join('');
    const mid = (seat) => `<span class="mhand" title="${t('moinho.hand')}">${Array.from({ length: g.hand[seat] }, () => `<i class="${seat === 0 ? 'w' : 'b'}"></i>`).join('')}</span><small>${t('moinho.pieces', { n: g.counts[seat] })}</small>`;
    const text = phase === 'rem' ? t('turn.moinhorem') : phase === 'place' ? t('turn.moinhoplace') : g.counts[me] === 3 ? t('turn.moinhofly') : t('turn.moinhomove');
    const banner = turnBanner({ ...g, hand: [], trick: [] }, room, text, room.id);
    return `${plate(room, g, opp, false, mid)}${banner}<div class="moinhowrap"><svg class="mboard" viewBox="0 0 100 100" role="img" aria-label="${t('game.moinho')}">${sq}${spokes}${pts}</svg></div>${plate(room, g, me, true, mid)}
      <p class="tag center">${t('moinho.legend')}</p>`;
  }
  return { galoView, moinhoView };
}
