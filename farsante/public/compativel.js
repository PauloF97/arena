// Telemóveis com o navegador antigo não têm estas funções e a aplicação nem abria. Só se juntam se faltarem.
Object.hasOwn ??= (o, k) => Object.prototype.hasOwnProperty.call(o, k);
for (const P of [Array.prototype, String.prototype]) {
  if (!P.at) Object.defineProperty(P, 'at', { configurable: true, writable: true, value(n) { const i = Math.trunc(n) || 0; return this[i < 0 ? this.length + i : i]; } });
}
window.structuredClone ??= (v) => JSON.parse(JSON.stringify(v));
