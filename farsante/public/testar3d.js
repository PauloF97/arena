// Pré-visualização de um modelo 3D escolhido no telemóvel. Nada é enviado nem guardado.
const $ = (s) => document.querySelector(s);
const modelo = $('#modelo'), info = $('#info');
let endereco = null, tamanho = '', atual = null;
const jogar = $('#jogar');

const emMB = (n) => `${(n / 1048576).toFixed(1).replace('.', ',')} MB`;
const guardar = $('#guardar');
let trabalho = null;

function mostrar(blob, texto, nome) {
  if (endereco) URL.revokeObjectURL(endereco);
  endereco = URL.createObjectURL(blob);
  atual = blob;
  jogar.hidden = true;
  tamanho = texto;
  guardar.hidden = !nome;
  if (nome) Object.assign(guardar, { href: endereco, download: nome });
  modelo.src = endereco;
}

// modelos pesados são compactados aqui no telemóvel antes de se mostrarem
function compactar(f) {
  trabalho = new Worker('vendor/comprimir-3d.js', { type: 'module' });
  const falhou = (porque) => {
    trabalho?.terminate(); trabalho = null;
    info.textContent = `Não consegui compactar (${porque}). Fecha outras aplicações e tenta outra vez.`;
  };
  trabalho.onerror = () => falhou('o telemóvel ficou sem memória');
  trabalho.onmessage = ({ data }) => {
    if (data.passo) { info.textContent = data.passo; return; }
    if (data.erro) return falhou(data.erro);
    trabalho.terminate(); trabalho = null;
    const leve = new Blob([data.glb], { type: 'model/gltf-binary' });
    mostrar(leve, `Antes ${emMB(f.size)}, agora ${emMB(leve.size)}`, 'modelo-leve.glb');
  };
  trabalho.postMessage(f);
}

$('#ficheiro').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (!f) return;
  // um GLB começa sempre pelas letras "glTF"
  if ((await f.slice(0, 4).text()) !== 'glTF') { info.textContent = 'Esse ficheiro não é um GLB.'; return; }
  trabalho?.terminate(); trabalho = null;
  guardar.hidden = true; jogar.hidden = true; atual = null;
  if (f.size > 3 * 1048576) { modelo.removeAttribute('src'); info.textContent = 'A compactar… não feches a página.'; compactar(f); }
  else mostrar(f, emMB(f.size));
});
// só conta quando há mesmo um modelo aberto (limpar o anterior também dispara «load»)
modelo.addEventListener('load', () => { if (!atual || modelo.src !== endereco) return; info.textContent = `Aberto: ${tamanho}`; jogar.hidden = false; });
jogar.addEventListener('click', async () => {
  jogar.disabled = true;
  try {
    const { abrirJogo } = await import('./vendor/jogo-3d.js');
    modelo.style.visibility = 'hidden';
    await abrirJogo(await atual.arrayBuffer(), () => { modelo.style.visibility = ''; });
  } catch (e) {
    console.error(e);
    document.querySelector('#jogo3d')?.remove();
    modelo.style.visibility = '';
    info.textContent = `Não consegui abrir o jogo (${e.message}).`;
  }
  jogar.disabled = false;
});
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
