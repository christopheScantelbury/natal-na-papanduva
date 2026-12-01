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
  const viva = telaViva();
  let semRede = false;

  function desenhar() {
    const admin = Liberados.souAdmin();
    const sabe = admin || Liberados.lista() !== null; // este aparelho já perguntou ao servidor o que está liberado?
    const meu = Store.get('meugrupo', null);
    const amigo = admin ? ['#/criar', 'Este aparelho é o do admin: abrir o painel do grupo']
      : meu ? ['#/g/' + meu.gid, `${meu.nome}: abrir a minha área`]
      : ['#/criar', 'Abra o link pessoal que o admin enviou e diga o que quer ganhar'];
    const t = Store.get('tesouro', null);
    const caca = t && t.etapas && t.etapas.length ? `${t.etapas.length} esconderijos prontos: continuar` : 'Um adulto esconde bilhetes pela casa e as crianças seguem as pistas até o tesouro';
    const lab = Store.get('lab', null);
    const labirinto = lab && lab.jogadores && lab.jogadores.length ? `${lab.jogadores.length} ${lab.jogadores.length === 1 ? 'jogador' : 'jogadores'} na disputa: continuar` : 'Para jogar sozinho: leve o duende pelos labirintos até a casa, em 20 fases';
    const quadrosFeitos = Object.keys((Store.get('erros', null) || {}).feitas || {}).length;
    const erros = quadrosFeitos >= CENAS_ERROS.length ? 'Todos os quadros feitos: jogar de novo com outros erros'
      : quadrosFeitos ? `${quadrosFeitos} de ${CENAS_ERROS.length} quadros feitos: continuar` : 'Compare dois desenhos e toque onde eles estão diferentes, em 6 quadros';
    const vitorias = ((Store.get('velha', null) || {}).duende || {}).c || 0;
    const velha = vitorias ? `${vitorias} ${vitorias === 1 ? 'vitória' : 'vitórias'} contra o duende: jogar mais` : 'Faça uma fila de 3 antes do duende, ou jogue em dupla no mesmo celular';
    const descobertas = (Store.get('forca', null) || {}).acertos || 0;
    const forca = descobertas ? `${descobertas} ${descobertas === 1 ? 'palavra descoberta' : 'palavras descobertas'}: jogar mais` : 'Descubra a palavra secreta, letra por letra, antes de o duende comer o biscoito';
    const fechado = !sabe ? (semRede ? 'Sem conexão para conferir se o admin já liberou' : 'Conferindo se o admin já liberou…')
      : 'Fechado: abre quando o admin liberar';
    const cartao = (id, cor, icone, nome, nota) => {
      if (!Liberados.tem(id)) {
        return `<div class="jogo-cartao ${cor} fechado" data-jogo="${id}">
          <span class="jogo-icone">${icone}</span>
          <span class="jogo-texto"><strong>${nome}</strong><span class="nota tranca">${Arte.i('cadeado', 15)} ${fechado}</span></span>
        </div>`;
      }
      const soAdmin = admin && !Liberados.paraFamilia(id);
      return `<a class="jogo-cartao ${cor}" href="#/${id}" data-jogo="${id}">
        <span class="jogo-icone">${icone}</span>
        <span class="jogo-texto"><strong>${nome}</strong><span class="nota">${nota}</span>
          ${soAdmin ? `<span class="nota tranca">${Arte.i('cadeado', 15)} Só você vê: falta liberar no painel</span>` : ''}</span>
      </a>`;
    };
    raiz.innerHTML = `<section class="tela centro">
      ${Arte.faixa}
      <div class="marca">${Arte.logo(84)}<div><h1>Natal</h1><div class="da">na Papanduva</div></div></div>
      <p class="chamada">Os jogos da família para a festa. <b>Feliz Natal!</b></p>
      <nav class="jogos" aria-label="Jogos">
        <a class="jogo-cartao" href="${amigo[0]}">
          <span class="jogo-icone">${Arte.presente(58)}</span>
          <span class="jogo-texto"><strong>Amigo Secreto</strong><span class="nota">${esc(amigo[1])}</span></span>
        </a>
        ${cartao('tesouro', 'verde', Arte.bau(58), 'Caça ao Tesouro', caca)}
        ${cartao('labirinto', 'dourado', `<svg width="50" height="62" viewBox="22 4 86 114" aria-hidden="true">${Arte._wichtel}</svg>`, 'Labirinto do Duende', labirinto)}
        ${cartao('erros', 'azul', Arte.lupa(54), 'Jogo dos Erros', erros)}
        ${cartao('velha', 'creme', Arte.velha(56), 'Jogo da Velha', velha)}
        ${cartao('forca', 'papel', Arte.forca(60), 'Jogo da Forca', forca)}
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

  /* Pergunta ao servidor o que o admin liberou e redesenha só quando algo mudou */
  const conferir = async () => {
    const antes = Liberados.lista();
    const eraAdmin = Liberados.souAdmin();
    try { await Liberados.buscar(); semRede = false; }
    catch (e) { if (!viva() || antes !== null || semRede) return; semRede = true; return desenhar(); }
    if (!viva()) return;
    const agora = Liberados.lista() || [];
    if (antes !== null && agora.join() === antes.join() && eraAdmin === Liberados.souAdmin()) return;
    const novos = antes === null ? [] : JOGOS_EXTRAS.filter((j) => agora.includes(j.id) && !antes.includes(j.id));
    desenhar();
    if (novos.length && !Liberados.souAdmin()) { Som.ok(); avisar(`${novos.map((j) => j.nome).join(' e ')}: liberado!`); }
  };

  desenhar();
  conferir();
  // Enquanto houver jogo fechado, confere com frequência nos primeiros minutos; depois, de vez em quando
  const inicio = Date.now();
  App.limpar = acompanhar(conferir, () => {
    const falta = (Liberados.lista() || []).length < JOGOS_EXTRAS.length;
    return falta && Date.now() - inicio < 600000 ? 15000 : 90000;
  });
}

/* Jogo que o admin ainda não liberou (ex.: alguém abriu o endereço direto) */
async function telaJogoFechado(id) {
  const jogo = JOGOS_EXTRAS.find((j) => j.id === id);
  const viva = telaViva();
  const desenhar = () => {
    telaAviso('Ainda fechado', `${jogo.nome} abre quando o admin liberar. Enquanto isso, veja os jogos que já estão abertos.`,
      '<button class="btn" id="conferir">Ver se já liberou</button><a class="btn sec" href="#/">Ir para o início</a>');
    $('#conferir').onclick = async () => {
      try { await Liberados.buscar(); } catch (e) { return avisar(ERROS.rede); }
      if (!viva()) return;
      if (Liberados.tem(id)) rota(); else avisar('Ainda não. O admin libera pelo painel.');
    };
  };
  // O que está guardado pode estar velho: confere antes de dizer que está fechado
  if (Liberados.lista() === null) telaAguarde('Abrindo…'); else desenhar();
  try { await Liberados.buscar(); } catch (e) { /* sem conexão: vale o que estava guardado */ }
  if (!viva()) return;
  if (Liberados.tem(id)) return rota(true);
  desenhar();
}

/* ================= Como funciona ================= */
function telaComo() {
  raiz.innerHTML = `<section class="tela">
    <header class="topo"><a class="icone-btn" href="#/" aria-label="Voltar">${Arte.i('voltar')}</a><h1>Como funciona</h1></header>
    <div class="cartao claro" style="flex-direction:row;align-items:center;gap:14px">
      ${Arte.wichtel(64)}
      <p class="nota"><b>Natal na Papanduva</b> reúne os jogos da família para a festa, com a cara da família: casa enxaimel, corações de pão de mel e duendes de Natal.</p>
    </div>
    <h2 class="secao">Amigo Secreto</h2>
    <ol class="passos">
      <li><h2>O admin cadastra a família</h2><p>Quem organiza cria o grupo e cadastra cada pessoa. Só existe um admin, e só ele vê a lista de nomes.</p></li>
      <li><h2>Cada um recebe um link pessoal</h2><p>Pelo link, a pessoa vê só o próprio cadastro: escolhe o bichinho e escreve as sugestões de presente que gostaria de ganhar. Ninguém enxerga quem mais está no grupo.</p></li>
      <li><h2>O admin liga o sorteio</h2><p>Quando o admin liga o sorteio, cada um vê só o próprio amigo secreto, com as sugestões dele. Nem o admin vê o resultado.</p></li>
      <li><h2>Crianças viram detetives</h2><p>Na Casa do Advento elas abrem 5 janelinhas, cumprem 5 missões, ganham 5 pistas e dão o palpite.</p></li>
    </ol>
    <p class="alerta"><b>Os outros jogos começam fechados.</b> O admin libera cada um no painel, na hora que quiser, e eles abrem na tela principal de toda a família.</p>
    <h2 class="secao">Caça ao Tesouro</h2>
    <ol class="passos">
      <li><h2>Prepare os esconderijos</h2><p>Para cada lugar, escreva uma charada, tire uma foto-pista ou os dois. Pode deixar uma dica extra de reserva.</p></li>
      <li><h2>Esconda os bilhetes</h2><p>Imprima os bilhetes: cada um traz uma palavra secreta para digitar no app. O último fica junto com o tesouro.</p></li>
      <li><h2>Solte as crianças</h2><p>Elas decifram a pista, digitam a palavra e cumprem um desafio relâmpago antes da próxima, até achar o tesouro.</p></li>
    </ol>
    <h2 class="secao">Labirinto do Duende</h2>
    <ol class="passos">
      <li><h2>Cada um com o seu perfil</h2><p>Para jogar sozinho, a qualquer hora. O app guarda as fases e os corações de cada jogador.</p></li>
      <li><h2>20 fases</h2><p>Leve os corações de pão de mel até a casa. Os labirintos crescem, o Bicho Peludo aparece na fase 4 e as fases de noite começam na 7.</p></li>
    </ol>
    <h2 class="secao">Jogo dos Erros</h2>
    <ol class="passos">
      <li><h2>Dois desenhos quase iguais</h2><p>O de cima está certo. O de baixo tem de 4 a 7 erros escondidos. Toque em cima de cada diferença que encontrar.</p></li>
      <li><h2>6 quadros</h2><p>Da casa enxaimel à noite de Natal. Os erros mudam a cada partida, então dá para jogar de novo. Quanto menos toques errados e dicas, mais corações.</p></li>
    </ol>
    <h2 class="secao">Jogo da Velha</h2>
    <ol class="passos">
      <li><h2>Coração contra estrela</h2><p>Cada um coloca a sua figura em uma casa vazia, uma vez de cada. Ganha quem fizer primeiro uma fila de 3: deitada, em pé ou na diagonal.</p></li>
      <li><h2>Contra o duende ou em dupla</h2><p>Sozinho, o duende joga pelo celular, em três dificuldades. Em dupla, duas pessoas jogam no mesmo celular. Se ninguém fizer a fila, deu velha.</p></li>
    </ol>
    <h2 class="secao">Jogo da Forca</h2>
    <ol class="passos">
      <li><h2>Descubra a palavra</h2><p>Toque nas letras para descobrir a palavra secreta. A cada letra errada, o duende come um pedaço do biscoito: são 6 pedaços.</p></li>
      <li><h2>Palavras para 6 a 13 anos</h2><p>Três dificuldades, com palavras de bichos, comidas, Natal, escola e mais. Ou alguém da família escreve a palavra e passa o celular para outra pessoa adivinhar.</p></li>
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
/* Versão nova publicada: o app aberto se recarrega sozinho, sem interromper um jogo no meio */
const Atualizacao = {
  pronta: false,
  emJogo() { return /^#\/(tesouro|caca|t\/|labirinto|erros|velha|forca)/.test(location.hash) || !!document.querySelector('.jogo-area'); },
  digitando() { return ['INPUT', 'SELECT', 'TEXTAREA'].includes((document.activeElement || {}).tagName); },
  aplicar() { if (this.pronta && !this.digitando()) location.reload(); },
};

function rota(direto) {
  if (Atualizacao.pronta && direto !== true) return location.reload(); // troca de tela: bom momento para carregar a versão nova
  const mostrar = () => {
    limparTela();
    window.scrollTo(0, 0);
    const caminho = location.hash.replace(/^#\/?/, '');
    const [nome, ...resto] = caminho.split('/');
    // Jogos que o admin ainda não liberou não abrem (o link de uma caça já preparada, #/t/, abre sempre)
    const jogo = { tesouro: 'tesouro', caca: 'tesouro', labirinto: 'labirinto', erros: 'erros', velha: 'velha', forca: 'forca' }[nome];
    if (jogo && !Liberados.tem(jogo)) return telaJogoFechado(jogo);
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
    else if (nome === 'velha') telaVelha();
    else if (nome === 'forca') telaForca();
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
  const jaTinha = !!navigator.serviceWorker.controller; // na primeira visita não há o que recarregar
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!jaTinha || Atualizacao.pronta) return;
    Atualizacao.pronta = true;
    if (!Atualizacao.emJogo()) Atualizacao.aplicar();
  });
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').then((reg) => {
    // O app fica aberto por dias no celular: confere se há versão nova toda vez que volta para a frente
    const conferir = () => { if (!document.hidden) { reg.update().catch(() => {}); if (!Atualizacao.emJogo()) Atualizacao.aplicar(); } };
    document.addEventListener('visibilitychange', conferir);
    setInterval(conferir, 15 * 60 * 1000);
  }).catch(() => {}));
}
rota(true);
