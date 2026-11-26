'use strict';
/* As cinco missões do detetive. Cada jogo recebe (el, { nivel }, { fim(estrelas), falha(msg) })
   e devolve uma função que cancela seus temporizadores. nivel: 'f' fácil, 'm' médio. */

const MISSOES = [
  { id: 'memoria', nome: 'Memória dos Biscoitos', simbolo: '🍪',
    objetivo: (n) => `encontrar os ${n === 'm' ? 8 : 6} pares de figuras iguais.`,
    passos: () => [
      'Toque em uma carta para virar e ver a figura.',
      'Toque em outra carta. Se as duas figuras forem iguais, o par fica aberto.',
      'Se forem diferentes, elas viram de novo. Guarde na memória onde cada uma estava!',
    ],
    coracoes: 'Quanto menos tentativas, mais corações.' },
  { id: 'chuva', nome: 'Chuva de Lebkuchen', simbolo: '🥨',
    objetivo: (n) => `pegar ${n === 'm' ? 15 : 10} guloseimas antes de o tempo acabar.`,
    passos: () => [
      'Biscoitos, presentes e maçãs caem do alto. Toque neles para pegar: cada um vale 1 ponto.',
      'Não toque no carvão (a bola preta 🌑): ele tira 1 ponto.',
      'A barra no alto é o tempo. Pegue todas antes de a barra esvaziar.',
    ],
    coracoes: 'Quanto mais rápido terminar, mais corações.',
    trad: 'Lebkuchen é o pão de mel alemão · o carvão é do Pelznickel, o ajudante bravo do São Nicolau' },
  { id: 'intruso', nome: 'O Wichtel Escondido', simbolo: '🔎',
    objetivo: () => 'achar o desenho diferente dos outros em cada rodada.',
    passos: (n) => [
      'Aparecem vários desenhos iguais e apenas um diferente.',
      'Toque no desenho diferente: é ali que o Wichtel se escondeu.',
      `São ${n === 'm' ? 6 : 5} rodadas, e os desenhos vão ficando mais parecidos.`,
    ],
    coracoes: 'Sem tocar em nenhum desenho errado, ganha 3 corações.',
    trad: 'Wichtel é o duende de Natal, em alemão' },
  { id: 'familia', nome: 'Tarefas do Nikolaus', simbolo: '🎅',
    objetivo: () => 'cumprir 3 tarefas de verdade, fora do celular.',
    passos: () => [
      'Leia a tarefa que aparece na tela e faça de verdade, com a família.',
      'Terminou? Chame um adulto: ele segura o botão verde até encher, para confirmar.',
      'Não gostou de uma tarefa? Dá para trocar até 2 vezes.',
    ],
    coracoes: 'Cumprindo as 3 tarefas, ganha 3 corações.',
    trad: 'Nikolaus é o São Nicolau, o Papai Noel alemão' },
  { id: 'luzes', nome: 'Velas do Advento', simbolo: '🕯️',
    objetivo: () => 'repetir a ordem em que as velas acendem.',
    passos: (n) => [
      'Primeiro só observe: as velas acendem uma de cada vez.',
      'Quando aparecer “Sua vez!”, toque nas velas na mesma ordem.',
      `A cada acerto entra mais uma vela, até a sequência chegar a ${n === 'm' ? 6 : 4}.`,
    ],
    coracoes: 'Sem errar nenhuma vez, ganha 3 corações.' },
];

const Jogos = {};

/* ---------- 1. Jogo da Memória ---------- */
Jogos.memoria = function (el, { nivel }, { fim }) {
  const pares = nivel === 'm' ? 8 : 6;
  const figuras = embaralhar(['🥨', '🍪', '🎄', '🕯️', '⭐', '🔔', '🍎', '🌰', '🦌', '🎁', '🏠', '🍯']).slice(0, pares);
  const cartas = embaralhar([...figuras, ...figuras]);
  let abertas = [], achados = 0, tentativas = 0, travado = false;
  const esperas = [];
  el.innerHTML = `
    <p class="jogo-dica">Vire duas cartas por vez e encontre os ${pares} pares iguais.</p>
    <div class="mem-grade ${pares === 8 ? 'g4' : ''}">
      ${cartas.map((f, i) => `<button class="mem-carta" data-i="${i}" aria-label="Carta ${i + 1}"><span class="mem-frente">${Arte.coracao(34)}</span><span class="mem-verso">${f}</span></button>`).join('')}
    </div>
    <p class="jogo-placar">Tentativas: <b id="mem-t">0</b></p>`;
  $('.mem-grade', el).addEventListener('click', (e) => {
    const carta = e.target.closest('.mem-carta');
    if (!carta || travado || carta.classList.contains('virada')) return;
    carta.classList.add('virada');
    carta.setAttribute('aria-label', 'Carta ' + cartas[+carta.dataset.i]);
    Som.toque();
    abertas.push(carta);
    if (abertas.length < 2) return;
    tentativas++;
    $('#mem-t', el).textContent = tentativas;
    const [a, b] = abertas;
    abertas = [];
    if (cartas[+a.dataset.i] === cartas[+b.dataset.i]) {
      a.classList.add('achada'); b.classList.add('achada');
      achados++;
      Som.ok();
      if (achados === pares) {
        const estrelas = tentativas <= pares + 3 ? 3 : tentativas <= pares + 7 ? 2 : 1;
        esperas.push(setTimeout(() => fim(estrelas), 700));
      }
    } else {
      travado = true;
      esperas.push(setTimeout(() => {
        [a, b].forEach((c) => { c.classList.remove('virada'); c.setAttribute('aria-label', 'Carta ' + (+c.dataset.i + 1)); });
        travado = false;
      }, 850));
    }
  });
  return () => esperas.forEach(clearTimeout);
};

/* ---------- 2. Chuva de Presentes ---------- */
Jogos.chuva = function (el, { nivel }, { fim, falha }) {
  const meta = nivel === 'm' ? 15 : 10;
  const tempo = nivel === 'm' ? 30 : 35;
  let pontos = 0, restante = tempo, acabou = false;
  el.innerHTML = `
    <div class="chuva-topo"><span>Guloseimas: <b id="ch-p">0</b>/${meta}</span><span class="chuva-tempo" role="img" aria-label="Tempo restante"><i id="ch-t"></i></span></div>
    <p class="jogo-dica">Toque nas guloseimas que caem. Não toque no carvão 🌑!</p>
    <div class="chuva-ceu" id="ch-ceu"></div>`;
  const ceu = $('#ch-ceu', el);
  ceu.style.setProperty('--queda', ceu.clientHeight + 80 + 'px');

  const cria = setInterval(() => {
    const ruim = Math.random() < 0.22;
    const item = document.createElement('button');
    item.className = 'chuva-item';
    item.textContent = ruim ? '🌑' : escolher(['🍪', '🍪', '🥨', '🎁', '🍎']);
    item.setAttribute('aria-label', ruim ? 'Carvão' : 'Guloseima');
    if (ruim) item.dataset.ruim = '1';
    item.style.left = Math.round(Math.random() * Math.max(0, ceu.clientWidth - 64)) + 'px';
    item.style.animationDuration = (nivel === 'm' ? 2.3 : 3) + Math.random() * 1.4 + 's';
    item.addEventListener('animationend', () => item.remove());
    ceu.appendChild(item);
  }, nivel === 'm' ? 480 : 560);

  const relogio = setInterval(() => {
    restante -= 0.1;
    $('#ch-t', el).style.width = Math.max(0, (restante / tempo) * 100) + '%';
    if (restante <= 0 && !acabou) {
      encerrar();
      falha(`O tempo acabou! Você pegou ${pontos} de ${meta} guloseimas.`);
    }
  }, 100);

  function encerrar() { acabou = true; clearInterval(cria); clearInterval(relogio); }
  function flutua(x, y, txt, ruim) {
    const m = document.createElement('span');
    m.className = 'chuva-mais' + (ruim ? ' ruim' : '');
    m.textContent = txt;
    m.style.left = x + 'px'; m.style.top = y + 'px';
    ceu.appendChild(m);
    setTimeout(() => m.remove(), 600);
  }
  ceu.addEventListener('pointerdown', (e) => {
    const item = e.target.closest('.chuva-item');
    if (!item || acabou) return;
    e.preventDefault();
    const caixa = ceu.getBoundingClientRect();
    const ruim = !!item.dataset.ruim;
    item.remove();
    if (ruim) {
      pontos = Math.max(0, pontos - 1);
      Som.erro();
      flutua(e.clientX - caixa.left - 10, e.clientY - caixa.top - 20, '-1', true);
    } else {
      pontos++;
      Som.ok();
      flutua(e.clientX - caixa.left - 10, e.clientY - caixa.top - 20, '+1', false);
    }
    $('#ch-p', el).textContent = pontos;
    if (pontos >= meta) {
      encerrar();
      const sobra = restante / tempo;
      setTimeout(() => fim(sobra > 0.4 ? 3 : sobra > 0.15 ? 2 : 1), 300);
    }
  });
  return encerrar;
};

/* ---------- 3. Ache o Intruso ---------- */
Jogos.intruso = function (el, { nivel }, { fim }) {
  const faceis = [['🎄', '🎁'], ['🍪', '🥨'], ['🕯️', '🔔'], ['🦌', '🐿️'], ['🎅', '🤶']];
  const dificeis = [['😀', '😉'], ['🍎', '🍅'], ['🌕', '🌝'], ['🐻', '🐨']];
  const rodadas = nivel === 'm'
    ? [[3, faceis[0]], [4, faceis[2]], [4, faceis[4]], [5, dificeis[0]], [5, dificeis[1]], [5, dificeis[2]]]
    : [[3, faceis[0]], [3, faceis[1]], [4, faceis[2]], [4, faceis[3]], [4, faceis[4]]];
  let r = 0, erros = 0, espera = 0;

  function desenhar() {
    const [lado, par] = rodadas[r];
    const [comum, diferente] = Math.random() < 0.5 ? par : [par[1], par[0]];
    const alvo = Math.floor(Math.random() * lado * lado);
    el.innerHTML = `
      <p class="jogo-placar">Rodada ${r + 1} de ${rodadas.length}</p>
      <p class="jogo-dica">Toque no desenho diferente: o Wichtel <span class="trad">(duende de Natal)</span> se escondeu nele.</p>
      <div class="int-grade ${lado === 5 ? 'c5' : ''}" style="grid-template-columns: repeat(${lado}, 1fr)">
        ${Array.from({ length: lado * lado }, (_, i) => `<button class="int-item" data-i="${i}" aria-label="Desenho ${i + 1}">${i === alvo ? diferente : comum}</button>`).join('')}
      </div>`;
    $('.int-grade', el).addEventListener('click', (e) => {
      const item = e.target.closest('.int-item');
      if (!item || espera) return;
      if (+item.dataset.i === alvo) {
        item.classList.add('certo');
        Som.ok();
        espera = setTimeout(() => {
          espera = 0;
          r++;
          if (r >= rodadas.length) fim(erros === 0 ? 3 : erros <= 2 ? 2 : 1);
          else desenhar();
        }, 550);
      } else {
        erros++;
        Som.erro();
        item.classList.remove('treme');
        void item.offsetWidth;
        item.classList.add('treme');
      }
    });
  }
  desenhar();
  return () => clearTimeout(espera);
};

/* ---------- 4. Desafio em Família (fora da tela) ---------- */
Jogos.familia = function (el, opcoes, { fim }) {
  const desafios = embaralhar([
    'Deseje “Frohe Weihnachten” (Feliz Natal em alemão) para 3 pessoas.',
    'Conte até cinco em alemão: eins, zwei, drei, vier, fünf!',
    'Pergunte a alguém mais velho como era o Natal quando era criança.',
    'Descubra com a família uma palavra em alemão e repita em voz alta.',
    'Cante um pedacinho de “Noite Feliz” ou “O Tannenbaum” (“Ó pinheirinho”, em alemão) para alguém.',
    'Dê um abraço bem apertado em 3 pessoas da família.',
    'Diga “Danke!” (obrigado em alemão) para quem preparou a comida.',
    'Ajude um adulto a arrumar a mesa ou guardar alguma coisa.',
    'Descubra qual é a comida de Natal favorita de um adulto.',
    'Faça uma careta engraçada até alguém dar risada.',
    'Faça um desenho de uma casa enxaimel e mostre para alguém.',
    'Diga a alguém da família uma coisa que você gosta nessa pessoa.',
  ]);
  const total = 3;
  let feitos = 0, pos = 0, trocas = 2, segura = 0;

  function desenhar() {
    el.innerHTML = `
      <div class="fam-pontos" role="img" aria-label="${feitos} de ${total} tarefas cumpridas">${Array.from({ length: total }, (_, i) => `<i class="${i < feitos ? 'on' : ''}"></i>`).join('')}</div>
      <div class="cartao claro fam-cartao">
        <span class="etiqueta kid">Tarefa ${feitos + 1} de ${total}</span>
        <p class="texto">${esc(desafios[pos])}</p>
      </div>
      <p class="jogo-dica">Fez a tarefa de verdade? Chame um adulto para segurar o botão até encher.</p>
      <button class="btn segurar" id="fam-ok"><i></i><span>Segure para confirmar</span></button>
      <button class="btn sec peq" id="fam-troca" style="align-self:center" ${trocas ? '' : 'disabled'}>Trocar tarefa (${trocas})</button>`;
    const botao = $('#fam-ok', el);
    const soltar = () => { clearTimeout(segura); segura = 0; botao.classList.remove('segurando'); };
    const concluir = () => {
      soltar();
      feitos++; pos++;
      Som.ok();
      if (feitos >= total) fim(3); else desenhar();
    };
    botao.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      botao.classList.add('segurando');
      Som.toque();
      segura = setTimeout(concluir, 1400);
    });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => botao.addEventListener(ev, soltar));
    botao.addEventListener('contextmenu', (e) => e.preventDefault());
    botao.addEventListener('click', (e) => { if (e.detail === 0) concluir(); }); // teclado
    $('#fam-troca', el).addEventListener('click', () => { if (!trocas) return; trocas--; pos++; Som.toque(); desenhar(); });
  }
  desenhar();
  return () => clearTimeout(segura);
};

/* ---------- 5. Luzinhas Mágicas (repita a sequência) ---------- */
Jogos.luzes = function (el, { nivel }, { fim }) {
  const maximo = nivel === 'm' ? 6 : 4;
  const tons = [392, 494, 587, 698];
  const nomes = ['vermelha', 'verde', 'amarela', 'azul'];
  let seq = [Math.floor(Math.random() * 4), Math.floor(Math.random() * 4)];
  let vez = false, pos = 0, erros = 0, vivo = true;
  const esperas = [];
  const depois = (fn, ms) => esperas.push(setTimeout(() => vivo && fn(), ms));
  el.innerHTML = `
    <p class="jogo-placar" id="lz-r"></p>
    <p class="luz-status" id="lz-s" aria-live="polite">Observe a ordem das velas…</p>
    <div class="luz-grade">${[0, 1, 2, 3].map((c) => `<button class="luz-pad" data-c="${c}" aria-label="Vela ${nomes[c]}"></button>`).join('')}</div>`;
  const pads = $$('.luz-pad', el);
  const status = (t) => { $('#lz-s', el).textContent = t; };
  const acender = (c, ms = 380) => {
    pads[c].classList.add('acesa');
    Som.nota(tons[c], ms / 1000, 'triangle', 0.18);
    depois(() => pads[c].classList.remove('acesa'), ms);
  };
  function mostrar() {
    vez = false; pos = 0;
    $('#lz-r', el).textContent = `Sequência de ${seq.length} velas (até ${maximo})`;
    status('Observe a ordem das velas…');
    seq.forEach((c, i) => depois(() => acender(c), 700 + i * 640));
    depois(() => { vez = true; status('Sua vez! Toque nas velas na mesma ordem.'); }, 700 + seq.length * 640);
  }
  $('.luz-grade', el).addEventListener('pointerdown', (e) => {
    const pad = e.target.closest('.luz-pad');
    if (!pad || !vez) return;
    const c = +pad.dataset.c;
    acender(c, 220);
    if (c !== seq[pos]) {
      vez = false; erros++;
      Som.erro();
      status('Ops, não era essa! Observe de novo…');
      depois(mostrar, 1100);
      return;
    }
    pos++;
    if (pos < seq.length) return;
    vez = false;
    if (seq.length >= maximo) {
      status('Perfeito!');
      depois(() => fim(erros === 0 ? 3 : erros <= 2 ? 2 : 1), 600);
    } else {
      status('Muito bem!');
      Som.ok();
      seq.push(Math.floor(Math.random() * 4));
      depois(mostrar, 900);
    }
  });
  mostrar();
  return () => { vivo = false; esperas.forEach(clearTimeout); };
};
