'use strict';
/* Natal na Papanduva — telas e navegação (central de jogos + Amigo Secreto) */

const App = { instalar: null, limpar: null, fecharModal: null, vez: 0 };
const raiz = $('#app');
const CREME = '#FFFAEF';

const creditos = () => `<a class="creditos" href="https://www.scantelburydevs.com.br" target="_blank" rel="noopener">Desenvolvido por ${Arte.devs(24)}<b>Scantelbury<span>Devs</span></b></a>`;

function avisar(txt) {
  const a = $('#aviso');
  a.textContent = txt;
  a.classList.add('on');
  clearTimeout(avisar.t);
  avisar.t = setTimeout(() => a.classList.remove('on'), 2800);
}

function fecharModal() { if (App.fecharModal) App.fecharModal(); }
function modal(html, aoMontar, { fechavel = true } = {}) {
  fecharModal();
  const m = $('#modal-raiz');
  m.innerHTML = `<div class="modal-fundo"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
  const fundo = m.firstElementChild;
  const tecla = (e) => { if (e.key === 'Escape' && fechavel) fecharModal(); };
  document.addEventListener('keydown', tecla);
  fundo.addEventListener('click', (e) => {
    if ((e.target === fundo && fechavel) || e.target.closest('[data-fechar]')) fecharModal();
  });
  App.fecharModal = () => { document.removeEventListener('keydown', tecla); m.innerHTML = ''; App.fecharModal = null; };
  if (aoMontar) aoMontar(fundo);
  const foco = $('[data-foco]', fundo) || $('button, a', fundo);
  if (foco) foco.focus();
}
function confirmar(titulo, texto, rotulo, acao) {
  modal(`<h2>${esc(titulo)}</h2><p>${esc(texto)}</p>
    <div class="modal-acoes"><button class="btn" id="sim">${esc(rotulo)}</button><button class="btn sec" data-fechar data-foco>Cancelar</button></div>`,
  (f) => { $('#sim', f).onclick = () => { fecharModal(); acao(); }; });
}
function limparTela() {
  App.vez++; // telas que ainda esperam o servidor percebem que ficaram para trás
  if (App.limpar) { try { App.limpar(); } catch (e) { /* ignora */ } App.limpar = null; }
  fecharModal();
}
/* Transição entre telas: a tela nova "abre" em círculo a partir do último toque;
   ao voltar, as telas deslizam de lado. Sem suporte ou com movimento reduzido, troca direto. */
const Toque = { x: null, y: null, voltar: false };
document.addEventListener('pointerdown', (e) => {
  Toque.x = e.clientX; Toque.y = e.clientY;
  const el = e.target.closest('a, button');
  Toque.voltar = !!(el && (el.id === 'voltar' || /^(Voltar|Início)/.test(el.getAttribute('aria-label') || '')));
}, true);
function transicao(trocar) {
  if (!document.startViewTransition || movimentoReduzido()) { trocar(); return; }
  const html = document.documentElement;
  html.style.setProperty('--tx', (Toque.x ?? innerWidth / 2) + 'px');
  html.style.setProperty('--ty', (Toque.y ?? innerHeight / 2) + 'px');
  html.dataset.trans = Toque.voltar ? 'voltar' : 'abrir';
  Toque.voltar = false;
  try {
    const vt = document.startViewTransition(trocar);
    vt.ready.catch(() => {});
    vt.finished.catch(() => {});
  } catch (e) { trocar(); }
}
async function copiar(txt) {
  try { await navigator.clipboard.writeText(txt); }
  catch (e) {
    const t = document.createElement('textarea');
    t.value = txt; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch (e2) { /* ignora */ }
    t.remove();
  }
  avisar('Link copiado!');
}

/* ================= Início: central de jogos ================= */
function telaInicio() {
  const meu = Store.get('meugrupo', null);
  const amigo = Store.get('admin', null) ? ['#/criar', 'Você é o admin: abrir o painel do grupo']
    : meu ? ['#/g/' + meu.gid, `${meu.nome}: abrir a minha área`]
    : ['#/criar', 'Abra o link de cadastro que o admin enviou e diga o que quer ganhar'];
  const t = Store.get('tesouro', null);
  const caca = t && t.etapas && t.etapas.length ? `${t.etapas.length} esconderijos prontos: continuar` : 'Um adulto esconde bilhetes pela casa e as crianças seguem as pistas até o tesouro';
  const lab = Store.get('lab', null);
  const labirinto = lab && lab.jogadores && lab.jogadores.length ? `${lab.jogadores.length} ${lab.jogadores.length === 1 ? 'jogador' : 'jogadores'} na disputa: continuar` : 'Para jogar sozinho: leve o duende pelos labirintos até a casa, em 20 fases';
  const quadrosFeitos = Object.keys((Store.get('erros', null) || {}).feitas || {}).length;
  const erros = quadrosFeitos >= CENAS_ERROS.length ? 'Todos os quadros feitos: jogar de novo com outros erros'
    : quadrosFeitos ? `${quadrosFeitos} de ${CENAS_ERROS.length} quadros feitos: continuar` : 'Compare dois desenhos e toque onde eles estão diferentes, em 6 quadros';
  raiz.innerHTML = `<section class="tela centro">
    ${Arte.faixa}
    <div class="marca">${Arte.logo(84)}<div><h1>Natal</h1><div class="da">na Papanduva</div></div></div>
    <p class="chamada">Os jogos da família para a festa. <b>Frohe Weihnachten!</b> <span class="trad">(Feliz Natal!)</span></p>
    <nav class="jogos" aria-label="Jogos">
      <a class="jogo-cartao" href="${amigo[0]}">
        <span class="jogo-icone">${Arte.presente(58)}</span>
        <span class="jogo-texto"><span class="sub">${de('Wichteln')}</span><strong>Amigo Secreto</strong><span class="nota">${esc(amigo[1])}</span></span>
      </a>
      <a class="jogo-cartao verde" href="#/tesouro">
        <span class="jogo-icone">${Arte.bau(58)}</span>
        <span class="jogo-texto"><span class="sub">${de('Schatzsuche')}</span><strong>Caça ao Tesouro</strong><span class="nota">${caca}</span></span>
      </a>
      <a class="jogo-cartao dourado" href="#/labirinto">
        <span class="jogo-icone"><svg width="50" height="62" viewBox="22 4 86 114" aria-hidden="true">${Arte._wichtel}</svg></span>
        <span class="jogo-texto"><span class="sub">${de('Wichtel-Labyrinth')}</span><strong>Labirinto do Wichtel</strong><span class="nota">${labirinto}</span></span>
      </a>
      <a class="jogo-cartao azul" href="#/erros">
        <span class="jogo-icone">${Arte.lupa(54)}</span>
        <span class="jogo-texto"><span class="sub">${de('Fehlersuche')}</span><strong>Jogo dos Erros</strong><span class="nota">${erros}</span></span>
      </a>
    </nav>
    <div class="rodape-acoes">
      <a class="link-btn" href="#/como">Como funciona</a>
      <button class="link-btn" id="instalar" ${App.instalar ? '' : 'hidden'}>Instalar o app</button>
    </div>
    <div class="cena">${Arte.araucaria(84)}${Arte.casa(112)}</div>
    ${creditos()}
  </section>`;
  $('#instalar').onclick = async () => {
    if (!App.instalar) return;
    App.instalar.prompt();
    await App.instalar.userChoice.catch(() => {});
    App.instalar = null;
    $('#instalar').hidden = true;
  };
}

/* ================= Como funciona ================= */
function telaComo() {
  raiz.innerHTML = `<section class="tela">
    <header class="topo"><a class="icone-btn" href="#/" aria-label="Voltar">${Arte.i('voltar')}</a><h1>Como funciona</h1></header>
    <div class="cartao claro" style="flex-direction:row;align-items:center;gap:14px">
      ${Arte.wichtel(64)}
      <p class="nota"><b>Natal na Papanduva</b> reúne os jogos da família para a festa, com um toque da tradição alemã. Toda palavra em alemão aparece com a tradução ao lado.</p>
    </div>
    <h2 class="secao">Amigo Secreto <span class="sub">${de('Wichteln')}</span></h2>
    <ol class="passos">
      <li><h2>O admin cria o grupo</h2><p>Quem organiza cria o grupo e envia um único link de cadastro para a família. Só existe um admin: quem recebe o link se cadastra, mas não entra no painel.</p></li>
      <li><h2>Cada um se cadastra</h2><p>Pelo link, cada pessoa escolhe o bichinho e escreve as sugestões de presente que gostaria de ganhar. O admin também pode cadastrar quem não tem celular.</p></li>
      <li><h2>O admin liga o sorteio</h2><p>Todos acompanham quem já entrou. Quando o admin liga o sorteio, cada um vê só o próprio amigo secreto, com as sugestões dele. Nem o admin vê o resultado.</p></li>
      <li><h2>Crianças viram detetives</h2><p>Na Casa do Advento elas abrem 5 janelinhas, cumprem 5 missões, ganham 5 pistas e dão o palpite.</p></li>
    </ol>
    <h2 class="secao">Caça ao Tesouro <span class="sub">${de('Schatzsuche')}</span></h2>
    <ol class="passos">
      <li><h2>Prepare os esconderijos</h2><p>Para cada lugar, escreva uma charada, tire uma foto-pista ou os dois. Pode deixar uma dica extra de reserva.</p></li>
      <li><h2>Esconda os bilhetes</h2><p>Imprima os bilhetes: cada um traz uma palavra secreta em alemão, com a tradução. O último fica junto com o tesouro.</p></li>
      <li><h2>Solte as crianças</h2><p>Elas decifram a pista, digitam a palavra e cumprem um desafio relâmpago antes da próxima, até achar o tesouro.</p></li>
    </ol>
    <h2 class="secao">Labirinto do Wichtel <span class="sub">${de('Wichtel-Labyrinth')}</span></h2>
    <ol class="passos">
      <li><h2>Cada um com o seu perfil</h2><p>Para jogar sozinho, a qualquer hora. O app guarda as fases e os corações de cada jogador.</p></li>
      <li><h2>20 fases</h2><p>Leve os corações de ${de('Lebkuchen')} até a casa. Os labirintos crescem, o ${de('Pelznickel')} aparece na fase 4 e as fases de noite começam na 7.</p></li>
    </ol>
    <h2 class="secao">Jogo dos Erros <span class="sub">${de('Fehlersuche')}</span></h2>
    <ol class="passos">
      <li><h2>Dois desenhos quase iguais</h2><p>O de cima está certo. O de baixo tem de 4 a 7 erros escondidos. Toque em cima de cada diferença que encontrar.</p></li>
      <li><h2>6 quadros</h2><p>Da casa enxaimel à noite de Natal. Os erros mudam a cada partida, então dá para jogar de novo. Quanto menos toques errados e dicas, mais corações.</p></li>
    </ol>
    <div class="cartao">
      <h2>Instale como aplicativo</h2>
      <p class="nota"><b>Android:</b> menu do navegador › Instalar aplicativo.<br><b>iPhone:</b> botão Compartilhar › Adicionar à Tela de Início.<br>Depois de aberto uma vez, os jogos funcionam até sem internet. Só o cadastro e o sorteio do amigo secreto precisam de conexão.</p>
    </div>
    <div class="espaco"></div>
    <a class="btn" href="#/">Escolher um jogo</a>
    ${creditos()}
  </section>`;
}

/* ================= Navegação ================= */
function rota(direto) {
  const mostrar = () => {
    limparTela();
    window.scrollTo(0, 0);
    const caminho = location.hash.replace(/^#\/?/, '');
    const [nome, ...resto] = caminho.split('/');
    if (nome === 'g' && resto[0]) telaGrupo(resto[0], resto[1]);
    else if (nome === 'p') telaConviteAntigo(resto.join('/'));
    else if (nome === 'adm' && resto[0]) telaAcessoAdmin(resto[0]);
    else if (nome === 'criar' || nome === 'sorteio') telaCriar();
    else if (nome === 'como') telaComo();
    else if (nome === 'tesouro') telaTesouro();
    else if (nome === 't') telaCaca(resto.join('/'));
    else if (nome === 'caca') telaCacaLocal();
    else if (nome === 'labirinto') telaLabirinto();
    else if (nome === 'erros') telaErros();
    else telaInicio();
  };
  if (direto === true) mostrar(); else transicao(mostrar);
}
window.addEventListener('hashchange', rota);
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  App.instalar = e;
  const botao = $('#instalar');
  if (botao) botao.hidden = false;
});
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
rota(true);
