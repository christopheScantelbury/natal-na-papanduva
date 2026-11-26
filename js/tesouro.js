'use strict';
/* Caça ao Tesouro (Schatzsuche): a tela mostra a pista (charada, foto ou os dois), as crianças
   acham o bilhete escondido pela casa e digitam a palavra secreta em alemão para seguir adiante.
   Entre uma pista e outra, um desafio relâmpago para o time. */

const PALAVRAS = [
  ['STERN', 'estrela'], ['KERZE', 'vela'], ['ENGEL', 'anjo'], ['BAUM', 'árvore'], ['GLOCKE', 'sino'], ['HERZ', 'coração'],
  ['SCHNEE', 'neve'], ['APFEL', 'maçã'], ['NUSS', 'noz'], ['KUCHEN', 'bolo'], ['LICHT', 'luz'], ['FREUDE', 'alegria'],
];
const SUGESTOES = [
  ['Geladeira', 'Sou fria por dentro e guardo o que é gostoso. Abra a minha porta com jeito cuidadoso!', 'Fica na cozinha.'],
  ['Árvore de Natal', 'Tenho luzes, enfeites e uma estrela na ponta. Procure aos meus pés: a pista te encontra!', 'É onde ficam os presentes.'],
  ['Almofada do sofá', 'Aqui a família senta para conversar. Debaixo da almofada, pode procurar!', 'Fica na sala.'],
  ['Travesseiro', 'É onde a cabeça deita para sonhar. Levante com cuidado e vá espiar!', 'Fica em cima da cama.'],
  ['Embaixo da mesa', 'Em volta de mim a ceia acontece. Olhe por baixo: a pista aparece!', 'Tem cadeiras em volta.'],
  ['Estante de livros', 'Somos cheios de histórias, lado a lado na estante. A pista está entre nós, logo adiante!', 'Procure onde há páginas para ler.'],
  ['Vaso de planta', 'Tenho folhas e raiz e moro num vaso. Procure ao meu redor, não é por acaso!', 'Precisa de água e de sol.'],
  ['Tapete da porta', 'Por mim todo mundo sai e entra. Levante o tapete e a pista encontra!', 'Fica na entrada da casa.'],
];
/* Desafios próprios da caça: rápidos, em time, sem precisar de nada */
const DESAFIOS_CACA = [
  'Todos juntos: 5 pulos de sapo antes de sair correndo!',
  'Andem até o próximo esconderijo na ponta dos pés, como um Wichtel (duende de Natal, em alemão).',
  'Gritem “Schatz!” (tesouro, em alemão) três vezes, bem alto!',
  'Deem as mãos e girem uma volta inteira.',
  'Façam a dança da vitória por 5 segundos.',
  'Contem até três em alemão: eins, zwei, drei!',
  'Batam 10 palmas no mesmo ritmo.',
  'Um imita um bicho e o outro adivinha qual é.',
  'Fiquem parados como estátuas enquanto um adulto conta até 5.',
];
const MIN_ETAPAS = 2, MAX_ETAPAS = 8;
const semAcento = (t) => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
const novoId = () => Math.random().toString(36).slice(2, 9);

function enviarLink(titulo, texto, url) {
  const abrirModal = () => modal(`<h2>${esc(titulo)}</h2>
    <div class="modal-acoes">
      <a class="btn pinho" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent(texto + '\n' + url)}">Enviar pelo WhatsApp</a>
      <button class="btn" id="copiar">Copiar link</button>
      <button class="btn sec" data-fechar>Fechar</button>
    </div>`, (f) => { $('#copiar', f).onclick = () => copiar(url); });
  if (!navigator.share) return abrirModal();
  navigator.share({ title: titulo, text: texto, url }).catch((erro) => { if (!erro || erro.name !== 'AbortError') abrirModal(); });
}

/* Reduz a foto no próprio aparelho (nada é enviado para a internet) */
function reduzirFoto(arquivo, lado = 800) {
  return new Promise((ok, falha) => {
    const img = new Image();
    const url = URL.createObjectURL(arquivo);
    img.onload = () => {
      const escala = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
      const tela = document.createElement('canvas');
      tela.width = Math.max(1, Math.round(img.naturalWidth * escala));
      tela.height = Math.max(1, Math.round(img.naturalHeight * escala));
      tela.getContext('2d').drawImage(img, 0, 0, tela.width, tela.height);
      URL.revokeObjectURL(url);
      ok(tela.toDataURL('image/jpeg', 0.72));
    };
    img.onerror = () => { URL.revokeObjectURL(url); falha(new Error('imagem inválida')); };
    img.src = url;
  });
}
const Fotos = {
  ler: (id) => Store.get('foto.' + id, null),
  gravar(id, dados) { Store.set('foto.' + id, dados); return Store.get('foto.' + id, null) === dados; },
  apagar: (id) => Store.del('foto.' + id),
};

function lerTesouro() {
  const t = Store.get('tesouro', null) || { etapas: [] };
  if (t.desafios === undefined) t.desafios = true;
  t.etapas.forEach((e) => { if (!e.id) e.id = novoId(); if (e.dica === undefined) e.dica = ''; });
  return t;
}

/* ================= Preparar a caça (adulto) ================= */
function telaTesouro() {
  const t = lerTesouro();
  const guardar = () => Store.set('tesouro', t);
  const novaPalavra = () => {
    const usadas = t.etapas.map((e) => e.palavra);
    const livres = PALAVRAS.filter((p) => !usadas.includes(p[0]));
    return escolher(livres.length ? livres : PALAVRAS);
  };
  const nova = (local = '', pista = '', dica = '') => { const [palavra, sentido] = novaPalavra(); return { id: novoId(), local, pista, dica, palavra, sentido }; };
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);

  raiz.innerHTML = `<section class="tela">
    <header class="topo"><a class="icone-btn" href="#/" aria-label="Voltar">${Arte.i('voltar')}</a><div style="flex:1;min-width:0"><div class="sub">${de('Schatzsuche')}</div><h1>Caça ao Tesouro</h1></div></header>
    <div class="cartao claro" style="flex-direction:row;align-items:center;gap:14px">
      ${Arte.bau(70)}
      <p class="nota"><b>Quem prepara é um adulto.</b> As crianças seguem as pistas pela casa, de bilhete em bilhete, até achar o tesouro.</p>
    </div>
    <ol class="como-jogar">
      <li>Para cada esconderijo, escreva uma <b>charada</b> ou tire uma <b>foto-pista</b> do lugar.</li>
      <li>Toque em <b>Imprimir bilhetes</b>. Cada bilhete tem uma palavra secreta em alemão, com a tradução.</li>
      <li>Esconda o bilhete 1 no lugar da pista 1, o bilhete 2 no lugar da pista 2, e assim por diante. O último fica junto com o tesouro.</li>
      <li>Toque em <b>Começar a caça</b> e entregue o celular para as crianças.</li>
    </ol>
    <ol class="etapas-lista" id="etapas"></ol>
    <div class="rodape-acoes">
      <button class="btn sec peq" id="add">+ Esconderijo</button>
      <button class="btn sec peq" id="sugerir">Sugerir charadas</button>
    </div>
    <label class="cartao opcao-linha"><input type="checkbox" id="desafios" ${t.desafios ? 'checked' : ''}>
      <span><b>Desafios relâmpago</b><br><span class="nota">Entre uma pista e outra, um desafio rápido para o time (pulos, palavras em alemão, dança da vitória…).</span></span></label>
    <div class="espaco"></div>
    <button class="btn sec" id="imprimir">Imprimir bilhetes</button>
    <button class="btn" id="jogar">Começar a caça</button>
    <button class="link-btn" id="enviar" style="align-self:center">Enviar a caça para outro aparelho</button>
  </section>`;

  const lista = $('#etapas');
  function desenhar() {
    const n = t.etapas.length;
    lista.innerHTML = n ? t.etapas.map((e, i) => {
      const foto = Fotos.ler(e.id);
      const ultimo = i === n - 1 && n > 1;
      return `<li class="cartao etapa" data-i="${i}">
        <div class="etapa-topo"><span class="num">${i + 1}</span><strong>${ultimo ? 'Esconderijo do tesouro' : 'Esconderijo ' + (i + 1)}</strong>
          <button class="icone-btn" data-acao="remover" aria-label="Remover esconderijo ${i + 1}">${Arte.i('fechar', 20)}</button></div>
        <div><label class="rotulo" for="loc-${i}">Onde esconder o bilhete${ultimo ? ' e o tesouro' : ''}</label>
          <input class="campo" id="loc-${i}" data-campo="local" maxlength="40" placeholder="Ex.: geladeira" value="${esc(e.local)}"></div>
        <div><label class="rotulo" for="pis-${i}">Charada que aparece na tela</label>
          <textarea class="campo" id="pis-${i}" data-campo="pista" rows="2" maxlength="180" placeholder="Ex.: Sou fria por dentro e guardo o que é gostoso…">${esc(e.pista)}</textarea></div>
        <div class="foto-campo">
          <span class="rotulo">Foto-pista (opcional)</span>
          ${foto ? `<img class="foto-mini" src="${foto}" alt="Foto-pista do esconderijo ${i + 1}">` : '<p class="nota">Fotografe um pedacinho do lugar: as crianças olham a foto e descobrem onde é.</p>'}
          <div class="foto-acoes">
            <label class="btn sec peq foto-btn">${foto ? 'Trocar foto' : 'Tirar ou escolher foto'}<input class="so-leitor" type="file" accept="image/*" data-foto></label>
            ${foto ? '<button class="link-btn" data-acao="sem-foto">Remover foto</button>' : ''}
          </div>
        </div>
        <div><label class="rotulo" for="dic-${i}">Dica extra, se pedirem ajuda (opcional)</label>
          <input class="campo" id="dic-${i}" data-campo="dica" maxlength="90" placeholder="Ex.: fica na cozinha" value="${esc(e.dica)}"></div>
        <div class="etapa-palavra"><span>Palavra secreta: <b>${esc(e.palavra)}</b> (${esc(e.sentido)})</span><button class="link-btn" data-acao="trocar">Trocar</button></div>
      </li>`;
    }).join('') : '<li class="vazio">Nenhum esconderijo ainda. Toque em “Sugerir charadas” para começar rápido!</li>';
    $('#add').disabled = n >= MAX_ETAPAS;
  }
  desenhar();

  lista.addEventListener('input', (ev) => {
    const campo = ev.target.dataset.campo;
    if (!campo) return;
    t.etapas[+ev.target.closest('.etapa').dataset.i][campo] = ev.target.value;
    guardar();
  });
  lista.addEventListener('change', async (ev) => {
    if (!('foto' in ev.target.dataset)) return;
    const arquivo = ev.target.files && ev.target.files[0];
    if (!arquivo) return;
    const e = t.etapas[+ev.target.closest('.etapa').dataset.i];
    try {
      let dados = await reduzirFoto(arquivo, 800);
      if (!Fotos.gravar(e.id, dados)) {           // sem espaço: tenta uma versão menor
        dados = await reduzirFoto(arquivo, 480);
        if (!Fotos.gravar(e.id, dados)) { Fotos.apagar(e.id); return avisar('Sem espaço para mais fotos neste aparelho.'); }
      }
      avisar('Foto-pista guardada!');
      desenhar();
    } catch (erro) { avisar('Não consegui abrir essa foto. Tente outra.'); }
  });
  lista.addEventListener('click', (ev) => {
    const botao = ev.target.closest('[data-acao]');
    if (!botao) return;
    const i = +botao.closest('.etapa').dataset.i;
    const acao = botao.dataset.acao;
    if (acao === 'remover') { Fotos.apagar(t.etapas[i].id); t.etapas.splice(i, 1); }
    if (acao === 'sem-foto') Fotos.apagar(t.etapas[i].id);
    if (acao === 'trocar') { const [palavra, sentido] = novaPalavra(); Object.assign(t.etapas[i], { palavra, sentido }); }
    Som.toque();
    guardar();
    desenhar();
  });
  $('#desafios').onchange = (ev) => { t.desafios = ev.target.checked; guardar(); };
  $('#add').onclick = () => { if (t.etapas.length >= MAX_ETAPAS) return; t.etapas.push(nova()); guardar(); desenhar(); $(`#loc-${t.etapas.length - 1}`).focus(); };
  $('#sugerir').onclick = () => {
    const usados = t.etapas.map((e) => e.local);
    const ideias = embaralhar(SUGESTOES.filter((s) => !usados.includes(s[0])));
    t.etapas.forEach((e) => {
      if (e.pista.trim() || Fotos.ler(e.id) || !ideias.length) return;
      const [l, p, d] = ideias.pop();
      e.local = e.local.trim() || l; e.pista = p; e.dica = e.dica.trim() || d;
    });
    while (t.etapas.length < 5 && ideias.length) t.etapas.push(nova(...ideias.pop()));
    guardar();
    desenhar();
    avisar('Charadas sugeridas. Pode editar à vontade!');
  };

  const pronto = () => {
    if (t.etapas.length < MIN_ETAPAS) { avisar(`Crie pelo menos ${MIN_ETAPAS} esconderijos.`); return false; }
    const vazia = t.etapas.findIndex((e) => !e.pista.trim() && !Fotos.ler(e.id));
    if (vazia !== -1) { avisar(`O esconderijo ${vazia + 1} precisa de uma charada ou de uma foto.`); $(`#pis-${vazia}`).focus(); return false; }
    return true;
  };

  $('#imprimir').onclick = () => {
    if (!pronto()) return;
    let folha = $('#impressao');
    if (!folha) { folha = document.createElement('div'); folha.id = 'impressao'; document.body.appendChild(folha); }
    const n = t.etapas.length;
    folha.innerHTML = `<h1>Caça ao Tesouro · bilhetes para esconder</h1>
      <p>Recorte cada bilhete na linha tracejada, jogue fora o canhoto de cima e esconda o bilhete no lugar indicado. Depois abra o app e toque em “Começar a caça”.</p>
      ${t.etapas.map((e, i) => `<div class="bilhete">
        <div class="bilhete-canhoto">Bilhete ${i + 1} · esconda em: <b>${esc(e.local.trim() || 'lugar da pista ' + (i + 1))}</b>${i === n - 1 ? ' · junto com o tesouro' : ''}</div>
        <div class="bilhete-corpo"><small>Caça ao Tesouro · palavra secreta ${i + 1}</small><strong>${esc(e.palavra)}</strong><span>quer dizer “${esc(e.sentido)}” em alemão</span></div>
      </div>`).join('')}`;
    window.print();
  };
  $('#jogar').onclick = () => {
    if (!pronto()) return;
    Store.del('caca.local');
    location.hash = '#/caca';
  };
  $('#enviar').onclick = () => {
    if (!pronto()) return;
    const semTexto = t.etapas.findIndex((e) => !e.pista.trim());
    if (semTexto !== -1) return avisar(`As fotos não cabem no link: escreva também uma charada no esconderijo ${semTexto + 1}.`);
    const mandar = () => {
      const token = Convite.codificar({ v: 2, t: 'caca', d: t.desafios ? 1 : 0, e: t.etapas.map((e) => [e.pista.trim(), e.palavra, e.sentido, (e.dica || '').trim()]) });
      if (local) avisar('Em modo de teste o link só abre neste computador.');
      enviarLink('Caça ao Tesouro', 'A Caça ao Tesouro do Natal na Papanduva está pronta! Abra o link para começar:', location.origin + location.pathname + '#/t/' + token);
    };
    if (t.etapas.some((e) => Fotos.ler(e.id))) confirmar('Enviar sem as fotos?', 'As fotos-pista ficam guardadas só neste aparelho e não cabem no link. No outro aparelho aparecem as charadas e as dicas.', 'Enviar assim mesmo', mandar);
    else mandar();
  };
}

/* ================= Jogar a caça ================= */
function telaCacaLocal() {
  const t = lerTesouro();
  if (t.etapas.length < MIN_ETAPAS) { location.hash = '#/tesouro'; return; }
  jogarCaca({
    etapas: t.etapas.map((e) => ({ pista: e.pista.trim(), palavra: e.palavra, sentido: e.sentido, dica: (e.dica || '').trim(), foto: Fotos.ler(e.id) })),
    desafios: t.desafios, chave: 'caca.local', sair: '#/tesouro',
  });
}
function telaCaca(token) {
  const d = Convite.ler(token);
  if (!d || d.t !== 'caca' || !Array.isArray(d.e) || !d.e.length) {
    raiz.innerHTML = `<section class="tela centro">${Arte.faixa}<div class="espaco"></div>${Arte.bau(120)}
      <h1 class="grande">Link incompleto</h1>
      <p class="chamada">Este link da Caça ao Tesouro não está inteiro. Peça para quem preparou enviar de novo.</p>
      <div class="espaco"></div><a class="btn sec" href="#/">Ir para o início</a>${creditos()}</section>`;
    return;
  }
  jogarCaca({
    etapas: d.e.map(([pista, palavra, sentido, dica]) => ({ pista, palavra, sentido, dica: dica || '', foto: null })),
    desafios: d.d !== 0, chave: 'caca.' + resumo(token), sair: '#/',
  });
}

function jogarCaca({ etapas, desafios, chave, sair }) {
  const n = etapas.length;
  const zerado = { i: 0, inicio: 0, fim: 0, falhas: 0, dicas: 0 };
  const st = Object.assign({}, zerado, Store.get(chave, {}));
  const guardar = () => Store.set(chave, st);
  const ir = (tela) => transicao(() => { limparTela(); window.scrollTo(0, 0); telas[tela](); });
  const baralho = embaralhar(DESAFIOS_CACA);

  const telas = {
    intro() {
      raiz.innerHTML = `<section class="tela centro">
        ${Arte.faixa}
        <div class="espaco"></div>
        ${Arte.bau(150)}
        <div><p class="frohe">Schatzsuche!</p><p class="sub">é “caça ao tesouro” em alemão</p></div>
        <p class="chamada">Um <b>Wichtel</b> <span class="trad">(duende de Natal)</span> escondeu um tesouro pela casa! São <b>${n} pistas</b> até o tesouro.</p>
        <ol class="como-jogar">
          <li>Leiam a pista na tela: é uma charada ou a foto de um lugar da casa.</li>
          <li>Corram até esse lugar e procurem o <b>bilhete escondido</b>.</li>
          <li>Digitem aqui a <b>palavra secreta</b> que está no bilhete e toquem em Conferir.</li>
          <li>Acertaram? Aparece a próxima pista${desafios ? ', depois de um desafio relâmpago para o time' : ''}. A última leva ao tesouro!</li>
        </ol>
        <div class="espaco"></div>
        <div class="acoes"><button class="btn" id="comecar">Começar a caça</button></div>
      </section>`;
      $('#comecar').onclick = () => { st.inicio = Date.now(); guardar(); Som.ok(); ir('etapa'); };
    },

    etapa() {
      const e = etapas[st.i];
      let erros = 0;
      const ajudas = [...(e.dica ? [e.dica] : []), `A palavra tem ${e.palavra.length} letras e começa com ${e.palavra[0]}.`];
      let ajudaVista = 0;
      raiz.innerHTML = `<section class="tela">
        <header class="detetive">
          ${Arte.wichtel(54)}
          <div style="flex:1;min-width:0"><div class="sub">${de('Schatzsuche')}</div><h1>Pista ${st.i + 1} de ${n}</h1></div>
        </header>
        <div class="rastro" role="img" aria-label="Pista ${st.i + 1} de ${n}">
          ${etapas.map((_, i) => `<i class="${i < st.i ? 'on' : i === st.i ? 'agora' : ''}"></i>`).join('')}${Arte.bau(40)}
        </div>
        <div class="cartao claro charada">
          <span class="etiqueta kid">${e.foto && !e.pista ? 'Foto-pista' : 'Charada'}</span>
          ${e.foto ? '<img class="foto-pista" id="foto-pista" alt="Foto-pista: descubram onde fica este lugar">' : ''}
          <p class="texto">${e.pista ? esc(e.pista) : 'Onde fica este lugar? O bilhete está escondido ali!'}</p>
          <div class="ajudas" id="ajudas" aria-live="polite"></div>
          <button class="btn sec peq" id="pedir-dica">Pedir uma dica</button>
        </div>
        <form class="cartao" id="form-palavra">
          <label class="rotulo" for="palavra">Palavra secreta do bilhete</label>
          <p class="nota">Achem o bilhete escondido no lugar da pista e digitem a palavra que está escrita nele.</p>
          <input class="campo palavra" id="palavra" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="14" placeholder="${'_ '.repeat(e.palavra.length).trim()}">
          <p class="jogo-dica" id="msg" aria-live="polite"></p>
          <button class="btn" type="submit">Conferir</button>
        </form>
        <div class="espaco"></div>
        <div class="rodape-acoes">
          <button class="link-btn" id="recomecar">Recomeçar a caça</button>
          <a class="link-btn" href="${sair}">Sair</a>
        </div>
      </section>`;
      if (e.foto) $('#foto-pista').src = e.foto;

      $('#pedir-dica').onclick = (ev) => {
        if (ajudaVista >= ajudas.length) return;
        if (ajudaVista === 0) { st.dicas++; guardar(); }
        const p = document.createElement('p');
        p.className = 'pista';
        p.innerHTML = `<b>Dica:</b> ${esc(ajudas[ajudaVista])}`;
        $('#ajudas').appendChild(p);
        ajudaVista++;
        Som.toque();
        if (ajudaVista >= ajudas.length) ev.currentTarget.hidden = true;
        else ev.currentTarget.textContent = 'Outra dica';
      };
      $('#form-palavra').addEventListener('submit', (ev) => {
        ev.preventDefault();
        const campo = $('#palavra');
        if (!semAcento(campo.value)) { campo.focus(); return; }
        if (semAcento(campo.value) !== semAcento(e.palavra)) {
          erros++; st.falhas++; guardar();
          Som.erro();
          campo.classList.remove('treme'); void campo.offsetWidth; campo.classList.add('treme');
          $('#msg').textContent = erros >= 2 ? 'Ainda não. Que tal pedir uma dica?' : 'Não é essa. Procurem o bilhete com calma!';
          campo.select();
          return;
        }
        st.i++;
        if (st.i >= n) { st.fim = Date.now(); guardar(); return ir('final'); }
        guardar();
        Som.vitoria();
        Confete.estourar(70);
        const desafio = desafios ? baralho[(st.i - 1) % baralho.length] : '';
        modal(`<div><h2 class="destaque">Richtig!</h2><p class="sub">é “certo!” em alemão</p></div>
          <p><b>${esc(e.palavra)}</b> quer dizer “${esc(e.sentido)}”.</p>
          ${desafio ? `<div class="pista"><b>Desafio relâmpago:</b> ${esc(desafio)}</div>` : ''}
          <div class="modal-acoes"><button class="btn" id="proxima" data-foco>${desafio ? 'Feito! Próxima pista' : 'Próxima pista'}</button></div>`,
        (f) => { $('#proxima', f).onclick = () => ir('etapa'); }, { fechavel: false });
      });
      $('#recomecar').onclick = () => confirmar('Recomeçar a caça?', 'Vocês voltam para a primeira pista.', 'Recomeçar', () => {
        Object.assign(st, zerado); guardar(); ir('intro');
      });
    },

    final() {
      Som.vitoria();
      Confete.estourar(180);
      const minutos = st.inicio && st.fim ? Math.max(1, Math.round((st.fim - st.inicio) / 60000)) : 0;
      const coracoes = st.dicas === 0 && st.falhas <= 2 ? 3 : st.dicas <= 2 && st.falhas <= 5 ? 2 : 1;
      raiz.innerHTML = `<section class="tela centro">
        ${Arte.faixa}
        <div><p class="frohe">Schatz gefunden!</p><p class="sub">é “tesouro encontrado” em alemão</p></div>
        ${Arte.bau(160)}
        <h1 class="grande">Vocês acharam o tesouro!</h1>
        <div>${Arte.coracoes(coracoes, 3, 44)}</div>
        <p class="chamada">${minutos ? `A caça durou <b>${minutos} ${minutos === 1 ? 'minuto' : 'minutos'}</b>, com ` : 'Com '}<b>${st.dicas} ${st.dicas === 1 ? 'dica pedida' : 'dicas pedidas'}</b>.</p>
        <div class="cartao" style="width:100%;text-align:left">
          <h2>Palavras que vocês aprenderam</h2>
          <ul class="palavras">${etapas.map((e) => `<li><b>${esc(e.palavra)}</b> ${esc(e.sentido)}</li>`).join('')}</ul>
        </div>
        <div class="espaco"></div>
        <div class="acoes">
          <button class="btn" id="denovo">Jogar de novo</button>
          <a class="btn sec" href="${sair}">Sair</a>
        </div>
        ${creditos()}
      </section>`;
      $('#denovo').onclick = () => { Object.assign(st, zerado); guardar(); ir('intro'); };
    },
  };

  telas[st.i >= n ? 'final' : st.inicio ? 'etapa' : 'intro']();
}
