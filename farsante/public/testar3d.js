// Pré-visualização de um modelo 3D escolhido no telemóvel. Nada é enviado nem guardado.
const $ = (s) => document.querySelector(s);
const modelo = $('#modelo'), info = $('#info');
let endereco = null, tamanho = '';

$('#ficheiro').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  // um GLB começa sempre pelas letras "glTF"
  if ((await f.slice(0, 4).text()) !== 'glTF') { info.textContent = 'Esse ficheiro não é um GLB.'; return; }
  if (endereco) URL.revokeObjectURL(endereco);
  endereco = URL.createObjectURL(f);
  const mb = f.size / 1048576;
  tamanho = `${mb.toFixed(1)} MB${mb > 3 ? ' · pesado para o jogo, o ideal é menos de 3 MB' : ''}`;
  info.textContent = `A abrir… (${tamanho})`;
  modelo.src = endereco;
});
modelo.addEventListener('load', () => { info.textContent = `Aberto: ${tamanho}`; });
modelo.addEventListener('error', () => { if (endereco) info.textContent = 'Não consegui abrir esse modelo.'; });

$('#fundo').addEventListener('click', (e) => {
  const segredo = $('#palco').classList.toggle('segredo');
  $('#palco').classList.toggle('perfil', !segredo);
  e.target.textContent = segredo ? 'Ver no perfil' : 'Ver no ecrã do segredo';
});
$('#rodar').addEventListener('click', (e) => {
  modelo.toggleAttribute('auto-rotate');
  e.target.textContent = modelo.hasAttribute('auto-rotate') ? 'Parar de rodar' : 'Rodar';
});
