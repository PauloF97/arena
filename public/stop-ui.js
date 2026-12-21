// Stop (Adedonha): folha de respostas, revisão com contestação.
export const normW = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
export const okWord = (w, letter) => { const n = normW(w); return n.length >= 2 && n[0] === String(letter).toLowerCase(); };

export function stopViews({ t, esc, avatar, S }) {
  const cats = (g) => g.cats.map((c) => t('stop.c.' + c));
  const nm = (room, s) => esc(room.players[s]?.name ?? `#${s + 1}`);
  const totals = (room, g, extra) => {
    const order = g.totals.map((v, s) => [v, s]).sort((a, b) => b[0] - a[0]);
    return `<div class="stoptot">${order.map(([v, s]) => `<div class="${s === g.you ? 'mine' : ''}">${avatar(room.players[s].name, { bot: room.players[s].bot, size: 'sm', av: room.players[s].av, fx: room.players[s].fx })}<span>${nm(room, s)}</span>${extra ? `<em>+${extra[s]}</em>` : ''}<b>${v}</b></div>`).join('')}</div>`;
  };
  const head = (g, label) => `<div class="stophead"><div class="stoprd">${t('stop.round', { a: g.round, b: g.rounds })}<small>${label}</small></div><div class="stopletter" aria-label="${t('stop.letter')}">${esc(g.letter)}</div></div>
    ${g.end ? `<div class="stoptimer"><i data-dl="${g.end}" data-total="${Math.max(500, g.end - g.start)}"></i></div>` : ''}`;

  function write(room, g) {
    const key = `${room.id}:${g.round}`;
    if (!S.stopDraft || S.stopDraft.key !== key) S.stopDraft = { key, vals: g.mine.slice() };
    const vals = S.stopDraft.vals, labels = cats(g), ready = vals.every((v) => okWord(v, g.letter));
    const rows = labels.map((l, i) => `<label class="strow ${okWord(vals[i], g.letter) ? 'ok' : ''}"><span>${esc(l)}</span><input class="stin" data-i="${i}" value="${esc(vals[i])}" maxlength="24" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="${i === labels.length - 1 ? 'done' : 'next'}" placeholder="${esc(g.letter)}…"></label>`).join('');
    const stopper = g.stopper != null ? `<div class="banner turn stopalert">✋ ${t('stop.stopped', { name: g.stopper === g.you ? t('you') : nm(room, g.stopper) })}</div>` : '';
    const rivals = room.players.map((p, s) => (s === g.you ? '' : `<span class="stoprv">${avatar(p.name, { bot: p.bot, size: 'sm', av: p.av, fx: p.fx })}<i>${nm(room, s)}</i><b data-fill="${s}">${g.filled[s]}/${g.cats.length}</b></span>`)).join('');
    return `${head(g, t('stop.write'))}${stopper}<div class="stopsheet">${rows}</div>
      <button class="stopbtn" data-act="stopgo" ${ready && g.stopper == null ? '' : 'disabled'}>✋ ${t('stop.go')}</button>
      <p class="tag center stophint">${t('stop.hint', { l: esc(g.letter) })}</p><div class="stoprivals">${rivals}</div>`;
  }

  function review(room, g) {
    const labels = cats(g);
    const blocks = labels.map((l, c) => `<div class="stopcat"><h4>${esc(l)}</h4>${g.answers.map((row, s) => {
      const w = row[c], v = g.votes[s][c], pts = g.pts[s][c], dead = w && pts === 0 && v.need > 0 && v.n >= v.need;
      const can = s !== g.you && w;
      return `<div class="stopans ${s === g.you ? 'mine' : ''} ${dead ? 'dead' : ''}"><span class="who">${avatar(room.players[s].name, { bot: room.players[s].bot, size: 'sm', av: room.players[s].av, fx: room.players[s].fx })}</span><span class="wn">${nm(room, s)}</span><span class="w">${w ? esc(w) : '<i>—</i>'}</span><b class="pts p${pts}">${pts ? '+' + pts : '0'}</b>${can ? `<button class="flag ${v.me ? 'on' : ''}" data-act="stopflag" data-s="${s}" data-c="${c}" title="${t('stop.contest')}">⚑${v.n ? `<small>${v.n}${v.need ? '/' + v.need : ''}</small>` : ''}</button>` : '<span class="flag ph"></span>'}</div>`;
    }).join('')}</div>`).join('');
    return `${head(g, t('stop.review'))}<p class="tag center">${t('stop.review.t')}</p>${totals(room, { ...g, totals: g.totals.map((v, s) => v + g.roundPts[s]) }, g.roundPts)}${blocks}`;
  }

  function end(room, g) {
    return `<div class="stophead"><div class="stoprd">${t('stop.final')}</div><div class="stopletter">✋</div></div>${totals(room, g, null)}`;
  }

  function stopView(room, g) {
    return `<div class="stopwrap">${g.phase === 'write' ? write(room, g) : g.phase === 'review' ? review(room, g) : end(room, g)}</div>`;
  }
  return { stopView };
}
