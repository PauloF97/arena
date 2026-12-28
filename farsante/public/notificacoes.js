// Ligar e desligar as notificações neste telemóvel.
const bytes = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (x) => x.charCodeAt(0));
const registo = async () => ('serviceWorker' in navigator ? navigator.serviceWorker.getRegistration() : null);
const instalada = () => matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone;

// 'ligado' | 'desligado' | 'bloqueado' (recusadas no telemóvel) | 'ios' (falta instalar) | 'sem'
export async function estado() {
  if (!('PushManager' in window) || !('Notification' in window)) return /iphone|ipad/i.test(navigator.userAgent) && !instalada() ? 'ios' : 'sem';
  if (Notification.permission === 'denied') return 'bloqueado';
  const r = await registo();
  if (!r) return 'sem';
  return Notification.permission === 'granted' && (await r.pushManager.getSubscription()) ? 'ligado' : 'desligado';
}

export async function ligar(api) {
  // o pedido de autorização tem de vir logo a seguir ao toque
  if ((await Notification.requestPermission()) !== 'granted') return 'Sem autorização. Podes mudar isso nas definições do telemóvel.';
  const r = await registo();
  if (!r) return 'Este navegador não dá para receber notificações.';
  const k = await api('pushchave');
  if (k.erro) return k.erro;
  try {
    const s = (await r.pushManager.getSubscription()) ?? (await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(k.chave) }));
    const res = await api('pushligar', { sub: s.toJSON() });
    return res.erro ?? null;
  } catch { return 'Não consegui ligar as notificações neste telemóvel.'; }
}

export async function desligar(api) {
  const s = await (await registo())?.pushManager.getSubscription();
  if (!s) return;
  await api?.('pushdesligar', { endpoint: s.endpoint });
  await s.unsubscribe().catch(() => {});
}

// se este telemóvel já tinha notificações, volta a dizer ao servidor de quem são
export async function renovar(api) {
  if ((await estado()) !== 'ligado') return;
  const s = await (await registo()).pushManager.getSubscription();
  await api('pushligar', { sub: s.toJSON() });
}
