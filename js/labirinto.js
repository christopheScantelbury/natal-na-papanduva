'use strict';
/* Labirinto do Wichtel: jogo solo com 20 fases. Cada jogador tem o seu perfil e o seu progresso.
   Objetivo: levar os corações de Lebkuchen até a casa enxaimel. A partir da fase 4 aparece o
   Pelznickel; a partir da 7 há fases "de noite", em que só se enxerga perto do Wichtel. */

const LAB_FASES = 20;
const N = 1, L = 2, S = 4, O = 8;                     // norte, leste, sul, oeste
const DX = { 1: 0, 2: 1, 4: 0, 8: -1 };
const DY = { 1: -1, 2: 0, 4: 1, 8: 0 };
const OPOSTO = { 1: 4, 2: 8, 4: 1, 8: 2 };

function labConfig(n) {
  const cols = Math.min(5 + Math.floor(n / 2), 11);
  return {
    n, cols, rows: Math.min(cols + 2, 13),
    inimigos: n < 4 ? 0 : n < 9 ? 1 : n < 15 ? 2 : 3,
    escuro: n >= 7 && (n % 3 === 1 || n >= 18),
    velInimigo: 2.1 + n * 0.09,                        // casas por segundo (o Wichtel anda a 6)
    cacador: n >= 12 ? 0.55 : n >= 6 ? 0.3 : 0.1,       // chance de o Pelznickel ir atrás do jogador
    lacos: n < 4 ? 0.15 : 0.5,                          // becos abertos, para dar por onde fugir
  };
}

/* Mesma fase, mesmo labirinto: o sorteio usa a fase como semente */
function sementeada(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gerarLabirinto(cfg) {
  const { cols, rows } = cfg;
  const rnd = sementeada(cfg.n * 7919 + 13);
  const g = new Uint8Array(cols * rows);               // lados abertos de cada casa
  const id = (x, y) => y * cols + x;
  const dentro = (x, y) => x >= 0 && y >= 0 && x < cols && y < rows;
  const inicio = [0, rows - 1];

  const visto = new Uint8Array(cols * rows);
  const pilha = [inicio];
  visto[id(...inicio)] = 1;
  while (pilha.length) {
    const [x, y] = pilha[pilha.length - 1];
    const livres = [N, L, S, O].filter((d) => dentro(x + DX[d], y + DY[d]) && !visto[id(x + DX[d], y + DY[d])]);
    if (!livres.length) { pilha.pop(); continue; }
    const d = livres[Math.floor(rnd() * livres.length)];
    const nx = x + DX[d], ny = y + DY[d];
    g[id(x, y)] |= d; g[id(nx, ny)] |= OPOSTO[d];
    visto[id(nx, ny)] = 1;
    pilha.push([nx, ny]);
  }
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const abertos = [N, L, S, O].filter((d) => g[id(x, y)] & d).length;
    if (abertos !== 1 || rnd() > cfg.lacos) continue;
    const fechados = [N, L, S, O].filter((d) => !(g[id(x, y)] & d) && dentro(x + DX[d], y + DY[d]));
    if (!fechados.length) continue;
    const d = fechados[Math.floor(rnd() * fechados.length)];
    g[id(x, y)] |= d; g[id(x + DX[d], y + DY[d])] |= OPOSTO[d];
  }

  const distancias = (de) => {
    const dist = new Int16Array(cols * rows).fill(-1);
    const fila = [de];
    dist[id(...de)] = 0;
    for (let i = 0; i < fila.length; i++) {
      const [x, y] = fila[i];
      for (const d of [N, L, S, O]) {
        if (!(g[id(x, y)] & d)) continue;
        const nx = x + DX[d], ny = y + DY[d];
        if (dist[id(nx, ny)] !== -1) continue;
        dist[id(nx, ny)] = dist[id(x, y)] + 1;
        fila.push([nx, ny]);
      }
    }
    return dist;
  };
  const dist = distancias(inicio);
  let casa = inicio, maior = 0;
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (dist[id(x, y)] > maior) { maior = dist[id(x, y)]; casa = [x, y]; }

  const ocupadas = [inicio, casa];
  const sortearCasa = (distMin, afastamento) => {
    for (let tentativa = 0; tentativa < 400; tentativa++) {
      const x = Math.floor(rnd() * cols), y = Math.floor(rnd() * rows);
      const folga = tentativa < 250 ? afastamento : 1;
      if (dist[id(x, y)] < (tentativa < 250 ? distMin : 2)) continue;
      if (ocupadas.some(([ox, oy]) => Math.abs(ox - x) + Math.abs(oy - y) < folga)) continue;
      ocupadas.push([x, y]);
      return [x, y];
    }
    return null;
  };
  const coracoes = [0, 1, 2].map(() => sortearCasa(Math.floor(maior * 0.3), 3)).filter(Boolean);
  const inimigos = Array.from({ length: cfg.inimigos }, () => sortearCasa(Math.floor(maior * 0.5), 3)).filter(Boolean);
  return { cols, rows, g, inicio, casa, coracoes, inimigos, distancias };
}

/* ---------- Desenhos do jogo (os mesmos da identidade, como imagens) ---------- */
let SPRITES = null;
function spritesLabirinto() {
  if (SPRITES) return SPRITES;
  const XMLNS = '<svg xmlns="http://www.w3.org/2000/svg" ';
  const img = (svg) => { const i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); return i; };
  SPRITES = {
    noel: img(`${XMLNS}width="86" height="114" viewBox="22 4 86 114">${Arte._wichtel}</svg>`),
    casa: img(Arte.casa(200).replace('<svg ', XMLNS)),
    cor: img(Arte.coracao(48).replace('<svg ', XMLNS)),
    pelz: img(`${XMLNS}width="100" height="100" viewBox="0 0 100 100">
      <path d="M26 30 L18 6 L40 22 Z M74 30 L82 6 L60 22 Z" fill="#E9A52B" stroke="#3E2416" stroke-width="3" stroke-linejoin="round"/>
      <circle cx="50" cy="55" r="36" fill="#5A3A22" stroke="#3E2416" stroke-width="4"/>
      <circle cx="37" cy="49" r="9" fill="#FFFAEF"/><circle cx="63" cy="49" r="9" fill="#FFFAEF"/>
      <circle cx="39" cy="51" r="4" fill="#3E2416"/><circle cx="61" cy="51" r="4" fill="#3E2416"/>
      <path d="M36 72 Q50 63 64 72" fill="none" stroke="#FFFAEF" stroke-width="4" stroke-linecap="round"/></svg>`),
  };
  return SPRITES;
}

/* ---------- Motor da fase ---------- */
function motorLabirinto(canvas, cfg, { aoMudar, fim, falha }) {
  const lab = gerarLabirinto(cfg);
  const { cols, rows, g } = lab;
  const spr = spritesLabirinto();
  const ctx = canvas.getContext('2d');
  const aberto = (x, y, d) => (g[y * cols + x] & d) !== 0;
  const novo = (x, y, vel) => ({ x, y, ix: x, iy: y, dir: 0, prox: 0, proxAte: 0, t: 0, vel });
  const jog = novo(lab.inicio[0], lab.inicio[1], 6);
  const inimigos = lab.inimigos.map(([x, y]) => novo(x, y, cfg.velInimigo));
  const pegos = lab.coracoes.map(() => false);
  let cel = 30, dpr = 1, vivo = true, rodando = false, quadro = 0, ultimo = 0, tempo = 0, vidas = 3, protegido = 0, distJog = null;

  function medir() {
    const palco = canvas.parentElement;
    const alt = Math.max(200, innerHeight - palco.offsetTop - 196);
    cel = Math.max(16, Math.floor(Math.min((palco.clientWidth - 8) / cols, alt / rows, 70)));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.style.width = cel * cols + 'px';
    canvas.style.height = cel * rows + 'px';
    canvas.width = cel * cols * dpr;
    canvas.height = cel * rows * dpr;
  }
  const posicao = (e) => [e.x + (e.dir ? DX[e.dir] * e.t : 0), e.y + (e.dir ? DY[e.dir] * e.t : 0)];

  function escolherJogador(e) {
    if (e.prox && tempo > e.proxAte) e.prox = 0;
    if (e.prox && aberto(e.x, e.y, e.prox)) { e.dir = e.prox; e.prox = 0; }
    else if (!e.dir || !aberto(e.x, e.y, e.dir)) e.dir = 0;
  }
  function escolherInimigo(e) {
    let opcoes = [N, L, S, O].filter((d) => aberto(e.x, e.y, d));
    const semVolta = opcoes.filter((d) => d !== OPOSTO[e.dir]);
    if (semVolta.length) opcoes = semVolta;
    if (Math.random() < cfg.cacador) {
      distJog = distJog || lab.distancias([jog.x, jog.y]);
      opcoes.sort((a, b) => distJog[(e.y + DY[a]) * cols + e.x + DX[a]] - distJog[(e.y + DY[b]) * cols + e.x + DX[b]]);
      e.dir = opcoes[0];
    } else e.dir = opcoes[Math.floor(Math.random() * opcoes.length)];
  }
  function andar(e, dt, escolher, aoChegar) {
    if (!e.dir) { escolher(e); if (!e.dir) return; }
    e.t += dt * e.vel;
    while (e.t >= 1 && rodando) {
      e.x += DX[e.dir]; e.y += DY[e.dir]; e.t -= 1;
      if (aoChegar) aoChegar(e);
      if (!rodando) return;
      escolher(e);
      if (!e.dir) { e.t = 0; return; }
    }
  }
  function chegouJogador(e) {
    distJog = null;
    lab.coracoes.forEach(([cx, cy], i) => {
      if (pegos[i] || cx !== e.x || cy !== e.y) return;
      pegos[i] = true;
      Som.ok();
      aoMudar(pegos.filter(Boolean).length, vidas);
    });
    if (e.x === lab.casa[0] && e.y === lab.casa[1]) {
      rodando = false;
      fim(Math.max(1, pegos.filter(Boolean).length), pegos.filter(Boolean).length);
    }
  }
  function susto() {
    vidas--;
    Som.erro();
    aoMudar(pegos.filter(Boolean).length, vidas);
    if (vidas <= 0) { rodando = false; falha('O Pelznickel (ajudante bravo do São Nicolau) pegou você três vezes.'); return; }
    Object.assign(jog, { x: jog.ix, y: jog.iy, dir: 0, prox: 0, t: 0 });
    inimigos.forEach((e) => Object.assign(e, { x: e.ix, y: e.iy, dir: 0, t: 0 }));
    distJog = null;
    protegido = tempo + 1.5;
  }
  function atualizar(dt) {
    tempo += dt;
    andar(jog, dt, escolherJogador, chegouJogador);
    if (!rodando) return;
    inimigos.forEach((e) => andar(e, dt, escolherInimigo));
    if (tempo < protegido) return;
    const [jx, jy] = posicao(jog);
    if (inimigos.some((e) => { const [ex, ey] = posicao(e); return Math.abs(ex - jx) + Math.abs(ey - jy) < 0.62; })) susto();
  }

  function desenhar() {
    const A = cel * cols, B = cel * rows;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#FFFAEF';
    ctx.fillRect(0, 0, A, B);
    ctx.fillStyle = '#F1E4CB';                           // pontinhos de neve pisada
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) ctx.fillRect(x * cel + cel / 2 - 1.5, y * cel + cel / 2 - 1.5, 3, 3);

    const [hx, hy] = lab.casa;
    ctx.fillStyle = '#FFE2A3';
    ctx.fillRect(hx * cel + 2, hy * cel + 2, cel - 4, cel - 4);
    if (spr.casa.complete) ctx.drawImage(spr.casa, hx * cel + cel * 0.04, hy * cel + cel * 0.1, cel * 0.92, cel * 0.78);

    lab.coracoes.forEach(([cx, cy], i) => {
      if (pegos[i] || !spr.cor.complete) return;
      const t = cel * (0.56 + 0.05 * Math.sin(tempo * 4 + i));
      ctx.drawImage(spr.cor, cx * cel + (cel - t) / 2, cy * cel + (cel - t) / 2, t, t);
    });

    ctx.strokeStyle = '#3E2416';
    ctx.lineWidth = Math.max(3, cel * 0.13);
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      if (!aberto(x, y, N)) { ctx.moveTo(x * cel, y * cel); ctx.lineTo((x + 1) * cel, y * cel); }
      if (!aberto(x, y, O)) { ctx.moveTo(x * cel, y * cel); ctx.lineTo(x * cel, (y + 1) * cel); }
    }
    ctx.moveTo(A, 0); ctx.lineTo(A, B); ctx.lineTo(0, B);
    ctx.stroke();

    inimigos.forEach((e) => {
      const [ex, ey] = posicao(e);
      const t = cel * 0.8;
      if (spr.pelz.complete) ctx.drawImage(spr.pelz, ex * cel + (cel - t) / 2, ey * cel + (cel - t) / 2, t, t);
    });

    const [jx, jy] = posicao(jog);
    if (!(tempo < protegido && Math.floor(tempo * 8) % 2)) {
      const alt = cel * 0.96, larg = alt * 86 / 114;
      if (spr.noel.complete) ctx.drawImage(spr.noel, jx * cel + (cel - larg) / 2, jy * cel + (cel - alt) / 2, larg, alt);
    }

    if (cfg.escuro) {
      const mx = jx * cel + cel / 2, my = jy * cel + cel / 2;
      const luz = ctx.createRadialGradient(mx, my, cel * 1.3, mx, my, cel * 3.1);
      luz.addColorStop(0, 'rgba(24,30,44,0)');
      luz.addColorStop(1, 'rgba(24,30,44,0.97)');
      ctx.fillStyle = luz;
      ctx.fillRect(0, 0, A, B);
      ctx.fillStyle = '#E9A52B';                         // a janela acesa da casa serve de farol
      ctx.fillRect(hx * cel + cel * 0.36, hy * cel + cel * 0.36, cel * 0.28, cel * 0.28);
    }
  }

  function passo(agora) {
    if (!vivo) return;
    const dt = Math.min(0.05, Math.max(0, (agora - ultimo) / 1000));
    ultimo = agora;
    if (rodando) atualizar(dt);
    desenhar();
    quadro = requestAnimationFrame(passo);
  }

  function mover(d) {
    if (!rodando) return;
    if (jog.dir && d === OPOSTO[jog.dir]) {              // meia-volta na hora
      jog.x += DX[jog.dir]; jog.y += DY[jog.dir];
      jog.t = 1 - jog.t; jog.dir = d; jog.prox = 0;
      return;
    }
    jog.prox = d;
    jog.proxAte = tempo + 0.7;
  }
  const TECLAS = { ArrowUp: N, ArrowRight: L, ArrowDown: S, ArrowLeft: O, w: N, d: L, s: S, a: O, W: N, D: L, S: S, A: O };
  const tecla = (e) => { const d = TECLAS[e.key]; if (!d) return; e.preventDefault(); mover(d); };
  let toque = null;
  const baixar = (e) => { toque = [e.clientX, e.clientY]; };
  const arrastar = (e) => {
    if (!toque) return;
    const dx = e.clientX - toque[0], dy = e.clientY - toque[1];
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    mover(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? L : O) : (dy > 0 ? S : N));
    toque = [e.clientX, e.clientY];
  };
  const soltar = () => { toque = null; };
  const redimensionar = () => { medir(); desenhar(); };
  window.addEventListener('keydown', tecla);
  window.addEventListener('resize', redimensionar);
  canvas.addEventListener('pointerdown', baixar);
  canvas.addEventListener('pointermove', arrastar);
  canvas.addEventListener('pointerup', soltar);
  canvas.addEventListener('pointercancel', soltar);

  medir();
  aoMudar(0, vidas);
  ultimo = performance.now();
  quadro = requestAnimationFrame(passo);
  desenhar();

  return {
    mover,
    estado: () => ({ x: jog.x, y: jog.y, dir: jog.dir, coracoes: pegos.filter(Boolean).length, vidas, rodando }),
    comecar() { rodando = true; ultimo = performance.now(); },
    parar() {
      vivo = false; rodando = false;
      cancelAnimationFrame(quadro);
      window.removeEventListener('keydown', tecla);
      window.removeEventListener('resize', redimensionar);
    },
  };
}

/* ================= Telas do Labirinto ================= */
function telaLabirinto() {
  const dados = Object.assign({ jogadores: [] }, Store.get('lab', {}));
  const guardar = () => Store.set('lab', dados);
  const totalDe = (j) => Object.values(j.fases || {}).reduce((s, v) => s + v, 0);
  const proximaDe = (j) => { let n = 1; while (n < LAB_FASES && j.fases[n]) n++; return n; };
  const ir = (tela, a, b) => transicao(() => { limparTela(); window.scrollTo(0, 0); telas[tela](a, b); });

  const telas = {
    jogadores() {
      const ordem = [...dados.jogadores].sort((a, b) => totalDe(b) - totalDe(a));
      const lider = ordem.length > 1 && totalDe(ordem[0]) > totalDe(ordem[1]) ? ordem[0].id : null;
      raiz.innerHTML = `<section class="tela">
        <header class="topo"><a class="icone-btn" href="#/" aria-label="Voltar">${Arte.i('voltar')}</a><div style="flex:1;min-width:0"><div class="sub">${de('Wichtel-Labyrinth')}</div><h1>Labirinto do Wichtel</h1></div></header>
        <div class="cartao claro" style="flex-direction:row;align-items:center;gap:14px">
          ${Arte.wichtel(64)}
          <p class="nota"><b>Para jogar sozinho.</b> Leve o ${de('Wichtel')} pelo labirinto até a casa. São <b>${LAB_FASES} fases</b>, cada vez mais difíceis.</p>
        </div>
        <ol class="como-jogar">
          <li>Escreva o seu nome e toque em Entrar. Cada jogador tem as suas próprias fases.</li>
          <li>Para andar, deslize o dedo no labirinto ou toque nas setas. O duende anda até bater em uma parede.</li>
          <li>Chegue à <b>casa</b> para passar de fase. No caminho, pegue os 3 corações de ${de('Lebkuchen')}.</li>
          <li>A partir da fase 4, fuja do ${de('Pelznickel')}: se ele encostar 3 vezes, a fase recomeça.</li>
        </ol>
        <h2 class="secao">Quem vai jogar?</h2>
        <div class="jogadores">
          ${ordem.length ? ordem.map((j) => `<div class="jogador">
            <button class="jogador-btn" data-j="${j.id}">
              <span class="avatar" aria-hidden="true">${esc(j.avatar)}</span>
              <span class="jogo-texto"><strong>${esc(j.nome)}</strong><span class="nota">${Arte.coracao(15)} ${totalDe(j)} · ${j.fases[LAB_FASES] ? 'todas as fases feitas' : 'fase ' + proximaDe(j)}</span></span>
              ${lider === j.id ? '<span class="etiqueta ok">Na frente</span>' : ''}
            </button>
            <button class="icone-btn" data-rm="${j.id}" aria-label="Remover ${esc(j.nome)}">${Arte.i('fechar', 20)}</button>
          </div>`).join('') : '<p class="vazio">Escreva o seu nome aqui embaixo para começar.</p>'}
        </div>
        <form class="adicionar" id="form-jog">
          <input class="campo" id="novo-jog" maxlength="16" placeholder="Seu nome" aria-label="Nome do novo jogador" autocomplete="off" enterkeyhint="done">
          <button class="btn peq" type="submit">Entrar</button>
        </form>
        <div class="espaco"></div>
        ${creditos()}
      </section>`;
      $('.jogadores').addEventListener('click', (e) => {
        const entrar = e.target.closest('[data-j]');
        const remover = e.target.closest('[data-rm]');
        if (entrar) ir('fases', dados.jogadores.find((j) => j.id === entrar.dataset.j));
        if (remover) {
          const j = dados.jogadores.find((x) => x.id === remover.dataset.rm);
          confirmar(`Remover ${j.nome}?`, 'O progresso deste jogador no labirinto será apagado.', 'Remover', () => {
            dados.jogadores = dados.jogadores.filter((x) => x !== j);
            guardar();
            telas.jogadores();
          });
        }
      });
      $('#form-jog').addEventListener('submit', (e) => {
        e.preventDefault();
        const nome = $('#novo-jog').value.trim();
        if (!nome) { $('#novo-jog').focus(); return; }
        if (dados.jogadores.length >= 8) return avisar('Cabem até 8 jogadores.');
        const usados = dados.jogadores.map((j) => j.avatar);
        const j = { id: Math.random().toString(36).slice(2, 9), nome, avatar: AVATARES.find((a) => !usados.includes(a)) || escolher(AVATARES), fases: {} };
        dados.jogadores.push(j);
        guardar();
        ir('fases', j);
      });
    },

    fases(j) {
      const proxima = proximaDe(j);
      raiz.innerHTML = `<section class="tela">
        <header class="topo">
          <button class="icone-btn" id="voltar" aria-label="Voltar para os jogadores">${Arte.i('voltar')}</button>
          <div style="flex:1;min-width:0"><div class="sub">Labirinto do ${de('Wichtel')}</div><h1>${esc(j.nome)}</h1></div>
          <span class="contador" role="img" aria-label="${totalDe(j)} de ${LAB_FASES * 3} corações">${Arte.coracao(20)} ${totalDe(j)}/${LAB_FASES * 3}</span>
        </header>
        <div class="fases">
          ${Array.from({ length: LAB_FASES }, (_, i) => {
            const n = i + 1, feita = j.fases[n], livre = n === 1 || j.fases[n - 1];
            const cfg = labConfig(n);
            const est = feita ? 'feita' : livre ? 'atual' : 'travada';
            return `<button class="fase ${est} ${cfg.escuro ? 'noite' : ''}" data-n="${n}" style="--i:${i}" aria-label="Fase ${n}${cfg.escuro ? ', de noite' : ''}${feita ? `, ${feita} de 3 corações` : livre ? '' : ', fechada'}" ${livre ? '' : 'aria-disabled="true"'}>
              <span class="fase-num">${n}</span>
              ${feita ? Arte.coracoes(feita, 3, 13) : `<span class="fase-tag">${cfg.escuro ? 'noite' : cfg.inimigos && n === 4 ? 'Pelznickel' : '&nbsp;'}</span>`}
            </button>`;
          }).join('')}
        </div>
        <p class="nota" style="text-align:center">Chegue à casa para liberar a próxima fase. Pegue os 3 corações para gabaritar!</p>
        <div class="espaco"></div>
        <button class="btn" id="continuar-fase">${j.fases[LAB_FASES] ? 'Jogar a fase 20 de novo' : 'Jogar a fase ' + proxima}</button>
      </section>`;
      $('#voltar').onclick = () => ir('jogadores');
      $('#continuar-fase').onclick = () => ir('jogo', j, proxima);
      $('.fases').addEventListener('click', (e) => {
        const b = e.target.closest('.fase');
        if (!b) return;
        if (b.classList.contains('travada')) { Som.toque(); return avisar('Termine a fase anterior primeiro!'); }
        ir('jogo', j, +b.dataset.n);
      });
    },

    jogo(j, n) {
      const cfg = labConfig(n);
      raiz.innerHTML = `<section class="tela lab-tela">
        <header class="topo">
          <button class="icone-btn" id="voltar" aria-label="Voltar para as fases">${Arte.i('voltar')}</button>
          <div style="flex:1;min-width:0"><div class="sub">${esc(j.nome)} · Labirinto do Wichtel</div><h1>Fase ${n}${cfg.escuro ? ' · noite' : ''}</h1></div>
          <button class="icone-btn" id="som" aria-label="Ligar ou desligar o som">${Arte.i(Som.ligado ? 'som' : 'mudo')}</button>
        </header>
        <div class="lab-hud"><span id="hud-c"></span><span id="hud-v"></span></div>
        <div class="lab-palco"><canvas id="lab" role="img" aria-label="Labirinto. Use as setas para levar o Wichtel até a casa."></canvas></div>
        <div class="dpad">
          <button class="icone-btn" data-d="${N}" aria-label="Para cima" style="grid-area:c">${Arte.i('voltar', 30).replace('<svg', '<svg style="transform:rotate(90deg)"')}</button>
          <button class="icone-btn" data-d="${O}" aria-label="Para a esquerda" style="grid-area:e">${Arte.i('voltar', 30)}</button>
          <button class="icone-btn" data-d="${S}" aria-label="Para baixo" style="grid-area:b">${Arte.i('voltar', 30).replace('<svg', '<svg style="transform:rotate(-90deg)"')}</button>
          <button class="icone-btn" data-d="${L}" aria-label="Para a direita" style="grid-area:d">${Arte.i('voltar', 30).replace('<svg', '<svg style="transform:rotate(180deg)"')}</button>
        </div>
      </section>`;

      const motor = motorLabirinto($('#lab'), cfg, {
        aoMudar(coracoes, vidas) {
          $('#hud-c').innerHTML = Arte.coracoes(coracoes, 3, 26);
          $('#hud-v').textContent = cfg.inimigos ? `Sustos que ainda aguenta: ${Math.max(0, vidas)}` : '';
        },
        fim(coracoes, pegos) {
          j.fases[n] = Math.max(j.fases[n] || 0, coracoes);
          guardar();
          Som.vitoria();
          Confete.estourar(pegos === 3 ? 160 : 80);
          modal(`<div><h2 class="destaque">Geschafft!</h2><p class="sub">é “conseguiu!” em alemão</p></div>
            <div>${Arte.coracoes(coracoes, 3, 48)}</div>
            <p>${pegos === 3 ? 'Fase gabaritada: todos os corações chegaram em casa!' : pegos ? `Você levou ${pegos} de 3 corações para casa.` : 'Você chegou em casa! Da próxima vez, tente pegar os corações no caminho.'}</p>
            <div class="modal-acoes">
              ${n < LAB_FASES ? '<button class="btn" id="proxima" data-foco>Próxima fase</button>' : '<p class="destaque">Você terminou todas as fases. Wunderbar! <span class="trad">(Maravilhoso!)</span></p>'}
              ${coracoes < 3 ? '<button class="btn sec peq" id="denovo" style="align-self:center">Tentar 3 corações</button>' : ''}
              <button class="btn sec peq" id="lista" style="align-self:center">Ver as fases</button>
            </div>`, (f) => {
            if (n < LAB_FASES) $('#proxima', f).onclick = () => ir('jogo', j, n + 1);
            if (coracoes < 3) $('#denovo', f).onclick = () => ir('jogo', j, n);
            $('#lista', f).onclick = () => ir('fases', j);
          }, { fechavel: false });
        },
        falha(msg) {
          modal(`<h2>Ops!</h2><p>${esc(msg)}</p>
            <div class="modal-acoes">
              <button class="btn" id="denovo" data-foco>Tentar de novo</button>
              <button class="btn sec peq" id="lista" style="align-self:center">Ver as fases</button>
            </div>`, (f) => {
            $('#denovo', f).onclick = () => ir('jogo', j, n);
            $('#lista', f).onclick = () => ir('fases', j);
          }, { fechavel: false });
        },
      });
      App.motor = motor;
      App.limpar = () => { motor.parar(); App.motor = null; };
      $('.dpad').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-d]'); if (b) { e.preventDefault(); motor.mover(+b.dataset.d); } });
      $('.dpad').addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b && e.detail === 0) motor.mover(+b.dataset.d); });
      $('#voltar').onclick = () => ir('fases', j);
      $('#som').onclick = (e) => { e.currentTarget.innerHTML = Arte.i(Som.alternar() ? 'som' : 'mudo'); };

      const dica = n === 1 ? 'Deslize o dedo no labirinto, toque nas setas ou use o teclado. O Wichtel (duende de Natal, em alemão) anda até encontrar uma parede.'
        : n === 4 ? 'Cuidado: o Pelznickel (o ajudante bravo do São Nicolau, em alemão) apareceu! Se ele encostar em você, é susto e volta para o começo.'
        : n === 7 ? 'Fase de noite: só dá para ver perto do Wichtel. A janelinha acesa mostra onde fica a casa.'
        : cfg.escuro ? 'Outra fase de noite. Siga a janelinha acesa!' : 'Pegue os 3 corações e chegue à casa.';
      modal(`<div><p class="sub">${esc(j.nome)}</p><h2>Fase ${n}</h2></div><p>${dica}</p>
        <p class="nota"><b>O que fazer:</b> chegue à casa para passar de fase e pegue os corações no caminho. Para andar, deslize o dedo ou toque nas setas.</p>
        <div class="modal-acoes"><button class="btn" id="valendo" data-foco>Jogar!</button></div>`,
      (f) => { $('#valendo', f).onclick = () => { fecharModal(); Som.toque(); motor.comecar(); }; }, { fechavel: false });
    },
  };

  telas.jogadores();
}
