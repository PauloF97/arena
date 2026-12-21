// Definições do Clube controladas pelo admin (valores por omissão). Sem imports: usado por vários módulos.
export const CLUB_DEFAULT = {
  on: true,                 // subscrição aberta a novos membros / renovações
  priceMonth: 299, priceYear: 2499,   // cêntimos (só informativo até haver pagamentos)
  daily: 20, streakStep: 2, streakMax: 10, monthly: 100,   // Moedas Arena
  mPlay: 15, mPaid: 10, mAds: 10,                           // recompensas das missões
  balanceDaily: 200,        // saldo de demonstração diário (cêntimos)
  discount: 10,             // % de desconto em merchandising
  freeRooms: 10,             // salas personalizadas por dia sem Clube
  weekly: [300, 150, 75],   // moedas do torneio semanal do Clube
};
export const clubCfg = (house) => ({ ...CLUB_DEFAULT, ...(house?.settings?.club || {}) });
const int = (v, lo, hi, d) => { v = Math.round(Number(v)); return Number.isFinite(v) && v >= lo && v <= hi ? v : d; };
export function cleanClubCfg(cur, m) {
  const w = Array.isArray(m.weekly) ? m.weekly.slice(0, 3).map((x, i) => int(x, 0, 100000, cur.weekly[i] ?? 0)) : cur.weekly;
  return {
    on: m.on === undefined ? cur.on : !!m.on,
    priceMonth: int(m.priceMonth, 0, 100000, cur.priceMonth), priceYear: int(m.priceYear, 0, 1000000, cur.priceYear),
    daily: int(m.daily, 0, 10000, cur.daily), streakStep: int(m.streakStep, 0, 1000, cur.streakStep), streakMax: int(m.streakMax, 0, 10000, cur.streakMax), monthly: int(m.monthly, 0, 100000, cur.monthly),
    mPlay: int(m.mPlay, 0, 10000, cur.mPlay), mPaid: int(m.mPaid, 0, 10000, cur.mPaid), mAds: int(m.mAds, 0, 10000, cur.mAds),
    balanceDaily: int(m.balanceDaily, 0, 100000, cur.balanceDaily), discount: int(m.discount, 0, 90, cur.discount), freeRooms: int(m.freeRooms, 0, 100, cur.freeRooms), weekly: w,
  };
}
