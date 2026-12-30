// Telemóveis com a câmara dentro do ecrã: os topos descem só o preciso (var(--cima) no CSS).
// Quase sempre o navegador diz a altura. Se não disser mas a página cobrir o ecrã todo de um telemóvel alto
// (os que têm a câmara no ecrã), reservam-se 30 px. Nos outros não muda nada.
(() => {
  const raiz = document.documentElement, sonda = document.createElement('i');
  sonda.style.cssText = 'position:fixed;top:0;left:0;width:0;visibility:hidden;pointer-events:none;height:env(safe-area-inset-top,0px)';
  const medir = () => {
    if (!sonda.isConnected) raiz.append(sonda);
    const cheio = matchMedia('(pointer: coarse)').matches && (document.fullscreenElement || matchMedia('(display-mode: fullscreen)').matches);
    const alto = screen.height / screen.width > 2, cobre = innerWidth < innerHeight && innerHeight >= screen.height - 2;
    raiz.style.setProperty('--camara', cheio && alto && cobre && !sonda.offsetHeight ? '30px' : '0px');
  };
  addEventListener('resize', medir);
  document.addEventListener('fullscreenchange', medir);
  medir();
})();
