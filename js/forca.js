'use strict';
/* Natal na Papanduva — Jogo da Forca: descubra a palavra secreta, letra por letra,
   antes de o duende comer o biscoito de pão de mel inteiro. Palavras para crianças de 6 a 13 anos. */

const FORCA_CHANCES = 6;
const FORCA_NIVEIS = [
  { id: 'facil', nome: 'Fácil', nota: '6 a 8 anos' },
  { id: 'medio', nome: 'Médio', nota: '9 a 10 anos' },
  { id: 'dificil', nome: 'Difícil', nota: '11 a 13 anos' },
];
/* Uma palavra só, sem espaço nem hífen, com até 12 letras (cabe na tela do celular) */
const FORCA_PALAVRAS = {
  facil: {
    Bicho: 'GATO PATO SAPO VACA RATO LEÃO URSO GALO FOCA PEIXE ZEBRA TIGRE COBRA PORCO CAVALO MACACO COELHO ABELHA',
    Comida: 'BOLO PÃO UVA OVO MEL SUCO LEITE ARROZ QUEIJO MAÇÃ PIZZA BANANA PIPOCA FEIJÃO',
    Natal: 'NATAL SINO VELA RENA ANJO NEVE TRENÓ DUENDE ÁRVORE',
    Casa: 'CASA MESA CAMA SOFÁ COPO PORTA PRATO JANELA',
    Escola: 'LÁPIS LIVRO COLA RÉGUA',
    Brincadeira: 'BOLA PIPA PIÃO DADO CORDA BONECA',
    Natureza: 'SOL LUA MAR RIO FLOR CHUVA NUVEM FOLHA',
    Corpo: 'MÃO BOCA OLHO DEDO NARIZ',
  },
  medio: {
    Bicho: 'GIRAFA CORUJA OVELHA JACARÉ FORMIGA GALINHA PINGUIM ESQUILO TUBARÃO ELEFANTE CACHORRO PAPAGAIO GOLFINHO CAPIVARA TARTARUGA BORBOLETA',
    Comida: 'BATATA SORVETE MORANGO LARANJA CENOURA BISCOITO MELANCIA ABACAXI PIRULITO MACARRÃO CHOCOLATE',
    Natal: 'ESTRELA ENFEITE CHAMINÉ FAMÍLIA PRESENTE PINHEIRO PRESÉPIO PANETONE RABANADA CARTINHA GUIRLANDA',
    Casa: 'ESCADA COZINHA TELHADO ESPELHO CHUVEIRO COBERTOR GELADEIRA',
    Escola: 'CANETA CADERNO MOCHILA RECREIO MERENDA TESOURA BORRACHA',
    Brincadeira: 'PETECA BALANÇO FUTEBOL PATINETE BICICLETA',
    Natureza: 'VULCÃO PINHÃO PLANETA MONTANHA FLORESTA CACHOEIRA',
    Profissão: 'MÉDICO PADEIRO BOMBEIRO DENTISTA MOTORISTA',
  },
  dificil: {
    Bicho: 'MORCEGO CAMALEÃO TAMANDUÁ LIBÉLULA VAGALUME JOANINHA CROCODILO LAGARTIXA CENTOPEIA DINOSSAURO HIPOPÓTAMO RINOCERONTE',
    Comida: 'LASANHA AMENDOIM MARACUJÁ PANQUECA GELATINA SALSICHA ESPAGUETE BETERRABA TANGERINA BRIGADEIRO HAMBÚRGUER',
    Natal: 'LAREIRA VÉSPERA DEZEMBRO TRADIÇÃO SURPRESA EMBRULHO GRATIDÃO ESPERANÇA CELEBRAÇÃO FELICIDADE',
    Casa: 'TELEFONE LANTERNA TELEVISÃO ASPIRADOR COMPUTADOR VENTILADOR TRAVESSEIRO',
    Escola: 'UNIFORME HISTÓRIA CIÊNCIAS ALFABETO APONTADOR GEOGRAFIA MATEMÁTICA BIBLIOTECA DICIONÁRIO CALCULADORA',
    Brincadeira: 'GANGORRA TRAMPOLIM CARROSSEL AMARELINHA ESCORREGADOR',
    Natureza: 'PRIMAVERA TERREMOTO HORIZONTE ARAUCÁRIA RELÂMPAGO TEMPESTADE CONSTELAÇÃO',
    Profissão: 'CIENTISTA FOTÓGRAFO ASTRONAUTA ENGENHEIRO COZINHEIRO JORNALISTA VETERINÁRIO ELETRICISTA',
  },
};
const forcaLista = (nivel) => Object.entries(FORCA_PALAVRAS[nivel]).flatMap(([tema, txt]) => txt.split(' ').map((palavra) => ({ palavra, tema })));
/* A letra simples de cada letra: Á, Ã e Â valem A; Ç vale C */
const forcaBase = (txt) => String(txt).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
const forcaValida = (txt) => /^\p{L}{3,12}$/u.test(txt) && /^[A-Z]+$/.test(forcaBase(txt));

/* O biscoito pendurado na viga como enfeite. A cada erro o duende come um pedaço:
   perna, perna, braço, braço, corpo e, por último, a cabeça. */
function forcaDesenho(erros) {
  const M = '#3E2416', B = '#96572A', G = '#D9C4A3';
  const tem = (i) => erros <= i;
  const linha = (d, cor, l) => `<path d="${d}" fill="none" stroke="${cor}" stroke-width="${l}" stroke-linecap="round"/>`;
  const partes = [
    { d: 'M94 98L86 126', l: 13 }, { d: 'M106 98L114 126', l: 13 },
    { d: 'M90 72L70 86', l: 12 }, { d: 'M110 72L130 86', l: 12 },
  ];
  const membros = (cor, extra) => partes.map((p, i) => (tem(i) ? linha(p.d, cor, p.l + extra) : '')).join('');
  const corpo = (cor, extra) => (tem(4) ? `<rect x="${86 - extra}" y="${62 - extra}" width="${28 + extra * 2}" height="${40 + extra * 2}" rx="${10 + extra}" fill="${cor}"/>` : '');
  const cabeca = (cor, extra) => (tem(5) ? `<circle cx="100" cy="50" r="${15 + extra}" fill="${cor}"/>` : '');
  const fantasma = partes.map((p, i) => (tem(i) ? '' : linha(p.d, G, p.l))).join('')
    + (tem(4) ? '' : `<rect x="86" y="62" width="28" height="40" rx="10" fill="${G}"/>`)
    + (tem(5) ? '' : `<circle cx="100" cy="50" r="15" fill="${G}"/>`);
  const rosto = tem(5) ? `<circle cx="94.5" cy="47" r="2.3" fill="#FFFAEF"/><circle cx="105.5" cy="47" r="2.3" fill="#FFFAEF"/>
    <path d="${erros >= 3 ? 'M94 57Q100 52 106 57' : 'M93 54Q100 60 107 54'}" fill="none" stroke="#FFFAEF" stroke-width="2.2" stroke-linecap="round"/>` : '';
  const botoes = tem(4) ? `<circle cx="100" cy="74" r="2.5" fill="#C8372D"/><circle cx="100" cy="85" r="2.5" fill="#C8372D"/>
    <path d="M90 95Q93.500 91 97 95T104 95T111 95" fill="none" stroke="#FFFAEF" stroke-width="2" stroke-linecap="round"/>` : '';
  return `<svg class="forca-desenho" viewBox="0 0 200 150" aria-hidden="true">
    <path d="M8 143H192" stroke="${M}" stroke-width="4" stroke-linecap="round"/>
    <path d="M32 46L60 18" stroke="${M}" stroke-width="10" stroke-linecap="round"/><path d="M32 46L60 18" stroke="#6B4A36" stroke-width="5" stroke-linecap="round"/>
    <rect x="22" y="10" width="11" height="133" fill="#6B4A36" stroke="${M}" stroke-width="2.5"/>
    <rect x="14" y="9" width="120" height="11" rx="2" fill="#6B4A36" stroke="${M}" stroke-width="2.5"/>
    <g opacity=".55">${fantasma}</g>
    <path d="M100 20V${tem(5) ? 37 : 44}" stroke="#C8372D" stroke-width="3" stroke-linecap="round"/>
    ${membros(M, 5)}${corpo(M, 2.5)}${cabeca(M, 2.5)}
    ${membros(B, 0)}${corpo(B, 0)}${cabeca(B, 0)}
    ${rosto}${botoes}
    <svg x="142" y="80" width="47" height="62" viewBox="22 4 86 114">${Arte._wichtel}</svg>
  </svg>`;
}

/* ================= Telas do Jogo da Forca ================= */
function telaForca() {
  const lido = Store.get('forca', null) || {};
  const dados = {
    nivel: FORCA_NIVEIS.some((n) => n.id === lido.nivel) ? lido.nivel : 'facil',
    coracoes: +lido.coracoes || 0,
    acertos: +lido.acertos || 0,
    usadas: Object.assign({ facil: [], medio: [], dificil: [] }, lido.usadas),
  };
  const guardar = () => Store.set('forca', dados);
  const ir = (tela, a) => transicao(() => { limparTela(); window.scrollTo(0, 0); telas[tela](a); });

  /* Sorteia uma palavra do nível que ainda não saiu; quando todas já saíram, começa de novo */
  function sortear() {
    const lista = forcaLista(dados.nivel);
    let livres = lista.filter((p) => !dados.usadas[dados.nivel].includes(p.palavra));
    if (!livres.length) { dados.usadas[dados.nivel] = []; livres = lista; }
    const escolhida = escolher(livres);
    dados.usadas[dados.nivel].push(escolhida.palavra);
    guardar();
    return escolhida;
  }

  const telas = {
    menu() {
      raiz.innerHTML = `<section class="tela">
        <header class="topo">
          <a class="icone-btn" href="#/" aria-label="Voltar">${Arte.i('voltar')}</a>
          <div style="flex:1;min-width:0"><h1>Jogo da Forca</h1></div>
          ${dados.coracoes ? `<span class="contador" role="img" aria-label="${dados.coracoes} corações">${Arte.coracao(20)} ${dados.coracoes}</span>` : ''}
        </header>
        <div class="cartao claro" style="flex-direction:row;align-items:center;gap:14px">
          ${Arte.forca(60)}
          <p class="nota"><b>O que fazer:</b> descobrir a <b>palavra secreta</b>, letra por letra, antes de o duende comer o biscoito inteiro.</p>
        </div>
        <div class="cartao escolha">
          <p class="nota" id="r-nivel"><b>Palavras do app.</b> Escolha a dificuldade:</p>
          <div class="niveis" role="radiogroup" aria-labelledby="r-nivel">
            ${FORCA_NIVEIS.map((n) => `<button type="button" class="nivel-op" role="radio" aria-checked="${n.id === dados.nivel}" data-nivel="${n.id}"><b>${n.nome}</b><span class="nota">${n.nota}</span></button>`).join('')}
          </div>
          <button class="btn" id="forca-jogar">Jogar</button>
          ${dados.acertos ? `<p class="nota" style="text-align:center">${dados.acertos} ${dados.acertos === 1 ? 'palavra descoberta' : 'palavras descobertas'} até agora</p>` : ''}
        </div>
        <div class="cartao escolha">
          <p class="nota"><b>Palavra da família:</b> uma pessoa escreve a palavra e passa o celular para a outra adivinhar.</p>
          <button class="btn pinho" id="forca-familia">Escrever uma palavra</button>
        </div>
        <h2 class="secao">Como jogar</h2>
        <ol class="como-jogar">
          <li>Cada tracinho é uma letra da palavra secreta. O <b>tema</b> dá uma pista: bicho, comida, Natal…</li>
          <li>Toque em uma letra do teclado. Se a palavra tiver essa letra, ela aparece em todos os lugares onde está.</li>
          <li>Se a palavra <b>não</b> tiver a letra, o duende come um pedaço do biscoito. São <b>6 pedaços</b>: não deixe o biscoito acabar!</li>
          <li>Letra com acento ou cedilha sai com a letra simples: o <b>A</b> vale para Á e Ã, o <b>C</b> vale para Ç.</li>
          <li>Travou? O botão <b>Dica</b> mostra uma letra, mas o duende come um pedaço em troca. Com até 1 erro você ganha 3 corações.</li>
        </ol>
        ${creditos()}
      </section>`;
      $('.niveis').addEventListener('click', (ev) => {
        const b = ev.target.closest('.nivel-op');
        if (!b) return;
        dados.nivel = b.dataset.nivel;
        guardar();
        Som.toque();
        $$('.nivel-op').forEach((x) => x.setAttribute('aria-checked', x === b));
      });
      $('#forca-jogar').onclick = () => ir('jogo');
      $('#forca-familia').onclick = () => ir('familia');
    },

    /* Uma pessoa escreve a palavra e passa o celular para a outra */
    familia() {
      raiz.innerHTML = `<section class="tela">
        <header class="topo">
          <button class="icone-btn" id="voltar" aria-label="Voltar para as instruções">${Arte.i('voltar')}</button>
          <div style="flex:1;min-width:0"><div class="sub">Jogo da Forca</div><h1>Palavra da família</h1></div>
        </header>
        <ol class="como-jogar">
          <li>Escreva a palavra secreta <b>sem deixar ver</b> quem vai adivinhar.</li>
          <li>Toque em <b>Esconder e jogar</b> e passe o celular.</li>
        </ol>
        <form class="cartao" id="forca-form" novalidate>
          <div><label class="rotulo" for="f-palavra">Palavra secreta (3 a 12 letras, sem espaço)</label>
            <input class="campo palavra forca-campo" id="f-palavra" maxlength="12" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="next"></div>
          <div><label class="rotulo" for="f-tema">Tema, para dar uma pista (se quiser)</label>
            <input class="campo" id="f-tema" maxlength="20" autocomplete="off" placeholder="Bicho, comida, alguém da família…" enterkeyhint="done"></div>
          <p class="destaque" id="f-erro" role="alert" hidden></p>
          <button class="btn" type="submit">Esconder e jogar</button>
        </form>
        ${creditos()}
      </section>`;
      const erro = $('#f-erro');
      $('#f-palavra').addEventListener('input', () => { erro.hidden = true; });
      $('#forca-form').addEventListener('submit', (ev) => {
        ev.preventDefault();
        const palavra = $('#f-palavra').value.trim().toUpperCase();
        if (!forcaValida(palavra)) {
          erro.textContent = palavra.length < 3 ? 'Escreva uma palavra com pelo menos 3 letras.' : 'Use só letras, sem espaço, número ou tracinho.';
          erro.hidden = false;
          $('#f-palavra').focus();
          return;
        }
        ir('jogo', { palavra, tema: $('#f-tema').value.trim() });
      });
      $('#voltar').onclick = () => ir('menu');
    },

    jogo(familia) {
      const nivel = FORCA_NIVEIS.find((n) => n.id === dados.nivel);
      const { palavra, tema } = familia || sortear();
      const letras = [...palavra];
      const base = letras.map(forcaBase);
      const tentadas = new Set();
      let erros = 0, acabou = false;
      const valendo = () => (erros <= 1 ? 3 : erros <= 3 ? 2 : 1);
      const faltam = () => [...new Set(base)].filter((l) => !tentadas.has(l));

      raiz.innerHTML = `<section class="tela forca-tela">
        <header class="topo">
          <button class="icone-btn" id="voltar" aria-label="Voltar para as instruções">${Arte.i('voltar')}</button>
          <div style="flex:1;min-width:0"><div class="sub">${familia ? 'Palavra da família' : `${nivel.nome} · ${nivel.nota}`}</div><h1>Jogo da Forca</h1></div>
          <button class="icone-btn" id="som" aria-label="Ligar ou desligar o som">${Arte.i(Som.ligado ? 'som' : 'mudo')}</button>
        </header>
        <div class="forca-palco">
          <div class="forca-arte" id="forca-arte" role="img"></div>
          <div class="forca-info">
            ${tema ? `<span class="forca-rotulo">Tema</span><b class="forca-tema">${esc(tema)}</b>` : ''}
            <span class="forca-rotulo">Chances</span><b class="forca-chances" id="forca-chances"></b>
          </div>
        </div>
        <div class="forca-palavra" id="forca-palavra" role="img" style="--n:${letras.length}"></div>
        <p class="o-que-fazer forca-msg" id="forca-msg" aria-live="polite">Toque em uma letra para começar.</p>
        <div class="forca-teclado" id="forca-teclado">
          ${'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').map((l) => `<button type="button" class="forca-tecla" data-l="${l}" aria-label="Letra ${l}">${l}</button>`).join('')}
          <button type="button" class="forca-tecla dica" id="forca-dica">Dica</button>
        </div>
        <div class="forca-fim" id="forca-fim" hidden>
          <div id="forca-cor"></div>
          <button class="btn" id="forca-outra">${familia ? 'Escrever outra palavra' : 'Outra palavra'}</button>
          <button class="link-btn" id="forca-menu">${familia ? 'Voltar para as instruções' : 'Trocar a dificuldade'}</button>
        </div>
      </section>`;

      const dizer = (txt) => { $('#forca-msg').textContent = txt; };
      const pintar = (revelar) => {
        const resta = FORCA_CHANCES - erros;
        $('#forca-arte').innerHTML = forcaDesenho(erros);
        $('#forca-arte').setAttribute('aria-label', `Biscoito com ${resta} de ${FORCA_CHANCES} pedaços`);
        $('#forca-chances').textContent = `${resta} de ${FORCA_CHANCES}`;
        $('#forca-palavra').innerHTML = letras.map((l, i) => {
          const sabe = tentadas.has(base[i]);
          return `<span class="forca-letra ${!sabe && revelar ? 'faltou' : ''}">${sabe || revelar ? l : ''}</span>`;
        }).join('');
        $('#forca-palavra').setAttribute('aria-label', `Palavra de ${letras.length} letras: ${letras.map((l, i) => (tentadas.has(base[i]) || revelar ? l : 'tracinho')).join(', ')}`);
        $$('.forca-tecla[data-l]').forEach((b) => {
          const l = b.dataset.l;
          if (!tentadas.has(l)) return;
          const certa = base.includes(l);
          b.classList.add(certa ? 'certa' : 'errada');
          b.setAttribute('aria-disabled', 'true');
          b.setAttribute('aria-label', `Letra ${l}: ${certa ? 'tem na palavra' : 'não tem na palavra'}`);
        });
      };
      function terminar(ganhou) {
        acabou = true;
        pintar(!ganhou);
        const cor = ganhou ? valendo() : 0;
        if (ganhou) {
          if (!familia) { dados.coracoes += cor; dados.acertos++; guardar(); }
          Som.vitoria();
          Confete.estourar(cor === 3 ? 140 : 80);
          dizer(erros === 0 ? `${palavra}! Você descobriu sem errar nenhuma letra!` : `${palavra}! Você descobriu e salvou o biscoito!`);
        } else {
          Som.erro();
          dizer(`O duende comeu o biscoito inteiro. A palavra era ${palavra}.`);
        }
        $('#forca-cor').innerHTML = ganhou ? Arte.coracoes(cor, 3, 40) : '';
        $('#forca-teclado').hidden = true;
        $('#forca-fim').hidden = false;
        $('#forca-outra').focus({ preventScroll: true });
      }
      function errou() {
        erros++;
        const arte = $('#forca-arte');
        arte.classList.remove('mordida');
        void arte.offsetWidth;                       // recomeça a animação da mordida
        arte.classList.add('mordida');
      }
      function tentar(l) {
        if (acabou || tentadas.has(l)) return;
        tentadas.add(l);
        const vezes = base.filter((b) => b === l).length;
        if (vezes) {
          Som.ok();
          if (!faltam().length) return terminar(true);
          pintar();
          return dizer(vezes === 1 ? `Boa! A palavra tem a letra ${l}.` : `Boa! A letra ${l} aparece ${vezes} vezes.`);
        }
        errou();
        if (erros >= FORCA_CHANCES) return terminar(false);
        Som.erro();
        pintar();
        const resta = FORCA_CHANCES - erros;
        dizer(`Não tem a letra ${l}. O duende comeu um pedaço: ${resta === 1 ? 'resta 1 chance' : `restam ${resta} chances`}.`);
      }
      function dica() {
        if (acabou) return;
        if (erros >= FORCA_CHANCES - 1) return dizer('Só resta 1 chance: agora é sem dica.');
        const l = escolher(faltam());
        tentadas.add(l);
        errou();
        Som.toque();
        if (!faltam().length) return terminar(true);
        pintar();
        dizer(`Dica: a palavra tem a letra ${l}. O duende comeu um pedaço em troca.`);
      }

      $('#forca-teclado').addEventListener('click', (ev) => {
        const b = ev.target.closest('.forca-tecla');
        if (!b || acabou) return;
        if (b.id === 'forca-dica') return dica();
        if (tentadas.has(b.dataset.l)) return dizer(`Você já tentou a letra ${b.dataset.l}. Escolha outra.`);
        tentar(b.dataset.l);
      });
      // Em computador dá para jogar pelo teclado de verdade
      const tecla = (ev) => {
        if (ev.ctrlKey || ev.metaKey || ev.altKey || App.fecharModal || ev.key.length !== 1) return;
        const l = forcaBase(ev.key);
        if (/^[A-Z]$/.test(l)) tentar(l);
      };
      document.addEventListener('keydown', tecla);
      $('#forca-outra').onclick = () => { Som.toque(); ir(familia ? 'familia' : 'jogo'); };
      $('#forca-menu').onclick = () => ir('menu');
      $('#voltar').onclick = () => ir('menu');
      $('#som').onclick = (ev) => { ev.currentTarget.innerHTML = Arte.i(Som.alternar() ? 'som' : 'mudo'); };

      App.partida = { palavra, tema, erros: () => erros, acabou: () => acabou, tentar, dica };
      App.limpar = () => { document.removeEventListener('keydown', tecla); App.partida = null; };
      pintar();
    },
  };

  telas.menu();
}
