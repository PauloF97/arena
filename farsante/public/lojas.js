// O que é preciso para a aplicação poder estar na Play Store e na App Store.

// Aberta como aplicação instalada de uma loja? Aí não se vende nada pela Stripe (as lojas só
// aceitam o pagamento delas) nem aparece conteúdo para adultos.
// Fica apontado só nesta janela: no Android, a aplicação e o navegador partilham o resto.
function naAplicacao() {
  try {
    const nativa = /[?&]app=(android|ios)\b/.test(location.search) || document.referrer.startsWith('android-app://com.jogatana.app');
    if (nativa) sessionStorage.setItem('jogatana.loja-app', '1');
    return sessionStorage.getItem('jogatana.loja-app') === '1';
  } catch { return false; }
}
export const NA_LOJA = naAplicacao();

const MOTIVOS = [['insultos', 'Insultos ou assédio'], ['sexual', 'Conteúdo sexual'], ['nome', 'Nome impróprio'], ['outro', 'Outro motivo']];
const limpo = (t) => String(t).replace(/[<>&"]/g, '');

function folha(html, aoTocar) {
  document.querySelector('#moderar')?.remove();
  const el = document.createElement('div');
  el.id = 'moderar';
  el.innerHTML = `<div class="cartao">${html}<button class="ligacao" data-x>Fechar</button></div>`;
  el.addEventListener('click', (e) => {
    e.stopPropagation();
    if (e.target === el || e.target.closest('[data-x]')) return el.remove();
    const b = e.target.closest('[data-m]');
    if (b) { el.remove(); aoTocar(b.dataset.m); }
  });
  document.body.append(el);
}

// escolher uma de várias pessoas (nas salas)
export const escolherPessoa = (nomes, escolhida) => folha(
  `<h2>Denunciar ou bloquear quem?</h2>${nomes.length ? nomes.map((n, i) => `<button class="btn claro" data-m="${i}">${limpo(n)}</button>`).join('') : '<p>Não está mais ninguém.</p>'}`,
  (i) => escolhida(nomes[Number(i)]));

// denunciar ou bloquear uma pessoa. denunciar(motivo) e bloquear() devolvem a resposta do servidor
export function moderar({ nome, denunciar, bloquear, aviso }) {
  folha(`<h2>${limpo(nome)}</h2>
    <p>Denunciar avisa o responsável, que responde em menos de 24 horas.</p>
    ${MOTIVOS.map(([id, t]) => `<button class="btn claro" data-m="${id}">🚩 ${t}</button>`).join('')}
    <p>Bloquear deixa de vos juntar: nem pedidos, nem trocas, nem salas, nem mensagens.</p>
    <button class="btn fantasma" data-m="bloquear">🚫 Bloquear</button>`, async (m) => {
    const r = m === 'bloquear' ? await bloquear() : await denunciar(m);
    aviso(r?.erro ?? (m === 'bloquear' ? `Bloqueaste ${nome}.` : 'Denúncia enviada. Obrigado.'));
  });
}
