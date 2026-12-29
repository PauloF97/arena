// Música de fundo, feita aqui sem ficheiros: uma volta de 8 compassos por cenário.
(() => {
  const nota = (n) => 440 * Math.pow(2, (n - 69) / 12);
  // acordes (notas MIDI), melodia em graus do acorde, velocidade (batidas por minuto)
  const ESTILOS = [
    { bpm: 104, onda: 'triangle', acordes: [[60, 64, 67], [57, 60, 64], [65, 69, 72], [67, 71, 74]] },  // vila
    { bpm: 112, onda: 'sine', acordes: [[65, 69, 72], [67, 71, 74], [64, 67, 71], [69, 72, 76]] },      // praia
    { bpm: 92, onda: 'sine', acordes: [[62, 66, 69], [59, 62, 66], [67, 71, 74], [57, 61, 64]] },       // neve
    { bpm: 96, onda: 'triangle', acordes: [[57, 60, 64], [62, 65, 69], [55, 59, 62], [60, 64, 67]] },   // noite
    { bpm: 100, onda: 'triangle', acordes: [[62, 65, 69], [63, 67, 70], [60, 63, 67], [62, 66, 69]] },  // deserto
    { bpm: 98, onda: 'triangle', acordes: [[55, 59, 62], [60, 64, 67], [57, 60, 64], [62, 66, 69]] },   // montanha
  ];
  const FRASES = [[0, -1, 1, 2, -1, 1, 0, -1], [2, -1, 2, 1, 0, -1, 1, -1], [0, 1, 2, -1, 3, -1, 2, 1], [3, -1, 2, -1, 1, 0, -1, -1]];
  function som(c, saida, f, t, dur, vol, onda) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = onda; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(saida); o.start(t); o.stop(t + dur + 0.05);
  }
  let chiado = null;
  function prato(c, saida, t, vol) {
    if (!chiado || chiado.sampleRate !== c.sampleRate) { chiado = c.createBuffer(1, c.sampleRate * 0.05, c.sampleRate); const d = chiado.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2; }
    const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    s.buffer = chiado; f.type = 'highpass'; f.frequency.value = 7000; g.gain.value = vol;
    s.connect(f).connect(g).connect(saida); s.start(t);
  }
  // uma colcheia (i) no instante t; devolve quanto dura
  function colcheia(c, saida, tema, i, t) {
    const e = ESTILOS[tema % ESTILOS.length], d = 30 / e.bpm, p = i % 8, compasso = Math.floor(i / 8), a = e.acordes[compasso % 4];
    if (p === 0) a.forEach((n) => som(c, saida, nota(n), t, d * 7.5, 0.018, 'sine'));      // fundo
    if (p === 0 || p === 4) som(c, saida, nota(a[0] - 24 + (p ? 7 : 0)), t, d * 2.5, 0.09, 'sine'); // baixo
    if (p % 2 === 1) a.slice(1).forEach((n) => som(c, saida, nota(n), t, d * 0.8, 0.012, e.onda)); // contratempo
    prato(c, saida, t, p % 2 ? 0.035 : 0.015);
    const grau = FRASES[(compasso + (compasso >= 8 ? 1 : 0)) % 4][p];
    if (grau >= 0 && compasso % 8 >= 2) { const n = grau > 2 ? a[0] + 24 : a[grau] + 12; som(c, saida, nota(n), t, d * 1.6, 0.045, e.onda); som(c, saida, nota(n + 12), t, d * 0.5, 0.008, 'sine'); }
    return d;
  }
  window.MUSICA = { colcheia };
})();
