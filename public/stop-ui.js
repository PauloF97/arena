// Stop (Adedonha): folha de respostas, revisão com contestação.
export const normW = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z]/g, '');
export const okWord = (w, letter) => { const n = normW(w); return n.length >= 2 && n[0] === String(letter).toLowerCase(); };
const ICON = { nome: '👤', animal: '🐾', cidade: '🌍', fruta: '🍎', objeto: '📦', cor: '🎨' };

export function stopViews({ t, esc, avatar, S }) {
  const nm = (room, s) => esc(room.players[s]?.name ?? `#${s + 1}`);
  const av = (room, s, size = 'sm') => avatar(room.players[s].name, { bot: room.players[s].bot, size, av: room.players[s].av, fx: room.players[s].fx });
  const dots = (g) => `<div class="st-dots" aria-label="${t('stop.round', { a: g.round, b: g.rounds })}">${Array.from({ length: g.rounds }, (_, i) => `<i class="${i + 1 < g.round ? 'done' : i + 1 === g.round ? 'now' : ''}"></i>`).join('')}</div>`;
  const head = (g, label) => `<div class="st-head"><div class="st-meta"><b>${t('stop.round', { a: g.round, b: g.rounds })}</b>${dots(g)}<small>${label}</small></div>
    <div class="st-letter" aria-label="${t('stop.letter')}">${esc(g.letter)}</div>
    <div class="st-clock"><b data-cd="${g.end}">${Math.max(0, Math.ceil((g.end - Date.now()) / 1000))}</b><small>s</small></div></div>
    <div class="st-bar"><i data-dl="${g.end}" data-total="${Math.max(500, g.end - g.start)}"></i></div>`;

  function write(room, g) {
    const key = `${room.id}:${g.round}`;
    if (!S.stopDraft || S.stopDraft.key !== key) S.stopDraft = { key, vals: g.mine.slice() };
    const vals = S.stopDraft.vals, ready = vals.every((v) => okWord(v, g.letter));
    const rows = g.cats.map((c, i) => `<label class="st-row ${okWord(vals[i], g.letter) ? 'ok' : ''}"><span class="st-ic" aria-hidden="true">${ICON[c]}</span><input class="stin" data-i="${i}" value="${esc(vals[i])}" maxlength="24" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="${i === g.cats.length - 1 ? 'done' : 'next'}" placeholder="${esc(t('stop.c.' + c))}…" aria-label="${esc(t('stop.c.' + c))}"><i class="st-ok">✓</i></label>`).join('');
    const alert = g.stopper != null ? `<div class="st-alert">✋ ${t('stop.stopped', { name: g.stopper === g.you ? t('you') : nm(room, g.stopper) })}</div>` : '';
    const rivals = room.players.map((p, s) => (s === g.you ? '' : `<span class="st-rv">${av(room, s)}<b data-fill="${s}">${g.filled[s]}/${g.cats.length}</b></span>`)).join('');
    return `${head(g, t('stop.write'))}${alert}<div class="st-rivals">${rivals}</div><div class="st-sheet">${rows}</div>
      <div class="st-act"><button class="st-go" data-act="stopgo" data-l="${esc(g.letter)}" data-fill="${esc(t('stop.fill', { l: g.letter }))}" data-stop="${esc(t('stop.go'))}" ${ready && g.stopper == null ? '' : 'disabled'}>${ready && g.stopper == null ? '✋ ' + t('stop.go') : esc(t('stop.fill', { l: g.letter }))}</button></div>`;
  }

  function review(room, g) {
    const tot = g.totals.map((v, s) => [v + g.roundPts[s], s]).sort((a, b) => b[0] - a[0]);
    const board = `<div class="st-board">${tot.map(([v, s], i) => `<div class="${s === g.you ? 'mine' : ''}"><i>${i + 1}</i>${av(room, s)}<span>${nm(room, s)}</span><em>+${g.roundPts[s]}</em><b>${v}</b></div>`).join('')}</div>`;
    const blocks = g.cats.map((c, ci) => `<div class="st-cat"><h4><span>${ICON[c]}</span>${esc(t('stop.c.' + c))}</h4>${g.answers.map((row, s) => {
      const w = row[ci], v = g.votes[s][ci], pts = g.pts[s][ci], dead = w && pts === 0 && v.need > 0 && v.n >= v.need, can = s !== g.you && w;
      return `<div class="st-ans ${s === g.you ? 'mine' : ''} ${dead ? 'dead' : ''}">${av(room, s)}<span class="w">${w ? esc(w) : '<i>—</i>'}</span><b class="pts p${pts}">${pts ? '+' + pts : '0'}</b>${can ? `<button class="st-flag ${v.me ? 'on' : ''}" data-act="stopflag" data-s="${s}" data-c="${ci}" aria-label="${esc(t('stop.contest'))}">⚑${v.n ? `<small>${v.n}${v.need ? '/' + v.need : ''}</small>` : ''}</button>` : '<span class="st-flag ph"></span>'}</div>`;
    }).join('')}</div>`).join('');
    return `${head(g, t('stop.review'))}${board}<p class="st-tip">⚑ ${t('stop.review.t')}</p>${blocks}`;
  }

  function end(room, g) {
    const order = g.totals.map((v, s) => [v, s]).sort((a, b) => b[0] - a[0]);
    return `<div class="st-head"><div class="st-meta"><b>${t('stop.final')}</b></div><div class="st-letter">✋</div><div></div></div><div class="st-board">${order.map(([v, s], i) => `<div class="${s === g.you ? 'mine' : ''}"><i>${i + 1}</i>${av(room, s)}<span>${nm(room, s)}</span><b>${v}</b></div>`).join('')}</div>`;
  }

  const stopView = (room, g) => `<div class="stopwrap">${g.phase === 'write' ? write(room, g) : g.phase === 'review' ? review(room, g) : end(room, g)}</div>`;
  return { stopView };
}
