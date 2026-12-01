'use strict';
/* Amigo Secreto online.
   O admin cria o grupo, cadastra cada pessoa e envia um link pessoal para cada uma. Só o admin vê
   a lista de nomes: pelo link pessoal a pessoa encontra apenas o próprio cadastro e escreve as
   sugestões de presente. Quando o admin liga o sorteio, o servidor sorteia e cada um vê só o
   próprio amigo secreto. */

const ERROS = {
  rede: 'Sem conexão. O amigo secreto precisa de internet.',
  'nao-existe': 'Este grupo não existe mais.',
  'sem-permissao': 'Este aparelho não tem permissão para isso.',
  'sem-pessoa': 'Essa pessoa não está mais no grupo.',
  'nome-repetido': 'Já tem alguém com esse nome no grupo. Use um apelido ou o sobrenome.',
  'sem-nome': 'Escreva o nome.',
  fechado: 'O sorteio já foi ligado: a lista está fechada.',
  cheio: 'O grupo chegou ao limite de 40 pessoas.',
  poucos: 'É preciso ter pelo menos 3 pessoas cadastradas.',
  'ja-sorteado': 'O sorteio já foi ligado. Reabra os cadastros para mudar a lista.',
  muitos: 'Muitos grupos criados hoje a partir desta rede. Tente amanhã.',
  'ja-existe': 'O grupo da família já foi criado. Só o admin acessa o painel.',
  servidor: 'O servidor não respondeu direito. Tente de novo em instantes.',
};
const erroTxt = (e) => ERROS[e && e.codigo] || ERROS.servidor;

const Api = {
  async chamar(acao, dados = {}) {
    let res;
    try {
      res = await fetch('/api/grupo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ acao, ...dados }) });
    } catch (e) { throw Object.assign(new Error('rede'), { codigo: 'rede' }); }
    const corpo = await res.json().catch(() => null);
    if (!res.ok || !corpo) throw Object.assign(new Error('api'), { codigo: (corpo && corpo.erro) || 'servidor' });
    return corpo;
  },
};

/* Jogos da tela principal: ficam fechados para a família até o admin liberar no painel.
   O admin enxerga todos sempre, para poder preparar (ex.: os esconderijos da Caça ao Tesouro). */
const JOGOS_EXTRAS = [
  { id: 'tesouro', nome: 'Caça ao Tesouro' },
  { id: 'labirinto', nome: 'Labirinto do Duende' },
  { id: 'erros', nome: 'Jogo dos Erros' },
  { id: 'velha', nome: 'Jogo da Velha' },
  { id: 'forca', nome: 'Jogo da Forca' },
];
const Liberados = {
  // null: este aparelho ainda não conseguiu perguntar ao servidor
  lista() { const l = Store.get('liberados', null); return Array.isArray(l) ? l : null; },
  guardar(l) { if (Array.isArray(l)) Store.set('liberados', JOGOS_EXTRAS.map((j) => j.id).filter((id) => l.includes(id))); },
  souAdmin() { return !!Store.get('admin', null); },
  paraFamilia(id) { return (this.lista() || []).includes(id); },
  tem(id) { return this.souAdmin() || this.paraFamilia(id); },
  async buscar() {
    const adm = Store.get('admin', null);
    const r = await Api.chamar('situacao', adm ? { gid: adm.gid, adm: adm.adm } : {});
    if (adm && r.admin === false) Store.del('admin'); // a chave de admin foi trocada: este aparelho volta a ser de participante
    this.guardar(r.jogos);
    return this.lista();
  },
};
const LINK_JOGOS = { rotulo: 'Jogos da festa', acao: () => { location.hash = '#/'; } };
/* Cartão da área do participante: os jogos que o admin já liberou */
const cartaoJogos = () => {
  const abertos = JOGOS_EXTRAS.filter((j) => Liberados.tem(j.id));
  return `<div class="cartao" id="jogos-festa" data-abertos="${abertos.map((j) => j.id).join(',')}" style="width:100%;text-align:left">
    <h2>Jogos da festa</h2>
    ${abertos.length
      ? `<p class="nota">O admin já liberou. Toque para brincar:</p><div class="jogos-lista">${abertos.map((j) => `<a class="btn peq pinho" href="#/${j.id}">${esc(j.nome)}</a>`).join('')}</div>`
      : `<p class="nota">${Arte.i('cadeado', 15)} Os outros jogos ainda estão fechados. Eles aparecem aqui quando o admin liberar.</p>`}
  </div>`;
};

/* Quem este aparelho "é" em cada grupo: pode guardar mais de uma pessoa (ex.: mãe e filho no mesmo celular) */
const Eu = {
  ler(gid) { return Object.assign({ ids: {}, ativo: null }, Store.get('eu.' + gid, {})); },
  gravar(gid, eu) { Store.set('eu.' + gid, eu); },
  guardar(gid, pid, chave) { const eu = this.ler(gid); eu.ids[pid] = chave; eu.ativo = pid; this.gravar(gid, eu); },
  lista(gid) { return Object.entries(this.ler(gid).ids).map(([pid, chave]) => ({ pid, chave })); },
};

const baseDoApp = () => location.origin + location.pathname;
const linkGrupo = (gid) => baseDoApp() + '#/g/' + gid; // sozinho não mostra nada: só abre a área de quem já usou o link pessoal neste aparelho
const linkPessoal = (gid, pid, chave) => baseDoApp() + '#/g/' + gid + '/' + pid + '.' + chave;
const subAmigo = () => 'Amigo Secreto';
const telaViva = () => { const vez = App.vez; return () => vez === App.vez; };
const irPara = (fn) => transicao(() => { limparTela(); window.scrollTo(0, 0); fn(); });
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

function telaAguarde(titulo) {
  raiz.innerHTML = `<section class="tela centro">${Arte.faixa}<div class="espaco"></div>${Arte.logo(96)}
    <p class="chamada" role="status">${esc(titulo || 'Carregando…')}</p><div class="espaco"></div></section>`;
}
function telaAviso(titulo, texto, botoes) {
  raiz.innerHTML = `<section class="tela centro">${Arte.faixa}<div class="espaco"></div>${Arte.logo(110)}
    <h1 class="grande">${esc(titulo)}</h1><p class="chamada">${esc(texto)}</p>
    <div class="espaco"></div><div class="acoes">${botoes || '<a class="btn sec" href="#/">Ir para o início</a>'}</div>${creditos()}</section>`;
}
/* Consulta o servidor de tempos em tempos enquanto a tela está visível. Devolve a função que para. */
function acompanhar(fn, intervalo) {
  let relogio = null;
  let parado = false;
  const rodar = async () => {
    if (parado) return;
    if (!document.hidden && !App.fecharModal) { try { await fn(); } catch (e) { /* tenta de novo na próxima volta */ } }
    if (!parado) relogio = setTimeout(rodar, intervalo());
  };
  relogio = setTimeout(rodar, intervalo());
  return () => { parado = true; clearTimeout(relogio); };
}
/* Rápido nos primeiros minutos, mais espaçado depois (economiza bateria e servidor) */
const ritmo = () => { const inicio = Date.now(); return () => (Date.now() - inicio < 180000 ? 6000 : 20000); };

/* ================= Ficha de uma pessoa (cadastro e edição) ================= */
function formPessoa({ titulo, pessoa = {}, terceiro = false, restrito = false, rotulo = 'Salvar', salvar, voltar }) {
  const p = Object.assign({ nome: '', avatar: escolher(AVATARES), crianca: false, nivel: 'f', dicas: [], desejos: [] }, pessoa);
  const quem = terceiro ? (p.nome || 'essa pessoa') : 'você';
  const exemplosDesejo = ['Ex.: um livro de aventura', 'Ex.: chinelo número 38', 'Ex.: caixa de bombons', 'Ex.: jogo de tabuleiro', 'Ex.: caneca divertida'];
  const exemplosDica = ['Ex.: adora pescar', 'Ex.: faz a melhor cuca', 'Ex.: usa óculos'];
  let qtdDesejos = Math.min(5, Math.max(3, p.desejos.length));
  const campoDesejo = (i) => `<input class="campo" data-desejo maxlength="60" placeholder="${exemplosDesejo[i]}" value="${esc(p.desejos[i] || '')}" aria-label="Sugestão de presente ${i + 1}">`;

  raiz.innerHTML = `<section class="tela">
    <header class="topo"><button class="icone-btn" id="voltar" aria-label="Voltar">${Arte.i('voltar')}</button><div style="flex:1;min-width:0"><div class="sub">${subAmigo()}</div><h1>${esc(titulo)}</h1></div></header>
    <form id="ficha" class="ficha" novalidate>
      <div class="cartao">
        ${restrito ? `<h2>${esc(p.nome)}</h2>` : `<div><label class="rotulo" for="p-nome">${terceiro ? 'Nome da pessoa' : 'Seu nome'}</label>
          <input class="campo" id="p-nome" maxlength="24" value="${esc(p.nome)}" autocomplete="off" enterkeyhint="next"></div>`}
        <div><span class="rotulo" id="r-bicho">${terceiro ? 'Bichinho' : 'Escolha o seu bichinho'}</span>
          <div class="avatares" role="radiogroup" aria-labelledby="r-bicho">
            ${AVATARES.map((a) => `<button type="button" class="avatar-op" role="radio" aria-checked="${a === p.avatar}" data-av="${esc(a)}">${esc(a)}</button>`).join('')}
          </div></div>
        ${restrito ? '' : `<label class="marcar"><input type="checkbox" id="p-crianca" ${p.crianca ? 'checked' : ''}>
          <span><b>${terceiro ? 'É criança' : 'Sou criança'}</b><span class="nota">Criança brinca de detetive: cumpre 5 missões para descobrir quem é o amigo secreto.</span></span></label>
        <div id="nivel-caixa" ${p.crianca ? '' : 'hidden'}><label class="rotulo" for="p-nivel">Nível das missões</label>
          <select class="campo" id="p-nivel">
            <option value="f" ${p.nivel !== 'm' ? 'selected' : ''}>Fácil (até uns 7 anos)</option>
            <option value="m" ${p.nivel === 'm' ? 'selected' : ''}>Desafiador (8 anos ou mais)</option>
          </select></div>`}
      </div>
      <div class="cartao claro">
        <h2>Sugestões de presente</h2>
        <p class="nota">O que ${esc(quem)} gostaria de ganhar? Quem tirar ${esc(quem)} no sorteio vai ver esta lista. ${terceiro ? 'A pessoa também pode completar depois, pelo link dela.' : 'Dá para mudar depois.'}</p>
        <div class="dicas-campos" id="desejos">${Array.from({ length: qtdDesejos }, (_, i) => campoDesejo(i)).join('')}</div>
        <button type="button" class="link-btn" id="mais-desejo" style="align-self:flex-start" ${qtdDesejos >= 5 ? 'hidden' : ''}>+ Adicionar outra sugestão</button>
      </div>
      <div class="cartao">
        <h2>Dicas para os detetives</h2>
        <p class="nota">Até 3 dicas sobre ${esc(quem)}. Elas viram pistas se uma criança tirar ${esc(quem)} no sorteio.</p>
        <div class="dicas-campos">${[0, 1, 2].map((i) => `<input class="campo" data-dica maxlength="60" placeholder="${exemplosDica[i]}" value="${esc(p.dicas[i] || '')}" aria-label="Dica ${i + 1}">`).join('')}</div>
      </div>
      <button class="btn" id="salvar" type="submit">${esc(rotulo)}</button>
    </form>
  </section>`;

  $('#voltar').onclick = voltar;
  $('.avatares').addEventListener('click', (e) => {
    const b = e.target.closest('.avatar-op');
    if (!b) return;
    p.avatar = b.dataset.av;
    $$('.avatar-op').forEach((x) => x.setAttribute('aria-checked', x === b));
    Som.toque();
  });
  if (!restrito) $('#p-crianca').onchange = (e) => { $('#nivel-caixa').hidden = !e.target.checked; };
  $('#mais-desejo').onclick = (e) => {
    $('#desejos').insertAdjacentHTML('beforeend', campoDesejo(qtdDesejos++));
    $$('[data-desejo]').pop().focus();
    if (qtdDesejos >= 5) e.target.hidden = true;
  };
  $('#ficha').addEventListener('submit', async (e) => {
    e.preventDefault();
    const dados = {
      nome: restrito ? p.nome : $('#p-nome').value.trim(),
      avatar: p.avatar,
      crianca: restrito ? p.crianca : $('#p-crianca').checked,
      nivel: restrito ? p.nivel : $('#p-nivel').value,
      desejos: $$('[data-desejo]').map((c) => c.value.trim()).filter(Boolean),
      dicas: $$('[data-dica]').map((c) => c.value.trim()).filter(Boolean),
    };
    if (!dados.nome) { avisar(ERROS['sem-nome']); $('#p-nome').focus(); return; }
    const botao = $('#salvar');
    botao.disabled = true;
    try { await salvar(dados); }
    catch (erro) { avisar(erroTxt(erro)); botao.disabled = false; }
  });
}

/* ================= Admin: um só ================= */
const BOTOES_TENTAR = '<button class="btn" onclick="location.reload()">Tentar de novo</button><a class="btn sec" href="#/">Ir para o início</a>';
const linkDoAdmin = (adm) => baseDoApp() + '#/adm/' + adm.gid + '.' + adm.adm;

/* O admin recupera o painel em outro aparelho com o link de acesso que só ele guarda */
async function entrarComoAdmin(texto) {
  const m = String(texto || '').trim().match(/([A-Za-z0-9]{6,16})\.([A-Za-z0-9]{20,40})$/);
  if (!m) return false;
  try {
    const v = await Api.chamar('ver', { gid: m[1], adm: m[2] });
    if (!v.admin) return false;
  } catch (erro) { if (erro.codigo === 'rede') throw erro; return false; }
  Store.set('admin', { gid: m[1], adm: m[2] });
  return true;
}
async function telaAcessoAdmin(codigo) {
  const viva = telaViva();
  telaAguarde('Conferindo o acesso…');
  let ok = false;
  try { ok = await entrarComoAdmin(codigo); }
  catch (erro) { if (viva()) telaAviso('Sem conexão', erroTxt(erro), BOTOES_TENTAR); return; }
  if (!viva()) return;
  history.replaceState(null, '', '#/criar');
  if (ok) { avisar('Acesso de admin restaurado.'); return painelAdmin(); }
  telaAviso('Link inválido', 'Este link de acesso de admin não vale mais.');
}

/* Quem não é o admin nunca chega ao painel nem cria outro grupo */
function telaSoAdmin() {
  const meu = Store.get('meugrupo', null);
  raiz.innerHTML = `<section class="tela centro">
    ${Arte.faixa}
    <div class="espaco"></div>
    ${Arte.logo(104)}
    <p class="sub">${subAmigo()}</p>
    <h1 class="grande">O grupo já foi criado</h1>
    <p class="chamada">O amigo secreto da família tem <b>um só admin</b>, e o painel é só dele. É ele quem cadastra cada pessoa. Para participar, abra o <b>link pessoal</b> que o admin enviou para você.</p>
    <div class="espaco"></div>
    <div class="acoes">
      ${meu ? `<a class="btn" href="#/g/${esc(meu.gid)}">Abrir ${esc(meu.nome)}</a>` : ''}
      <a class="btn sec" href="#/">Ver os outros jogos</a>
    </div>
    <button class="link-btn" id="sou-admin">Sou o admin e perdi o acesso</button>
    ${creditos()}
  </section>`;
  $('#sou-admin').onclick = () => modal(`<h2>Acesso de admin</h2>
    <p class="nota">Cole aqui o link de acesso de admin que você guardou.</p>
    <input class="campo" id="cod-adm" aria-label="Link de acesso de admin" autocomplete="off" autocapitalize="off" spellcheck="false" data-foco>
    <div class="modal-acoes"><button class="btn" id="entrar-adm">Entrar</button><button class="btn sec" data-fechar>Cancelar</button></div>`, (f) => {
    $('#entrar-adm', f).onclick = async () => {
      try {
        if (await entrarComoAdmin($('#cod-adm', f).value)) { fecharModal(); avisar('Acesso de admin restaurado.'); irPara(painelAdmin); }
        else avisar('Este link não é o do admin.');
      } catch (erro) { avisar(erroTxt(erro)); }
    };
  });
}

/* ================= Admin: criar o grupo (só enquanto não existe nenhum) ================= */
async function telaCriar() {
  if (Store.get('admin', null)) return painelAdmin();
  const viva = telaViva();
  telaAguarde('Abrindo…');
  let existe = false;
  try { existe = (await Api.chamar('situacao')).existe; }
  catch (erro) { if (viva()) telaAviso('Sem conexão', erroTxt(erro), BOTOES_TENTAR); return; }
  if (!viva()) return;
  if (existe) return telaSoAdmin();
  const antigo = Store.get('grupo', null);
  const herdar = antigo && Array.isArray(antigo.pessoas) && antigo.pessoas.length ? antigo.pessoas : null;
  const meu = Store.get('meugrupo', null);
  raiz.innerHTML = `<section class="tela">
    <header class="topo"><a class="icone-btn" href="#/" aria-label="Voltar">${Arte.i('voltar')}</a><div style="flex:1;min-width:0"><div class="sub">${subAmigo()}</div><h1>Criar o grupo</h1></div></header>
    <div class="cartao claro" style="flex-direction:row;align-items:center;gap:14px">
      ${Arte.wichtel(64)}
      <p class="nota">Você será o <b>único admin</b>: cria o grupo, cadastra cada pessoa, envia o link pessoal de cada uma e liga o sorteio. Só você vê a lista de nomes, e ninguém mais consegue criar outro grupo.</p>
    </div>
    <form class="ficha" id="criar">
      <div class="cartao">
        <h2>A festa</h2>
        <div><label class="rotulo" for="g-nome">Nome do grupo</label><input class="campo" id="g-nome" maxlength="40" value="${esc((antigo && antigo.nome) || 'Família da Papanduva')}"></div>
        <div><label class="rotulo" for="g-data">Dia da festa</label><input class="campo" id="g-data" type="date" value="${esc((antigo && antigo.data) || dataPadrao())}"></div>
        ${herdar ? `<label class="marcar"><input type="checkbox" id="g-herdar" checked>
          <span><b>Trazer ${plural(herdar.length, 'pessoa', 'pessoas')} da lista antiga</b><span class="nota">Quem já estava na lista deste aparelho entra no grupo novo.</span></span></label>` : ''}
      </div>
      <button class="btn" id="criar-btn" type="submit">Criar o grupo</button>
    </form>
    <p class="alerta"><b>Recebeu um link pessoal?</b> Então não precisa criar nada: é só abrir o link que o admin enviou para você.${meu ? ` <a href="#/g/${esc(meu.gid)}">Ir para ${esc(meu.nome)}</a>` : ''}</p>
    <div class="espaco"></div>
    ${creditos()}
  </section>`;
  $('#criar').addEventListener('submit', async (e) => {
    e.preventDefault();
    const botao = $('#criar-btn');
    botao.disabled = true;
    const usar = herdar && $('#g-herdar').checked;
    try {
      const r = await Api.chamar('criar', {
        nome: $('#g-nome').value.trim(), data: $('#g-data').value,
        pessoas: usar ? herdar.map((p) => ({ nome: p.nome, avatar: p.avatar, crianca: p.crianca, nivel: p.nivel, dicas: p.dicas })) : [],
      });
      Store.set('admin', { gid: r.gid, adm: r.adm });
      Store.del('grupo');
      Som.ok();
      irPara(painelAdmin);
    } catch (erro) {
      if (erro.codigo === 'ja-existe') return irPara(telaSoAdmin);
      avisar(erroTxt(erro)); botao.disabled = false;
    }
  });
}

/* ================= Admin: painel ================= */
async function painelAdmin() {
  const adm = Store.get('admin', null);
  if (!adm) return telaCriar();
  const viva = telaViva();
  const pedir = (acao, dados) => Api.chamar(acao, { gid: adm.gid, adm: adm.adm, ...dados });
  let v = null;
  let ultimo = '';

  const buscar = async () => {
    const novo = await pedir('ver', { eu: Eu.lista(adm.gid) });
    if (!viva()) return;
    if (!novo.admin) throw Object.assign(new Error('adm'), { codigo: 'sem-permissao' });
    Liberados.guardar(novo.jogos);
    const texto = JSON.stringify(novo);
    const digitando = ['INPUT', 'SELECT', 'TEXTAREA'].includes((document.activeElement || {}).tagName);
    if (texto === ultimo || (v && digitando)) return;
    ultimo = texto;
    v = novo;
    desenhar();
  };
  /* A chave de admin deste aparelho não vale mais (foi trocada): ele deixa de ser admin */
  const semAcesso = () => {
    Store.del('admin');
    if (App.limpar) { App.limpar(); App.limpar = null; }
    fecharModal();
    telaAviso('Acesso de admin encerrado', 'A chave de admin foi trocada e este aparelho não abre mais o painel. Se você é o admin, use o seu novo link de acesso de admin.');
  };
  const atualizar = () => buscar().catch((erro) => (erro.codigo === 'sem-permissao' && viva() ? semAcesso() : avisar(erroTxt(erro))));
  const executar = (acao, dados) => async () => {
    try { await pedir(acao, dados); await atualizar(); }
    catch (erro) { avisar(erroTxt(erro)); }
  };

  function linha(p) {
    const meu = v.meus.includes(p.id);
    const n = (p.desejos || []).length;
    const etiquetas = `${p.crianca ? '<span class="etiqueta kid">Detetive mirim</span>' : '<span class="etiqueta">Adulto</span>'}
      ${meu ? '<span class="etiqueta">Você</span>' : ''}
      <span class="etiqueta ${n ? '' : 'falta'}">${n ? plural(n, 'sugestão', 'sugestões') : 'Sem sugestões'}</span>
      ${v.estado === 'sorteado' && p.abriu ? `<span class="etiqueta ok">${Arte.i('check', 12, CREME)} Já abriu</span>` : ''}`;
    return `<div class="convite" data-id="${p.id}">
      <div class="convite-quem">
        <span class="avatar" aria-hidden="true">${esc(p.avatar)}</span>
        <div style="flex:1;min-width:0"><strong>${esc(p.nome)}</strong><div class="etiquetas">${etiquetas}</div></div>
        ${v.estado === 'aberto' ? `<button class="icone-btn" data-acao="remover" aria-label="Remover ${esc(p.nome)}">${Arte.i('fechar', 20)}</button>` : ''}
      </div>
      <div class="convite-acoes">
        ${v.estado === 'aberto'
          ? `<button class="btn peq sec" data-acao="editar">Editar</button><button class="btn peq pinho" data-acao="link">${Arte.i('enviar', 20)} Link pessoal</button>`
          : `<button class="btn peq" data-acao="link">${Arte.i('enviar', 20)} Link pessoal</button><button class="btn peq sec" data-acao="abrir">Abrir aqui</button>`}
      </div>
      ${v.estado === 'sorteado' ? '<button class="link-btn" data-acao="editar" style="align-self:flex-start">Editar sugestões</button>' : ''}
    </div>`;
  }

  function desenhar() {
    const n = v.pessoas.length;
    const sorteado = v.estado === 'sorteado';
    const euEstou = v.meus.length > 0;
    const abriram = v.pessoas.filter((p) => p.abriu).length;
    const jogos = v.jogos || [];
    raiz.innerHTML = `<section class="tela">
      <header class="topo"><a class="icone-btn" href="#/" aria-label="Início">${Arte.i('voltar')}</a><div style="flex:1;min-width:0"><div class="sub">Amigo Secreto · você é o admin</div><h1>Painel do admin</h1></div></header>
      ${sorteado ? `<div class="cartao claro">
          <h2>Sorteio ligado!</h2>
          <p class="nota">Cada pessoa já vê o amigo secreto no próprio aparelho, pelo link pessoal. Ninguém viu o resultado, nem você.</p>
          <div class="pilulas">
            ${v.data ? `<span class="pilula">Festa: ${esc(dataBonita(v.data))}</span>` : ''}
            <span class="pilula">${plural(n, 'participante', 'participantes')}</span>
            <span class="pilula">${abriram} de ${n} já abriram</span>
          </div>
          <button class="btn peq pinho" id="enviar-grupo" style="align-self:flex-start">${Arte.i('enviar', 20)} Avisar a família</button>
        </div>`
      : `<div class="cartao">
          <h2>A festa</h2>
          <div><label class="rotulo" for="g-nome">Nome do grupo</label><input class="campo" id="g-nome" maxlength="40" value="${esc(v.nome)}"></div>
          <div><label class="rotulo" for="g-data">Dia da festa</label><input class="campo" id="g-data" type="date" value="${esc(v.data)}"></div>
        </div>
        <div class="cartao claro">
          <h2>1. Cadastre a família</h2>
          <p class="nota">Só você cadastra, e só você vê esta lista. Ninguém do grupo enxerga o nome dos outros.</p>
          <div class="convite-acoes">
            <button class="btn peq pinho" id="add">Cadastrar alguém</button>
            ${euEstou ? '<a class="btn peq sec" href="#/g/' + esc(adm.gid) + '">Minha área</a>' : '<button class="btn peq sec" id="add-eu">Me cadastrar</button>'}
          </div>
        </div>`}
      <div class="cartao">
        <h2>Jogos da tela principal</h2>
        <p class="nota">A família só encontra aberto o que você liberar aqui. O Amigo Secreto fica sempre aberto. Você, como admin, enxerga todos os jogos para poder preparar antes.</p>
        <div class="chaves" id="chaves">${JOGOS_EXTRAS.map((j) => {
          const on = jogos.includes(j.id);
          return `<button class="chave ${on ? 'on' : ''}" type="button" role="switch" aria-checked="${on}" data-jogo="${j.id}">
            <span class="chave-texto"><b>${esc(j.nome)}</b><span class="nota">${on ? 'Liberado para a família' : 'Fechado para a família'}</span></span>
            <span class="chave-trilho" aria-hidden="true"><i></i></span></button>`;
        }).join('')}</div>
        <button class="link-btn" id="jogos-todos" style="align-self:flex-start">${jogos.length === JOGOS_EXTRAS.length ? 'Fechar todos' : 'Liberar todos'}</button>
      </div>
      <h2 class="secao">${sorteado ? 'Participantes' : '2. Envie o link de cada um'} <span class="sub">${n ? plural(n, 'pessoa', 'pessoas') : 'ninguém ainda'}</span></h2>
      <div class="lista-admin" id="lista">${n ? v.pessoas.map(linha).join('') : '<p class="vazio">Ninguém por aqui ainda. Toque em “Cadastrar alguém”.</p>'}</div>
      ${sorteado ? `<div class="cartao">
          <h2>No dia da festa</h2>
          <p class="nota">Deixe o app sortear quem começa a revelação dos presentes.</p>
          <button class="btn pinho peq" id="quem" style="align-self:flex-start">Quem começa?</button>
        </div>`
      : `<p class="nota" style="text-align:center">Pelo link pessoal, cada um vê só o próprio cadastro e escreve as sugestões de presente. Para quem não tem celular, preencha você mesmo em “Editar”.</p>
        <button class="btn" id="ligar" ${n < 3 ? 'disabled' : ''}>3. Ligar o sorteio</button>
        <p class="nota" style="text-align:center">${n < 3 ? 'Faltam pessoas: o sorteio precisa de pelo menos 3.' : 'Depois de ligado, a lista fica fechada e nem você vê quem tirou quem.'}</p>`}
      <div class="rodape-acoes">
        ${sorteado && euEstou ? `<a class="link-btn" href="#/g/${esc(adm.gid)}">Minha área</a>` : ''}
        ${sorteado ? '<button class="link-btn" id="refazer">Refazer sorteio</button><button class="link-btn" id="reabrir">Reabrir cadastros</button>' : ''}
        <button class="link-btn" id="acesso-adm">Guardar meu acesso de admin</button>
        <button class="link-btn" id="trocar-chave">Trocar a chave de admin</button>
        <button class="link-btn" id="apagar">Apagar o grupo</button>
      </div>
      ${creditos()}
    </section>`;
    ligarEventos();
  }

  const fichaDe = (p, extra) => irPara(() => formPessoa(Object.assign({ voltar: () => irPara(painelAdmin) }, extra, { pessoa: p })));
  // Aviso para o grupo da família, depois do sorteio: este link não mostra nome nenhum, só abre a área de quem já usou o link pessoal
  const avisarFamilia = () => enviarLink('Aviso do sorteio',
    `Saiu o sorteio do amigo secreto (${v.nome}) 🎁\nAbra o seu link pessoal para descobrir quem você tirou. Se já abriu antes neste celular, é só tocar aqui:`,
    linkGrupo(adm.gid));
  const ligarSorteio = (refazer) => {
    const pedido = pedir('sortear').then(() => null, (erro) => erro);
    animarSorteio(v.pessoas.map((p) => p.nome), async () => {
      const erro = await pedido;
      if (erro) avisar(erroTxt(erro));
      else { Som.vitoria(); Confete.estourar(120); avisar(refazer ? 'Novo sorteio feito!' : 'Sorteio ligado!'); }
      if (viva()) atualizar();
    });
  };

  function ligarEventos() {
    const pessoa = (el) => v.pessoas.find((p) => p.id === el.closest('[data-id]').dataset.id);
    $('#lista').addEventListener('click', async (e) => {
      const botao = e.target.closest('[data-acao]');
      if (!botao) return;
      const p = pessoa(botao);
      const acao = botao.dataset.acao;
      if (acao === 'remover') {
        return confirmar(`Remover ${p.nome}?`, 'A pessoa sai do grupo e o cadastro dela é apagado.', 'Remover', executar('remover', { pid: p.id }));
      }
      if (acao === 'editar') {
        return fichaDe(p, {
          titulo: v.estado === 'sorteado' ? 'Editar sugestões' : 'Editar cadastro', terceiro: !v.meus.includes(p.id), restrito: v.estado === 'sorteado',
          salvar: async (dados) => { await pedir('editar', { pid: p.id, pessoa: dados }); avisar('Cadastro salvo!'); irPara(painelAdmin); },
        });
      }
      try {
        const { chave } = await pedir('acesso', { pid: p.id });
        if (acao === 'abrir') { Eu.guardar(adm.gid, p.id, chave); location.hash = '#/g/' + adm.gid; return; }
        enviarLink(`Link pessoal de ${p.nome}`,
          `Oi, ${p.nome}! Este é o seu link pessoal do amigo secreto (${v.nome}) 🎁\n${v.estado === 'sorteado' ? 'Abra para descobrir quem você tirou.' : 'Abra e conte o que você gostaria de ganhar.'} Só você deve abrir:`,
          linkPessoal(adm.gid, p.id, chave));
      } catch (erro) { avisar(erroTxt(erro)); }
    });
    const liberar = async (jogos, foco) => {
      try {
        await pedir('liberar', { jogos });
        Som.toque();
        await buscar();
        const el = viva() && $(foco);
        if (el) el.focus();
      } catch (erro) { avisar(erroTxt(erro)); }
    };
    $('#chaves').addEventListener('click', (e) => {
      const chave = e.target.closest('[data-jogo]');
      if (!chave) return;
      const id = chave.dataset.jogo;
      const atuais = v.jogos || [];
      liberar(atuais.includes(id) ? atuais.filter((j) => j !== id) : [...atuais, id], `[data-jogo="${id}"]`);
    });
    $('#jogos-todos').onclick = () => liberar((v.jogos || []).length === JOGOS_EXTRAS.length ? [] : JOGOS_EXTRAS.map((j) => j.id), '#jogos-todos');
    $('#acesso-adm').onclick = () => modal(`<h2>Acesso de admin</h2>
      <p class="nota">O painel só abre neste aparelho. Este link devolve o painel se você trocar de celular ou se este perder os dados.</p>
      <p class="alerta"><b>Guarde só para você.</b> Não envie para a família: quem abrir este link vira o admin. Para a família, envie só o link pessoal de cada um.</p>
      <div class="modal-acoes"><button class="btn" id="copiar-adm">Copiar meu link de admin</button><button class="btn sec" data-fechar data-foco>Fechar</button></div>`,
    (f) => { $('#copiar-adm', f).onclick = () => copiar(linkDoAdmin(adm)); });
    $('#trocar-chave').onclick = () => confirmar('Trocar a chave de admin?',
      'Todo aparelho que abriu o seu link de admin perde o painel na hora, menos este. O link de admin antigo deixa de valer. Os links pessoais da família continuam os mesmos.',
      'Trocar a chave', async () => {
        try {
          const r = await pedir('trocarChave');
          adm.adm = r.adm;
          Store.set('admin', { gid: adm.gid, adm: r.adm });
          Som.ok();
          modal(`<h2>Chave trocada!</h2>
            <p class="nota">Agora só este aparelho abre o painel. Quem tinha o link de admin antigo perdeu o acesso.</p>
            <p class="alerta"><b>Guarde o novo link só para você.</b> Ele devolve o painel se você trocar de celular. Não envie para a família: para ela, só o link pessoal de cada um.</p>
            <div class="modal-acoes"><button class="btn" id="copiar-adm">Copiar meu novo link de admin</button><button class="btn sec" data-fechar data-foco>Fechar</button></div>`,
          (f) => { $('#copiar-adm', f).onclick = () => copiar(linkDoAdmin(adm)); });
        } catch (erro) { avisar(erroTxt(erro)); }
      });
    $('#apagar').onclick = () => confirmar('Apagar o grupo?', 'O grupo, os cadastros e o sorteio serão apagados para todo mundo. Não dá para desfazer.', 'Apagar o grupo', async () => {
      try { await pedir('apagar'); } catch (erro) { if (erro.codigo !== 'nao-existe') return avisar(erroTxt(erro)); }
      Store.del('admin'); Store.del('eu.' + adm.gid);
      if ((Store.get('meugrupo', {}) || {}).gid === adm.gid) Store.del('meugrupo');
      location.hash = '#/';
    });

    if (v.estado === 'sorteado') {
      $('#enviar-grupo').onclick = avisarFamilia;
      $('#quem').onclick = () => quemComeca(v.pessoas);
      $('#refazer').onclick = () => confirmar('Refazer o sorteio?', 'Tudo será sorteado de novo e cada pessoa passa a ter outro amigo secreto. Quem já viu o resultado precisa abrir o app outra vez.', 'Refazer sorteio', () => ligarSorteio(true));
      $('#reabrir').onclick = () => confirmar('Reabrir os cadastros?', 'O sorteio atual será desfeito. Depois de ajustar a lista, você liga o sorteio de novo.', 'Reabrir cadastros', executar('reabrir'));
      return;
    }
    const ajustar = () => pedir('ajustar', { nome: $('#g-nome').value.trim(), data: $('#g-data').value }).catch((erro) => avisar(erroTxt(erro)));
    $('#g-nome').onchange = ajustar;
    $('#g-data').onchange = ajustar;
    $('#add').onclick = () => fichaDe({}, {
      titulo: 'Cadastrar alguém', terceiro: true, rotulo: 'Cadastrar',
      salvar: async (dados) => { await pedir('entrar', { pessoa: dados }); avisar(`${dados.nome} está no grupo. Agora envie o link pessoal.`); irPara(painelAdmin); },
    });
    const eu = $('#add-eu');
    if (eu) eu.onclick = () => fichaDe({}, {
      titulo: 'Meu cadastro', rotulo: 'Entrar no grupo',
      salvar: async (dados) => {
        const r = await pedir('entrar', { pessoa: dados });
        Eu.guardar(adm.gid, r.pid, r.chave);
        avisar('Você entrou no grupo!');
        irPara(painelAdmin);
      },
    });
    $('#ligar').onclick = () => {
      const sem = v.pessoas.filter((p) => !(p.desejos || []).length).length;
      confirmar('Ligar o sorteio?', `${plural(v.pessoas.length, 'pessoa cadastrada', 'pessoas cadastradas')}. Depois de ligado, a lista fica fechada.${sem ? ` ${plural(sem, 'pessoa ainda não deixou', 'pessoas ainda não deixaram')} sugestões de presente, mas dá para completar depois.` : ''}`, 'Ligar o sorteio', () => ligarSorteio(false));
    };
  }

  telaAguarde('Abrindo o painel…');
  try { await buscar(); }
  catch (erro) {
    if (!viva()) return;
    if (erro.codigo === 'sem-permissao') return semAcesso();
    if (erro.codigo === 'nao-existe') {
      Store.del('admin');
      return telaAviso('Grupo não encontrado', 'O grupo deste aparelho foi apagado. Você pode criar outro.', '<a class="btn" href="#/criar">Criar um grupo</a><a class="btn sec" href="#/">Ir para o início</a>');
    }
    return telaAviso('Sem conexão', erroTxt(erro), '<button class="btn" onclick="location.reload()">Tentar de novo</button><a class="btn sec" href="#/">Ir para o início</a>');
  }
  // Com o painel aberto, a chave pode ser trocada em outro aparelho: este perde o painel na próxima conferida
  if (viva()) App.limpar = acompanhar(() => buscar().catch((erro) => { if (erro.codigo === 'sem-permissao' && viva()) semAcesso(); else throw erro; }), ritmo());
}

function quemComeca(pessoas) {
  modal(`<p class="nota">Quem começa a revelação é…</p><h2 class="grande destaque" id="primeiro">…</h2>
    <div class="modal-acoes"><button class="btn sec" data-fechar>Fechar</button></div>`, (f) => {
    let i = 0;
    const giro = setInterval(() => { const el = $('#primeiro', f); if (el) el.textContent = pessoas[i++ % pessoas.length].nome; Som.nota(320 + (i % 4) * 80, 0.05, 'square', 0.04); }, 100);
    setTimeout(() => {
      clearInterval(giro);
      const el = $('#primeiro', f);
      if (!el) return;
      el.textContent = escolher(pessoas).nome + '!';
      Som.vitoria(); Confete.estourar(90);
    }, 1800);
  });
}

function animarSorteio(nomes, fim) {
  const capa = document.createElement('div');
  capa.className = 'sorteando';
  capa.innerHTML = `${Arte.logo(150)}<h2 class="grande">Os duendes estão sorteando…</h2><div class="roleta" aria-hidden="true"></div><p class="nota">Ninguém está vendo. Pode confiar!</p>`;
  document.body.appendChild(capa);
  let i = 0;
  const giro = setInterval(() => {
    $('.roleta', capa).textContent = nomes[i++ % nomes.length];
    Som.nota(300 + (i % 5) * 70, 0.05, 'square', 0.04);
  }, 110);
  setTimeout(() => { clearInterval(giro); capa.remove(); fim(); }, movimentoReduzido() ? 500 : 2200);
}

/* ================= Participante: link do grupo ================= */
async function telaGrupo(gid, acesso) {
  if (acesso) {
    const [pid, chave] = acesso.split('.');
    if (pid && chave) Eu.guardar(gid, pid, chave);
    history.replaceState(null, '', '#/g/' + gid);
  }
  const souAdmin = (Store.get('admin', {}) || {}).gid === gid;
  const linkAdmin = [LINK_JOGOS, ...(souAdmin ? [{ rotulo: 'Painel do admin', acao: () => { location.hash = '#/criar'; } }] : [])];
  let v = null;

  // No aparelho do admin, só ele vê este aviso: explica por que ali aparecem o painel e todos os jogos
  const avisoAdmin = (nome) => (souAdmin
    ? `<p class="alerta" id="aviso-admin" style="width:100%;text-align:left"><b>Só você vê este aviso.</b> Este aparelho é o do admin, por isso aqui aparecem o painel e todos os jogos. No celular de ${esc(nome)} aparece só o cadastro de ${esc(nome)}: sem painel e sem o nome de mais ninguém.</p>`
    : '');

  const ver = async () => {
    // A área da pessoa nunca usa a chave de admin: mesmo no aparelho do admin, o servidor só entrega o cadastro de quem abriu
    const novo = await Api.chamar('ver', { gid, eu: Eu.lista(gid) });
    // Esquece quem o servidor não reconhece mais (ex.: removido pelo admin)
    const eu = Eu.ler(gid);
    Object.keys(eu.ids).forEach((pid) => { if (!novo.meus.includes(pid)) delete eu.ids[pid]; });
    if (!eu.ids[eu.ativo]) eu.ativo = novo.meus.length === 1 ? novo.meus[0] : null;
    Eu.gravar(gid, eu);
    Store.set('meugrupo', { gid, nome: novo.nome }); // quem abriu o link volta para o grupo pela tela inicial
    Liberados.guardar(novo.jogos);
    return novo;
  };
  const eu = () => Eu.ler(gid);
  const pessoa = (pid) => v.pessoas.find((p) => p.id === pid);
  const rodape = (links) => (links.length ? `<div class="rodape-acoes">${links.map((l, i) => `<button class="link-btn" data-link="${i}">${esc(l.rotulo)}</button>`).join('')}</div>` : '');
  const ligarRodape = (links) => $$('[data-link]').forEach((b) => { b.onclick = () => links[+b.dataset.link].acao(); });

  // Quem cadastra é o admin: aqui a pessoa só muda o bichinho, as sugestões de presente e as dicas
  const editar = (pid) => irPara(() => formPessoa({
    titulo: 'Minhas sugestões', pessoa: pessoa(pid), restrito: true,
    voltar: () => irPara(telas.entrada),
    salvar: async (dados) => {
      await Api.chamar('editar', { gid, pid, chave: eu().ids[pid], pessoa: dados });
      avisar('Sugestões salvas!');
      irPara(telas.entrada);
    },
  }));
  const trocar = () => { const e = eu(); e.ativo = null; Eu.gravar(gid, e); irPara(telas.entrada); };

  const telas = {
    /* Decide o que mostrar a partir do que o servidor sabe */
    async entrada() {
      const viva = telaViva();
      telaAguarde('Abrindo o grupo…');
      try { v = await ver(); }
      catch (erro) {
        if (!viva()) return;
        const e = eu();
        const guardado = e.ativo && Store.get(`conv.${gid}.${e.ativo}`, null);
        if (erro.codigo === 'rede' && guardado) return telas.segredo(e.ativo, guardado); // sem internet: usa o que já foi baixado
        if (erro.codigo === 'nao-existe') return telaAviso('Grupo não encontrado', 'Este link de amigo secreto não vale mais. Peça um novo para quem organizou.');
        return telaAviso('Sem conexão', erroTxt(erro), '<button class="btn" onclick="location.reload()">Tentar de novo</button><a class="btn sec" href="#/">Ir para o início</a>');
      }
      if (!viva()) return;
      const e = eu();
      if (!v.meus.length) return telas.semLink();
      if (!e.ativo) return telas.escolher();
      if (v.estado === 'aberto') return telas.sala(e.ativo);
      try {
        const r = await Api.chamar('meu', { gid, pid: e.ativo, chave: e.ids[e.ativo] });
        Store.set(`conv.${gid}.${e.ativo}`, r);
        if (viva()) telas.segredo(e.ativo, r);
      } catch (erro) {
        if (!viva()) return;
        if (erro.codigo === 'fora') return telaAviso('Você ficou de fora', 'O seu cadastro entrou depois do sorteio. Peça para o admin refazer o sorteio.');
        telaAviso('Não deu para abrir', erroTxt(erro), '<button class="btn" onclick="location.reload()">Tentar de novo</button>');
      }
    },

    /* Este aparelho ainda não abriu o link pessoal de ninguém: não mostra nome nenhum */
    semLink() {
      raiz.innerHTML = `<section class="tela centro">
        ${Arte.faixa}
        <div class="espaco"></div>
        ${Arte.logo(104)}
        <p class="sub">${subAmigo()}</p>
        <h1 class="grande">Abra o seu link pessoal</h1>
        <p class="chamada">No amigo secreto de <b>${esc(v.nome)}</b>, o admin cadastra cada pessoa e envia um <b>link pessoal</b> para cada uma. Abra o link que você recebeu.</p>
        <p class="nota">Não recebeu? Peça o seu link pessoal para o admin.</p>
        <div class="espaco"></div>
        <div class="acoes">
          ${souAdmin ? '<a class="btn" href="#/criar">Painel do admin</a>' : ''}
          <a class="btn sec" href="#/">Ver os outros jogos</a>
        </div>
        ${creditos()}
      </section>`;
    },

    escolher() {
      const meus = v.meus.map(pessoa);
      raiz.innerHTML = `<section class="tela centro">
        ${Arte.faixa}
        <div class="espaco"></div>
        <p class="sub">${esc(v.nome)}</p>
        <h1 class="grande">Quem vai usar agora?</h1>
        <div class="opcoes" style="width:100%">${meus.map((p) => `<button class="opcao" data-pid="${p.id}"><span class="emoji" aria-hidden="true">${esc(p.avatar)}</span>${esc(p.nome)}</button>`).join('')}</div>
        <div class="espaco"></div>
        ${rodape(linkAdmin)}
      </section>`;
      $('.opcoes').addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-pid]');
        if (!b) return;
        const e = eu(); e.ativo = b.dataset.pid; Eu.gravar(gid, e);
        Som.toque();
        irPara(telas.entrada);
      });
      ligarRodape(linkAdmin);
    },

    /* Sala de espera: a pessoa vê só o próprio cadastro, aguardando o admin ligar o sorteio */
    sala(pid) {
      const p = pessoa(pid);
      const links = [
        ...(v.meus.length > 1 ? [{ rotulo: 'Trocar de pessoa', acao: trocar }] : []),
        { rotulo: 'Copiar meu link pessoal', acao: () => copiar(linkPessoal(gid, pid, eu().ids[pid])) },
        ...linkAdmin,
      ];
      const desejos = p.desejos || [];
      raiz.innerHTML = `<section class="tela centro">
        ${Arte.faixa}
        <span class="avatar g" aria-hidden="true">${esc(p.avatar)}</span>
        <p class="sub">${esc(v.nome)}</p>
        <h1 class="grande">Olá, ${esc(p.nome)}!</h1>
        <p class="chamada">Você está no amigo secreto. ${desejos.length ? 'Agora é só esperar:' : 'Conte o que você gostaria de ganhar e espere:'} quando o admin ligar o sorteio, o seu amigo secreto aparece aqui mesmo.</p>
        <div class="cartao claro" style="width:100%;text-align:left">
          <h2>Suas sugestões de presente</h2>
          ${desejos.length ? `<ul class="lista-desejos">${desejos.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : '<p class="nota">Você ainda não deixou sugestões. Ajude quem tirar você!</p>'}
          <button class="btn peq ${desejos.length ? 'sec' : ''}" id="editar" style="align-self:flex-start">${desejos.length ? 'Mudar minhas sugestões' : 'Escrever minhas sugestões'}</button>
        </div>
        ${cartaoJogos()}
        ${avisoAdmin(p.nome)}
        ${rodape(links)}${creditos()}
      </section>`;
      $('#editar').onclick = () => editar(pid);
      ligarRodape(links);
      const viva = telaViva();
      App.limpar = acompanhar(async () => {
        const novo = await ver();
        if (!viva()) return;
        if (!novo.meus.includes(pid)) return irPara(telas.entrada);
        v = novo;
        if (v.estado === 'sorteado') { Som.vitoria(); avisar('O sorteio foi ligado!'); return irPara(telas.entrada); }
        const antes = $('#jogos-festa');
        const molde = document.createElement('template');
        molde.innerHTML = cartaoJogos();
        const agora = molde.content.firstElementChild;
        if (antes && agora.dataset.abertos !== antes.dataset.abertos) {
          if (agora.dataset.abertos.length > antes.dataset.abertos.length) { Som.ok(); avisar('O admin liberou um jogo!'); }
          antes.replaceWith(agora);
        }
      }, ritmo());
    },

    /* Sorteio ligado: o segredo desta pessoa */
    segredo(pid, r) {
      const e = eu();
      jogarConvite(r.c, {
        chaveProg: `prog.${gid}.${pid}.${r.versao}`,
        aviso: avisoAdmin(r.c.n),
        links: [
          ...(v ? [{ rotulo: 'Minhas sugestões de presente', acao: () => editar(pid) }] : []),
          ...(Object.keys(e.ids).length > 1 ? [{ rotulo: 'Trocar de pessoa', acao: trocar }] : []),
          ...linkAdmin,
        ],
      });
    },
  };

  telas.entrada();
}

/* Links antigos (sorteio feito no aparelho, antes do cadastro online) continuam abrindo */
function telaConviteAntigo(token) {
  const c = Convite.ler(token);
  if (!c || !c.n || !c.a || !c.a.n || !Array.isArray(c.o)) return telaAviso('Link incompleto', 'Este link de amigo secreto não está inteiro. Peça para quem organizou enviar de novo.');
  jogarConvite(c, { chaveProg: 'prog.' + resumo(token) });
}

/* ================= O segredo de cada pessoa ================= */
function jogarConvite(c, { chaveProg, links = [], aviso = '' }) {
  const prog = Object.assign({ feitas: [null, null, null, null, null], palpite: false, erros: [], visto: false }, Store.get(chaveProg, {}));
  const guardar = () => Store.set(chaveProg, prog);
  const pistas = montarPistas(c);
  const crianca = !!c.k;
  const total = () => prog.feitas.reduce((s, v) => s + (v || 0), 0);
  const ir = (tela, arg) => irPara(() => telas[tela](arg));

  const telas = {
    portao() {
      raiz.innerHTML = `<section class="tela centro">
        ${Arte.faixa}
        <div class="espaco"></div>
        <span class="avatar g" aria-hidden="true">${esc(c.av || '🎁')}</span>
        <p class="sub">${esc(c.g || 'Amigo secreto')}</p>
        <h1 class="grande">Psiu! Este segredo é só de ${esc(c.n)}</h1>
        <p class="chamada">Se você não é ${esc(c.n)}, não vale espiar!</p>
        <div class="espaco"></div>
        <div class="acoes"><button class="btn" id="entrar">Sou eu! ${crianca ? 'Começar' : 'Abrir'}</button></div>
        ${aviso}
        ${links.length ? `<div class="rodape-acoes">${links.map((l, i) => `<button class="link-btn" data-link="${i}">${esc(l.rotulo)}</button>`).join('')}</div>` : ''}
        ${creditos()}
      </section>`;
      $('#entrar').onclick = () => {
        Som.toque();
        if (crianca) ir(prog.visto ? 'casa' : 'intro');
        else ir(prog.palpite ? 'revelacao' : 'presente');
      };
      $$('[data-link]').forEach((b) => { b.onclick = () => links[+b.dataset.link].acao(); });
    },

    presente() {
      let toques = 0;
      raiz.innerHTML = `<section class="tela centro">
        ${Arte.faixa}
        <div class="espaco"></div>
        <div><h1 class="grande">Um duende de Natal deixou um presente para você</h1></div>
        <button class="presente-btn" id="presente" aria-label="Abrir o presente">${Arte.presente(210)}</button>
        <div class="toques" aria-hidden="true"><i></i><i></i><i></i></div>
        <p class="chamada" id="falta" aria-live="polite">Toque 3 vezes no presente para abrir e ver quem você tirou</p>
        <div class="espaco"></div>
      </section>`;
      const botao = $('#presente');
      botao.onclick = () => {
        if (toques >= 3) return;
        toques++;
        Som.nota(300 + toques * 130, 0.14, 'triangle', 0.16);
        Som.vibrar(40);
        botao.classList.remove('balanca');
        void botao.offsetWidth;
        botao.classList.add('balanca');
        $$('.toques i').forEach((el, i) => el.classList.toggle('on', i < toques));
        $('#falta').textContent = toques >= 3 ? 'Abrindo…' : `Falta${toques === 2 ? '' : 'm'} ${3 - toques} toque${toques === 2 ? '' : 's'}`;
        if (toques >= 3) {
          prog.palpite = true;
          guardar();
          setTimeout(() => ir('revelacao', true), 450);
        }
      };
    },

    revelacao(festa) {
      if (festa) { Som.vitoria(); Confete.estourar(); }
      const dicas = c.a.h || [];
      const desejos = c.a.w || [];
      raiz.innerHTML = `<section class="tela centro">
        ${Arte.faixa}
        <div>
          <p class="frohe">Feliz Natal!</p>
        </div>
        <p class="chamada">${crianca ? 'Detetive ' : ''}${esc(c.n)}, o seu amigo secreto é</p>
        <div class="cartao revelado">
          <span class="coracao-g">${Arte.coracaoGrande(150)}<span aria-hidden="true">${esc(c.a.av || '🎁')}</span></span>
          <div class="nome">${esc(c.a.n)}</div>
          ${crianca ? `<p class="nota"><b>${Arte.coracao(18)} ${total()} de 15 corações de pão de mel</b></p>` : ''}
        </div>
        <div class="cartao claro" style="width:100%;text-align:left" ${Array.isArray(c.a.w) ? '' : 'hidden'}>
          <h2>${esc(c.a.n)} gostaria de ganhar</h2>
          ${desejos.length
            ? `<ul class="lista-desejos">${desejos.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>`
            : `<p class="nota">${esc(c.a.n)} ainda não deixou sugestões de presente. Volte mais tarde: a lista aparece aqui assim que for preenchida.</p>`}
        </div>
        ${dicas.length || c.d ? `<div class="cartao" style="width:100%;text-align:left">
          ${dicas.length ? `<h2>Um pouco sobre ${esc(c.a.n)}</h2><ul class="lista-dicas">${dicas.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}
          ${c.d ? `<div class="pilulas"><span class="pilula">Festa: ${esc(dataBonita(c.d))}</span></div>` : ''}
        </div>` : ''}
        <div class="espaco"></div>
        <p class="destaque">Psiu! Guarde segredo até o dia da festa.</p>
        <div class="acoes">
          <button class="btn" id="esconder">Esconder o segredo</button>
          ${crianca ? '<button class="btn sec" id="rever">Voltar para a Casa do Advento</button>' : ''}
        </div>
      </section>`;
      $('#esconder').onclick = () => ir('portao');
      if (crianca) $('#rever').onclick = () => ir('casa');
    },

    intro() {
      raiz.innerHTML = `<section class="tela centro">
        ${Arte.faixa}
        <div class="espaco"></div>
        ${Arte.logo(128)}
        <div><h1 class="grande">Olá, detetive ${esc(c.n)}!</h1></div>
        <p class="chamada">Um <b>duende</b> ajudante do Natal escondeu o nome do seu amigo secreto na Casa do Advento.</p>
        <ol class="como-jogar">
          <li>Toque na janelinha que está brilhando e jogue a missão dela.</li>
          <li>Cada missão cumprida abre a próxima janelinha e dá <b>uma pista</b> sobre o seu amigo secreto.</li>
          <li>Com as <b>5 pistas</b>, a porta abre: toque nela e adivinhe quem é!</li>
        </ol>
        <div class="espaco"></div>
        <div class="acoes"><button class="btn" id="comecar">Começar a investigação</button></div>
      </section>`;
      $('#comecar').onclick = () => { prog.visto = true; guardar(); Som.ok(); ir('casa'); };
    },

    casa() {
      const feitas = prog.feitas.filter((v) => v != null).length;
      const atual = prog.feitas.findIndex((v) => v == null); // -1: todas cumpridas
      const janelas = MISSOES.map((m, i) => {
        const est = prog.feitas[i] != null ? 'feita' : i === atual ? 'atual' : 'travada';
        const vidro = est === 'feita' ? Arte.coracoes(prog.feitas[i], 3, 21) : est === 'atual' ? `${i + 1}${Arte.play(24)}` : `<span class="num">${i + 1}</span>`;
        const rotulo = est === 'feita' ? `Janelinha ${i + 1}, ${m.nome}: cumprida. Jogar de novo`
          : est === 'atual' ? `Janelinha ${i + 1}, ${m.nome}: toque para jogar` : `Janelinha ${i + 1}, ${m.nome}: fechada`;
        return `<button class="janela ${est}" data-m="${i}" aria-label="${rotulo}" ${est === 'travada' ? 'aria-disabled="true"' : ''}>
          <span class="vidro">${vidro}</span><span class="janela-nome">${m.nome}</span></button>`;
      }).join('');
      const estFinal = prog.palpite ? 'feita' : atual === -1 ? 'atual' : 'travada';
      const porta = `<button class="janela porta ${estFinal}" data-m="fim" aria-label="Porta do palpite final${estFinal === 'travada' ? ': fechada' : ''}" ${estFinal === 'travada' ? 'aria-disabled="true"' : ''}>
        <span class="janela-nome">${estFinal === 'feita' ? 'Mistério resolvido!' : 'Palpite final'}</span>${Arte.porta(estFinal !== 'travada')}</button>`;

      const oQueFazer = prog.palpite ? 'Mistério resolvido! Toque na porta para rever o seu amigo secreto.'
        : atual === -1 ? 'Você juntou as 5 pistas! Toque na porta para dar o seu palpite.'
        : `Toque na janelinha ${atual + 1} para jogar a missão “${MISSOES[atual].nome}” e ganhar uma pista.`;
      raiz.innerHTML = `<section class="tela">
        <header class="detetive">
          ${Arte.wichtel(54)}
          <div style="flex:1;min-width:0"><div class="sub">Casa do Advento</div><h1>Detetive ${esc(c.n)}</h1></div>
          <span class="contador" role="img" aria-label="${total()} corações de pão de mel">${Arte.coracao(20)} ${total()}</span>
        </header>
        <div class="progresso">
          <div class="progresso-linha"><span>Pistas encontradas</span><span class="destaque">${feitas} de 5</span></div>
          <div class="barra"><i style="width:${feitas * 20}%"></i></div>
        </div>
        <p class="o-que-fazer">${esc(oQueFazer)}</p>
        <div class="casa" id="casa">
          ${Arte.telhado}
          <div class="casa-parede">${janelas}${porta}</div>
          <div class="casa-chao"></div>
        </div>
        <div class="cartao claro caderno">
          <div class="caderno-topo"><h2>Caderno de pistas</h2><button class="link-btn" id="ver-pistas">Ver todas</button></div>
          <p>${feitas ? `<b>Pista ${feitas}:</b> ${esc(pistas[feitas - 1])}` : 'Abra a primeira janelinha para ganhar uma pista!'}</p>
        </div>
        <p class="nota" style="text-align:center">Cada missão vale até 3 corações de pão de mel.</p>
        <div class="rodape-acoes">
          <button class="link-btn" id="som">Som: ${Som.ligado ? 'ligado' : 'desligado'}</button>
          <button class="link-btn" id="esconder">Esconder a tela</button>
        </div>
      </section>`;

      $('#casa').addEventListener('click', (e) => {
        const janela = e.target.closest('.janela');
        if (!janela) return;
        if (janela.classList.contains('travada')) {
          Som.toque();
          return avisar(janela.dataset.m === 'fim' ? 'Junte as 5 pistas para abrir a porta!' : 'Abra a janelinha anterior primeiro!');
        }
        if (janela.dataset.m === 'fim') return ir(prog.palpite ? 'revelacao' : 'palpite');
        ir('missao', +janela.dataset.m);
      });
      $('#ver-pistas').onclick = () => modal(`<h2>Caderno de pistas</h2>
        <div class="pistas-lista">${pistas.map((p, i) => i < feitas
          ? `<div class="pista"><b>Pista ${i + 1}:</b> ${esc(p)}</div>`
          : `<div class="pista fechada"><b>Pista ${i + 1}:</b> abra a janelinha ${i + 1} (${MISSOES[i].nome}).</div>`).join('')}</div>
        <div class="modal-acoes"><button class="btn" data-fechar data-foco>Fechar</button></div>`);
      $('#som').onclick = (e) => { e.target.textContent = 'Som: ' + (Som.alternar() ? 'ligado' : 'desligado'); };
      $('#esconder').onclick = () => ir('portao');
    },

    missao(i) {
      const m = MISSOES[i];
      raiz.innerHTML = `<section class="tela">
        <header class="topo">
          <button class="icone-btn" id="voltar" aria-label="Voltar para a Casa do Advento">${Arte.i('voltar')}</button>
          <div style="flex:1;min-width:0"><div class="sub">Janelinha ${i + 1} de 5</div><h1>${m.nome}</h1></div>
          <button class="icone-btn" id="som" aria-label="Ligar ou desligar o som">${Arte.i(Som.ligado ? 'som' : 'mudo')}</button>
        </header>
        <div class="jogo-area" id="jogo"></div>
      </section>`;
      const area = $('#jogo');
      const pararJogo = () => { if (App.limpar) { try { App.limpar(); } catch (e) { /* ignora */ } App.limpar = null; } };
      const comecar = () => {
        pararJogo(); fecharModal();
        Som.toque();
        App.limpar = Jogos[m.id](area, { nivel: c.lv === 'm' ? 'm' : 'f' }, { fim, falha });
      };
      function fim(coracoes) {
        pararJogo();
        const nova = prog.feitas[i] == null;
        prog.feitas[i] = Math.max(prog.feitas[i] || 0, coracoes);
        guardar();
        Som.vitoria();
        Confete.estourar(90);
        const elogio = escolher(['Muito bem!', 'Maravilhoso!', 'Demais!']);
        modal(`<div><h2 class="destaque">${elogio}</h2><p class="sub">missão cumprida</p></div>
          <div>${Arte.coracoes(coracoes, 3, 48)}</div>
          <p class="nota">${nova ? 'Você ganhou uma pista nova:' : 'A pista desta janelinha:'}</p>
          <div class="pista"><b>Pista ${i + 1}:</b> ${esc(pistas[i])}</div>
          <div class="modal-acoes">
            <button class="btn" id="continuar" data-foco>Continuar</button>
            ${coracoes < 3 ? '<button class="btn sec peq" id="denovo" style="align-self:center">Tentar 3 corações</button>' : ''}
          </div>`, (f) => {
          $('#continuar', f).onclick = () => ir('casa');
          if (coracoes < 3) $('#denovo', f).onclick = comecar;
        }, { fechavel: false });
      }
      function falha(msg) {
        pararJogo();
        modal(`<h2>Ops, quase!</h2><p>${esc(msg)}</p>
          <div class="modal-acoes">
            <button class="btn" id="denovo" data-foco>Tentar de novo</button>
            <button class="btn sec peq" id="sair" style="align-self:center">Voltar para a casa</button>
          </div>`, (f) => {
          $('#denovo', f).onclick = comecar;
          $('#sair', f).onclick = () => ir('casa');
        }, { fechavel: false });
      }
      const nivel = c.lv === 'm' ? 'm' : 'f';
      area.innerHTML = `<div class="jogo-intro">
        <span class="simbolo" aria-hidden="true">${m.simbolo}</span>
        <h2>${m.nome}</h2>
        <p class="objetivo"><b>O que fazer:</b> ${m.objetivo(nivel)}</p>
        <ol class="como-jogar">${m.passos(nivel).map((p) => `<li>${p}</li>`).join('')}</ol>
        <p class="nota">${Arte.coracao(16)} ${m.coracoes}</p>
        <button class="btn" id="jogar">Entendi, jogar!</button>
      </div>`;
      $('#jogar').onclick = comecar;
      $('#voltar').onclick = () => ir('casa');
      $('#som').onclick = (e) => { e.currentTarget.innerHTML = Arte.i(Som.alternar() ? 'som' : 'mudo'); };
    },

    palpite() {
      raiz.innerHTML = `<section class="tela">
        <header class="topo">
          <button class="icone-btn" id="voltar" aria-label="Voltar para a Casa do Advento">${Arte.i('voltar')}</button>
          <div style="flex:1;min-width:0"><div class="sub">Você juntou as 5 pistas</div><h1>Hora do palpite!</h1></div>
        </header>
        <div class="pistas-lista">${pistas.map((p, i) => `<div class="pista"><b>Pista ${i + 1}:</b> ${esc(p)}</div>`).join('')}</div>
        <h2 style="font-size:30px;text-align:center;margin-top:6px">Quem é o seu amigo secreto?</h2>
        <p class="o-que-fazer">Leia as pistas com calma e toque no nome de quem você acha que é. Se errar, pode tentar de novo.</p>
        <p class="jogo-dica" id="palpite-msg" aria-live="polite"></p>
        <div class="opcoes">${c.o.map(([nome, av], i) => `<button class="opcao" data-i="${i}" ${prog.erros.includes(nome) ? 'disabled' : ''}><span class="emoji" aria-hidden="true">${esc(av)}</span>${esc(nome)}</button>`).join('')}</div>
      </section>`;
      $('#voltar').onclick = () => ir('casa');
      $('.opcoes').addEventListener('click', (e) => {
        const botao = e.target.closest('.opcao');
        if (!botao || botao.disabled) return;
        const nome = c.o[+botao.dataset.i][0];
        if (nome === c.a.n) {
          prog.palpite = true;
          guardar();
          return ir('revelacao', true);
        }
        prog.erros.push(nome);
        guardar();
        Som.erro();
        botao.classList.add('treme');
        botao.disabled = true;
        $('#palpite-msg').textContent = `Não é ${nome}. Leia as pistas de novo com calma!`;
      });
    },
  };

  telas.portao();
}
