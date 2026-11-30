'use strict';
/* Natal na Papanduva — Jogo da Velha: coração de pão de mel contra estrela, na janela da casa enxaimel.
   Contra o duende (o celular joga) ou em dupla no mesmo celular. */

const VELHA_FILAS = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
const VELHA_NIVEIS = [
  { id: 'facil', nome: 'Fácil', nota: 'Duende distraído' },
  { id: 'medio', nome: 'Médio', nota: 'Duende atento' },
  { id: 'dificil', nome: 'Difícil', nota: 'Duende não erra' },
];
/* Casas: null (vazia), 'c' (coração) ou 'e' (estrela) */
const velhaFila = (c) => VELHA_FILAS.find(([a, b, d]) => c[a] && c[a] === c[b] && c[a] === c[d]) || null;
const velhaLivres = (c) => c.reduce((l, v, i) => (v ? l : [...l, i]), []);

/* As melhores casas para quem joga agora: nota 1 vence, 0 empata, -1 perde */
function velhaMelhores(c, quem) {
  const outro = quem === 'e' ? 'c' : 'e';
  let melhor = -2, casas = [];
  for (const i of velhaLivres(c)) {
    c[i] = quem;
    const nota = velhaFila(c) ? 1 : velhaLivres(c).length ? -velhaMelhores(c, outro).nota : 0;
    c[i] = null;
    if (nota > melhor) { melhor = nota; casas = [i]; } else if (nota === melhor) casas.push(i);
  }
  return { nota: melhor, casas };
}

/* A jogada do duende, que é sempre a estrela */
function velhaJogada(c, nivel) {
  const livres = velhaLivres(c);
  const fecha = (quem) => livres.find((i) => { c[i] = quem; const f = velhaFila(c); c[i] = null; return f; });
  if (nivel === 'dificil') return livres.length === 9 ? escolher([0, 2, 4, 6, 8]) : escolher(velhaMelhores(c, 'e').casas);
  const ganhar = fecha('e'), barrar = fecha('c');
  if (nivel === 'medio') {
    if (ganhar !== undefined) return ganhar;
    if (barrar !== undefined) return barrar;
    if (c[4] === null && Math.random() < 0.6) return 4;
    return escolher(livres);
  }
  // Fácil: o duende distraído quase nunca percebe a fila, nem a dele nem a do adversário
  if (ganhar !== undefined && Math.random() < 0.2) return ganhar;
  if (barrar !== undefined && Math.random() < 0.1) return barrar;
  const sobra = livres.filter((i) => i !== ganhar);
  return escolher(sobra.length ? sobra : livres);
}

/* ================= Telas do Jogo da Velha ================= */
function telaVelha() {
  const lido = Store.get('velha', null) || {};
  const dados = {
    nivel: VELHA_NIVEIS.some((n) => n.id === lido.nivel) ? lido.nivel : 'facil',
    duende: Object.assign({ c: 0, e: 0, v: 0 }, lido.duende),
    dupla: Object.assign({ c: 0, e: 0, v: 0 }, lido.dupla),
  };
  const guardar = () => Store.set('velha', dados);
  const ir = (tela, a) => transicao(() => { limparTela(); window.scrollTo(0, 0); telas[tela](a); });
  const peca = (q, t) => (q === 'c' ? Arte.coracao(t) : Arte.estrela(t));
  const vezes = (n, um, muitos) => `${n} ${n === 1 ? um : muitos}`;

  const telas = {
    menu() {
      const d = dados.duende, p = dados.dupla;
      raiz.innerHTML = `<section class="tela">
        <header class="topo">
          <a class="icone-btn" href="#/" aria-label="Voltar">${Arte.i('voltar')}</a>
          <div style="flex:1;min-width:0"><h1>Jogo da Velha</h1></div>
        </header>
        <div class="cartao claro" style="flex-direction:row;align-items:center;gap:14px">
          ${Arte.velha(60)}
          <p class="nota"><b>O que fazer:</b> colocar <b>3 figuras iguais em fila</b> antes do adversário. A fila vale deitada, em pé ou na diagonal.</p>
        </div>
        <div class="cartao velha-escolha">
          <p class="nota" id="r-nivel"><b>Contra o duende</b> (o celular joga). Escolha a dificuldade:</p>
          <div class="niveis" role="radiogroup" aria-labelledby="r-nivel">
            ${VELHA_NIVEIS.map((n) => `<button type="button" class="nivel-op" role="radio" aria-checked="${n.id === dados.nivel}" data-nivel="${n.id}"><b>${n.nome}</b><span class="nota">${n.nota}</span></button>`).join('')}
          </div>
          <button class="btn" id="contra-duende">Jogar contra o duende</button>
          ${d.c + d.e + d.v ? `<p class="nota" style="text-align:center">Placar: você ${d.c} · duende ${d.e} · velha ${d.v}</p>` : ''}
        </div>
        <div class="cartao velha-escolha">
          <p class="nota"><b>Em dupla</b>, no mesmo celular: uma pessoa é o coração, a outra é a estrela.</p>
          <button class="btn pinho" id="em-dupla">Jogar em dupla</button>
          ${p.c + p.e + p.v ? `<p class="nota" style="text-align:center">Placar: coração ${p.c} · estrela ${p.e} · velha ${p.v}</p>` : ''}
        </div>
        <h2 class="secao">Como jogar</h2>
        <ol class="como-jogar">
          <li>Escolha lá em cima contra quem jogar: o <b>duende</b> (o celular joga sozinho) ou <b>outra pessoa</b>, no mesmo celular.</li>
          <li>Você é o <b>coração</b>; o adversário é a <b>estrela</b>. Na sua vez, toque em uma casa vazia para colocar a sua figura.</li>
          <li>Ganha quem fizer primeiro uma <b>fila de 3</b>. Fique de olho: se o adversário já tem 2 em fila, jogue na casa que falta para atrapalhar.</li>
          <li>Encheram as 9 casas e ninguém fez a fila? <b>Deu velha</b>: ninguém ganha. Toque em <b>Jogar outra rodada</b> e quem começou passa a vez.</li>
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
      $('#contra-duende').onclick = () => ir('jogo', 'duende');
      $('#em-dupla').onclick = () => ir('jogo', 'dupla');
    },

    jogo(modo) {
      const duende = modo === 'duende';
      const nivel = VELHA_NIVEIS.find((n) => n.id === dados.nivel);
      const placar = dados[modo];
      const nomes = duende ? { c: 'Você', e: 'Duende' } : { c: 'Coração', e: 'Estrela' };
      const esperas = [];
      const depois = (f, ms) => esperas.push(setTimeout(f, ms));
      let casas = Array(9).fill(null), vez = 'c', comeca = 'e', acabou = true, rodada = 0;

      raiz.innerHTML = `<section class="tela velha-tela">
        <header class="topo">
          <button class="icone-btn" id="voltar" aria-label="Voltar para as instruções">${Arte.i('voltar')}</button>
          <div style="flex:1;min-width:0"><div class="sub">${duende ? `Contra o duende · ${nivel.nome}` : 'Em dupla'}</div><h1>Jogo da Velha</h1></div>
          <button class="icone-btn" id="som" aria-label="Ligar ou desligar o som">${Arte.i(Som.ligado ? 'som' : 'mudo')}</button>
        </header>
        <div class="velha-placar">
          <div class="velha-lado" data-lado="c"><span class="velha-pontos">${peca('c', 30)}<b id="pl-c">0</b></span><span class="nota">${nomes.c}</span></div>
          <div class="velha-lado meio"><span class="velha-pontos"><b id="pl-v">0</b></span><span class="nota">Velha</span></div>
          <div class="velha-lado" data-lado="e"><span class="velha-pontos">${peca('e', 30)}<b id="pl-e">0</b></span><span class="nota">${nomes.e}</span></div>
        </div>
        <p class="o-que-fazer velha-msg" id="velha-msg" aria-live="polite"></p>
        <div class="velha-tabuleiro" role="group" aria-label="Tabuleiro de 3 por 3 casas">
          ${casas.map((_, i) => `<button type="button" class="velha-casa" data-i="${i}"></button>`).join('')}
        </div>
        <div class="velha-acoes">
          <button class="btn" id="outra" hidden>Jogar outra rodada</button>
          <button class="link-btn" id="zerar">Zerar o placar</button>
        </div>
      </section>`;

      const botoes = $$('.velha-casa');
      const dizer = (txt) => { $('#velha-msg').textContent = txt; };
      const pintar = () => {
        botoes.forEach((b, i) => {
          const q = casas[i] || '';
          if (b.dataset.q !== q) { b.dataset.q = q; b.innerHTML = q ? peca(q, 48) : ''; }
          b.setAttribute('aria-label', `Linha ${Math.floor(i / 3) + 1}, coluna ${i % 3 + 1}: ${q ? (q === 'c' ? 'coração' : 'estrela') : 'vazia'}`);
        });
        ['c', 'e'].forEach((q) => $(`[data-lado="${q}"]`).classList.toggle('vez', !acabou && vez === q));
        $('#pl-c').textContent = placar.c;
        $('#pl-e').textContent = placar.e;
        $('#pl-v').textContent = placar.v;
      };
      const chamar = (inicio) => {
        const agora = inicio && rodada > 1;
        if (duende && vez === 'e') return dizer(inicio ? 'Agora o duende começa. Ele está pensando…' : 'O duende está pensando…');
        if (duende) return dizer(inicio ? `${agora ? 'Agora você' : 'Você'} começa: toque em uma casa vazia.` : 'Sua vez: toque em uma casa vazia.');
        const quem = vez === 'c' ? 'o coração' : 'a estrela';
        dizer(inicio ? `${agora ? 'Agora ' + quem : quem[0].toUpperCase() + quem.slice(1)} começa: toque em uma casa vazia.` : `Vez d${quem}: toque em uma casa vazia.`);
      };
      const vezDoDuende = () => depois(() => { Som.nota(392, 0.08, 'triangle', 0.1); jogar(velhaJogada(casas, dados.nivel), 'e'); }, 650 + Math.random() * 450);

      function terminar(fila) {
        acabou = true;
        const quem = fila ? casas[fila[0]] : null;
        placar[quem || 'v']++;
        guardar();
        botoes.forEach((b, i) => {
          b.classList.toggle('fila', !!fila && fila.includes(i));
          b.classList.toggle('apagada', !!fila && !fila.includes(i));
        });
        pintar();
        if (!quem) { Som.nota(330, 0.25, 'triangle', 0.12); dizer('Deu velha! Ninguém fez a fila de 3.'); }
        else if (duende && quem === 'e') { Som.erro(); dizer('O duende fez a fila de 3 e ganhou esta rodada.'); }
        else {
          Som.vitoria();
          Confete.estourar(90);
          dizer(duende ? 'Você fez a fila de 3 e ganhou!' : `${quem === 'c' ? 'O coração' : 'A estrela'} fez a fila de 3 e ganhou!`);
        }
        $('#outra').hidden = false;
        $('#outra').focus({ preventScroll: true });
      }
      function jogar(i, quem) {
        casas[i] = quem;
        const fila = velhaFila(casas);
        if (fila || !velhaLivres(casas).length) return terminar(fila);
        vez = quem === 'c' ? 'e' : 'c';
        pintar();
        chamar(false);
        if (duende && vez === 'e') vezDoDuende();
      }
      function novaRodada() {
        rodada++;
        comeca = comeca === 'c' ? 'e' : 'c';   // quem começou passa a vez na rodada seguinte
        casas = Array(9).fill(null);
        vez = comeca;
        acabou = false;
        botoes.forEach((b) => b.classList.remove('fila', 'apagada'));
        $('#outra').hidden = true;
        pintar();
        chamar(true);
        if (duende && vez === 'e') vezDoDuende();
      }

      $('.velha-tabuleiro').addEventListener('click', (ev) => {
        const b = ev.target.closest('.velha-casa');
        if (!b) return;
        if (acabou) return dizer('A rodada acabou. Toque em "Jogar outra rodada".');
        if (duende && vez === 'e') return dizer('Espere um pouco: o duende está pensando…');
        const i = +b.dataset.i;
        if (casas[i]) return dizer('Essa casa já está ocupada. Toque em uma casa vazia.');
        Som.nota(vez === 'c' ? 587 : 494, 0.08, 'triangle', 0.1);
        jogar(i, vez);
      });
      $('#outra').onclick = () => { Som.toque(); novaRodada(); };
      $('#zerar').onclick = () => confirmar('Zerar o placar?', 'As vitórias e as velhas deste modo voltam para zero.', 'Zerar', () => {
        placar.c = placar.e = placar.v = 0;
        guardar();
        pintar();
      });
      $('#voltar').onclick = () => ir('menu');
      $('#som').onclick = (ev) => { ev.currentTarget.innerHTML = Arte.i(Som.alternar() ? 'som' : 'mudo'); };

      App.partida = { casas: () => [...casas], vez: () => vez, acabou: () => acabou };
      App.limpar = () => { esperas.forEach(clearTimeout); App.partida = null; };
      novaRodada();
    },
  };

  telas.menu();
}
