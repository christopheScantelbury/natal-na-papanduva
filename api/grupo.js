'use strict';
/* Natal na Papanduva — servidor do Amigo Secreto.
   Guarda o grupo, os cadastros e o sorteio no Upstash Redis (API REST). Só o admin cadastra e só
   ele recebe a lista de nomes: cada pessoa abre o link pessoal e vê apenas o próprio cadastro.
   O sorteio é feito aqui: nem o admin recebe o resultado, cada pessoa só consegue ler o próprio
   amigo secreto com a chave dela. */
const crypto = require('crypto');

const KV_URL = process.env.KV_REST_API_URL;
const KV_TOKEN = process.env.KV_REST_API_TOKEN;
const VALIDADE = 60 * 60 * 24 * 120; // os dados somem sozinhos depois de 120 dias sem uso
const MAX_PESSOAS = 40;
const MAX_GRUPOS_DIA = 8; // por endereço de rede
const JOGOS = ['tesouro', 'labirinto', 'erros', 'velha', 'forca']; // jogos da tela principal: ficam fechados para a família até o admin liberar

class Erro extends Error {
  constructor(codigo, status = 400) { super(codigo); this.codigo = codigo; this.status = status; }
}

/* ---------- Redis ---------- */
async function kv(caminho, corpo) {
  const res = await fetch(KV_URL + caminho, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + KV_TOKEN, 'content-type': 'application/json' },
    body: JSON.stringify(corpo),
  });
  const dados = await res.json().catch(() => null);
  if (!res.ok || !dados || dados.error) throw new Error('redis: ' + ((dados && dados.error) || res.status));
  return dados;
}
const resultados = (lista) => lista.map((r) => { if (r.error) throw new Error('redis: ' + r.error); return r.result; });
const textos = (args) => args.map(String);
const cmd = async (...args) => (await kv('', textos(args))).result;
const varios = async (cmds) => resultados(await kv('/pipeline', cmds.map(textos)));
const transacao = async (cmds) => resultados(await kv('/multi-exec', cmds.map(textos)));

// No computador de quem desenvolve (vercel dev) as chaves ganham um prefixo: os testes nunca tocam no grupo de verdade
const PREFIXO = process.env.NATAL_PREFIXO || (process.env.VERCEL_REGION === 'dev1' ? 'teste:' : '');
const CHAVE_ATUAL = PREFIXO + 'atual'; // o app tem um único grupo (e um único admin) por vez: aqui fica o id dele
const chaveGrupo = (gid) => PREFIXO + 'g:' + gid;
const chavePessoas = (gid) => PREFIXO + 'g:' + gid + ':p';
const emObjeto = (lista) => {
  const o = {};
  for (let i = 0; i < (lista || []).length; i += 2) o[lista[i]] = lista[i + 1];
  return o;
};

/* ---------- Utilidades ---------- */
const novoId = (n) => crypto.randomBytes(n).toString('base64url').replace(/[-_]/g, 'x').slice(0, n);
const texto = (v, max) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, max);
const igual = (a, b) => {
  const x = Buffer.from(String(a || ''));
  const y = Buffer.from(String(b || ''));
  return x.length === y.length && x.length > 0 && crypto.timingSafeEqual(x, y);
};
const minusculo = (s) => s.toLocaleLowerCase('pt-BR');

function limparPessoa(p) {
  p = p && typeof p === 'object' ? p : {};
  const lista = (v, max) => (Array.isArray(v) ? v : []).map((s) => texto(s, 60)).filter(Boolean).slice(0, max);
  return {
    nome: texto(p.nome, 24),
    avatar: [...texto(p.avatar, 16)].slice(0, 4).join('') || '🎁',
    crianca: !!p.crianca,
    nivel: p.nivel === 'm' ? 'm' : 'f',
    dicas: lista(p.dicas, 3),
    desejos: lista(p.desejos, 5),
  };
}

async function carregar(gid) {
  const [meta, pessoas] = await varios([['HGETALL', chaveGrupo(gid)], ['HGETALL', chavePessoas(gid)]]);
  const grupo = emObjeto(meta);
  if (!grupo.adm) throw new Erro('nao-existe', 404);
  const lista = Object.values(emObjeto(pessoas)).map((s) => JSON.parse(s)).sort((a, b) => a.em - b.em);
  return { grupo, pessoas: lista };
}
const sorteado = (grupo) => grupo.estado === 'sorteado';
const liberados = (grupo) => String(grupo.jogos || '').split(',').filter((j) => JOGOS.includes(j));
const renovar = (gid) => [['EXPIRE', chaveGrupo(gid), VALIDADE], ['EXPIRE', chavePessoas(gid), VALIDADE]];
const gravarPessoa = (gid, p) => ['HSET', chavePessoas(gid), p.id, JSON.stringify(p)];

function exigirAdmin(grupo, adm) {
  if (!igual(grupo.adm, adm)) throw new Erro('sem-permissao', 403);
}
function nomeLivre(pessoas, nome, menosId) {
  if (pessoas.some((p) => p.id !== menosId && minusculo(p.nome) === minusculo(nome))) throw new Erro('nome-repetido');
}

/* Só cadastra se o sorteio ainda não foi ligado (checagem e gravação no mesmo passo) */
const LUA_ENTRAR = `
local estado = redis.call('HGET', KEYS[1], 'estado')
if estado ~= 'aberto' then return 'fechado' end
if redis.call('HLEN', KEYS[2]) >= tonumber(ARGV[3]) then return 'cheio' end
redis.call('HSET', KEYS[2], ARGV[1], ARGV[2])
return 'ok'`;

/* Existe um grupo valendo? (o registro pode apontar para um grupo que já expirou) */
async function grupoAtual() {
  const gid = await cmd('GET', CHAVE_ATUAL);
  if (!gid) return null;
  return (await cmd('HEXISTS', chaveGrupo(gid), 'adm')) ? gid : null;
}

/* ---------- Ações ---------- */
const acoes = {
  /* Só diz se já existe grupo e quais jogos o admin liberou: quem não é admin não cria outro nem descobre o endereço do atual */
  async situacao(b) {
    const gid = await cmd('GET', CHAVE_ATUAL);
    const [adm, jogos] = gid ? await cmd('HMGET', chaveGrupo(gid), 'adm', 'jogos') : [];
    if (!adm) return { existe: false, jogos: JOGOS }; // sem grupo não há admin para liberar: fica tudo aberto
    // O aparelho que se diz admin confere se a chave dele ainda vale (ela pode ter sido trocada)
    const confere = b.adm ? { admin: gid === b.gid && igual(adm, b.adm) } : {};
    return { existe: true, jogos: liberados({ jogos }), ...confere };
  },

  async criar(b, req) {
    if (await grupoAtual()) throw new Erro('ja-existe', 409);
    const ip = String(req.headers['x-forwarded-for'] || 'local').split(',')[0].trim();
    const limite = PREFIXO + 'rl:' + ip + ':' + new Date().toISOString().slice(0, 10);
    const [usos] = await varios([['INCR', limite], ['EXPIRE', limite, 90000]]);
    if (usos > MAX_GRUPOS_DIA) throw new Erro('muitos', 429);

    const gid = novoId(10);
    const adm = novoId(24);
    const cmds = [['SET', CHAVE_ATUAL, gid], ['HSET', chaveGrupo(gid), 'nome', texto(b.nome, 40) || 'Nossa família', 'data', texto(b.data, 10), 'adm', adm, 'estado', 'aberto', 'criado', Date.now()]];
    const nomes = [];
    (Array.isArray(b.pessoas) ? b.pessoas : []).slice(0, MAX_PESSOAS).forEach((bruta, i) => {
      const p = limparPessoa(bruta);
      if (!p.nome || nomes.includes(minusculo(p.nome))) return;
      nomes.push(minusculo(p.nome));
      cmds.push(gravarPessoa(gid, { ...p, id: novoId(6), chave: novoId(16), em: Date.now() + i, abriu: false }));
    });
    await varios([...cmds, ...renovar(gid)]);
    return { gid, adm };
  },

  async ver(b) {
    const { grupo, pessoas } = await carregar(b.gid);
    const admin = igual(grupo.adm, b.adm);
    const eu = Array.isArray(b.eu) ? b.eu.slice(0, 12) : [];
    const meus = pessoas.filter((p) => eu.some((e) => e && e.pid === p.id && igual(p.chave, e.chave))).map((p) => p.id);
    return {
      nome: grupo.nome, data: grupo.data, estado: sorteado(grupo) ? 'sorteado' : 'aberto', versao: grupo.versao || '0', admin, meus,
      jogos: liberados(grupo),
      // Só o admin recebe a lista inteira: cada pessoa recebe apenas o próprio cadastro
      pessoas: pessoas.filter((p) => admin || meus.includes(p.id)).map((p) => ({
        id: p.id, nome: p.nome, avatar: p.avatar, crianca: p.crianca, nivel: p.nivel, dicas: p.dicas, desejos: p.desejos,
        ...(admin ? { abriu: !!p.abriu } : {}),
      })),
    };
  },

  /* Só o admin cadastra: ninguém entra no grupo sozinho */
  async entrar(b) {
    const { grupo, pessoas } = await carregar(b.gid);
    exigirAdmin(grupo, b.adm);
    if (sorteado(grupo)) throw new Erro('fechado');
    const p = limparPessoa(b.pessoa);
    if (!p.nome) throw new Erro('sem-nome');
    nomeLivre(pessoas, p.nome);
    const registro = { ...p, id: novoId(6), chave: novoId(16), em: Date.now(), abriu: false };
    const r = await cmd('EVAL', LUA_ENTRAR, 2, chaveGrupo(b.gid), chavePessoas(b.gid), registro.id, JSON.stringify(registro), MAX_PESSOAS);
    if (r !== 'ok') throw new Erro(r === 'cheio' ? 'cheio' : 'fechado');
    await varios(renovar(b.gid));
    return { pid: registro.id, chave: registro.chave };
  },

  async editar(b) {
    const { grupo, pessoas } = await carregar(b.gid);
    const atual = pessoas.find((p) => p.id === b.pid);
    if (!atual) throw new Erro('sem-pessoa', 404);
    const admin = igual(grupo.adm, b.adm);
    if (!admin && !igual(atual.chave, b.chave)) throw new Erro('sem-permissao', 403);
    const novo = limparPessoa(b.pessoa);
    if (!admin || sorteado(grupo)) {
      // A própria pessoa (e todo mundo depois do sorteio) só muda as sugestões de presente, as dicas e o bichinho
      Object.assign(atual, { desejos: novo.desejos, dicas: novo.dicas, avatar: novo.avatar });
    } else {
      if (!novo.nome) throw new Erro('sem-nome');
      nomeLivre(pessoas, novo.nome, atual.id);
      Object.assign(atual, novo);
    }
    await varios([gravarPessoa(b.gid, atual), ...renovar(b.gid)]);
    return { ok: true };
  },

  async remover(b) {
    const { grupo } = await carregar(b.gid);
    exigirAdmin(grupo, b.adm);
    if (sorteado(grupo)) throw new Erro('ja-sorteado');
    await cmd('HDEL', chavePessoas(b.gid), texto(b.pid, 12));
    return { ok: true };
  },

  async ajustar(b) {
    const { grupo } = await carregar(b.gid);
    exigirAdmin(grupo, b.adm);
    await cmd('HSET', chaveGrupo(b.gid), 'nome', texto(b.nome, 40) || grupo.nome, 'data', texto(b.data, 10));
    return { ok: true };
  },

  /* O admin escolhe quais jogos a família vê abertos na tela principal */
  async liberar(b) {
    const { grupo } = await carregar(b.gid);
    exigirAdmin(grupo, b.adm);
    const jogos = JOGOS.filter((j) => Array.isArray(b.jogos) && b.jogos.includes(j));
    await cmd('HSET', chaveGrupo(b.gid), 'jogos', jogos.join(','));
    return { jogos };
  },

  async sortear(b) {
    const { grupo } = await carregar(b.gid);
    exigirAdmin(grupo, b.adm);
    // Fecha os cadastros e lê a lista no mesmo passo: ninguém entra no meio do sorteio
    const [, bruto] = await transacao([['HSET', chaveGrupo(b.gid), 'estado', 'fechando'], ['HGETALL', chavePessoas(b.gid)]]);
    const pessoas = Object.values(emObjeto(bruto)).map((s) => JSON.parse(s));
    if (pessoas.length < 3) {
      await cmd('HSET', chaveGrupo(b.gid), 'estado', 'aberto');
      throw new Erro('poucos');
    }
    // Um único círculo: ninguém tira a si mesmo
    const ordem = pessoas.map((p) => p.id);
    for (let i = ordem.length - 1; i > 0; i--) {
      const j = crypto.randomInt(i + 1);
      [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
    }
    const sorteio = {};
    ordem.forEach((id, i) => { sorteio[id] = ordem[(i + 1) % ordem.length]; });
    await varios([
      ...pessoas.map((p) => gravarPessoa(b.gid, { ...p, abriu: false })),
      ['HSET', chaveGrupo(b.gid), 'estado', 'sorteado', 'sorteio', JSON.stringify(sorteio), 'versao', Date.now()],
      ...renovar(b.gid),
    ]);
    return { ok: true };
  },

  async reabrir(b) {
    const { grupo } = await carregar(b.gid);
    exigirAdmin(grupo, b.adm);
    await varios([['HSET', chaveGrupo(b.gid), 'estado', 'aberto'], ['HDEL', chaveGrupo(b.gid), 'sorteio']]);
    return { ok: true };
  },

  async meu(b) {
    const { grupo, pessoas } = await carregar(b.gid);
    const eu = pessoas.find((p) => p.id === b.pid);
    if (!eu || !igual(eu.chave, b.chave)) throw new Erro('sem-permissao', 403);
    if (!sorteado(grupo)) throw new Erro('aguarde');
    const sorteio = JSON.parse(grupo.sorteio || '{}');
    const amigo = pessoas.find((p) => p.id === sorteio[eu.id]);
    if (!amigo) throw new Erro('fora');
    if (!eu.abriu) await cmd(...gravarPessoa(b.gid, { ...eu, abriu: true }));
    return {
      versao: grupo.versao || '0',
      c: {
        g: grupo.nome, d: grupo.data,
        n: eu.nome, av: eu.avatar, k: eu.crianca ? 1 : 0, lv: eu.nivel,
        a: { n: amigo.nome, av: amigo.avatar, k: amigo.crianca ? 1 : 0, h: amigo.dicas, w: amigo.desejos },
        // As opções do palpite final só existem para a criança detetive: adulto não recebe nome de mais ninguém
        o: eu.crianca ? pessoas.filter((p) => p.id !== eu.id).map((p) => [p.nome, p.avatar]) : [],
      },
    };
  },

  async acesso(b) {
    const { grupo, pessoas } = await carregar(b.gid);
    exigirAdmin(grupo, b.adm);
    const p = pessoas.find((x) => x.id === b.pid);
    if (!p) throw new Erro('sem-pessoa', 404);
    return { chave: p.chave };
  },

  /* Troca a chave do admin: todo aparelho que tinha a chave antiga perde o painel na hora.
     Os links pessoais não mudam. */
  async trocarChave(b) {
    const { grupo } = await carregar(b.gid);
    exigirAdmin(grupo, b.adm);
    const adm = novoId(24);
    await cmd('HSET', chaveGrupo(b.gid), 'adm', adm);
    return { adm };
  },

  async apagar(b) {
    const { grupo } = await carregar(b.gid);
    exigirAdmin(grupo, b.adm);
    const atual = await cmd('GET', CHAVE_ATUAL);
    await cmd('DEL', chaveGrupo(b.gid), chavePessoas(b.gid), ...(atual === b.gid ? [CHAVE_ATUAL] : []));
    return { ok: true };
  },
};

module.exports = async (req, res) => {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ erro: 'metodo' });
  if (!KV_URL || !KV_TOKEN) return res.status(500).json({ erro: 'config' });
  let b = req.body;
  if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = null; } }
  if (!b || typeof b !== 'object' || !Object.prototype.hasOwnProperty.call(acoes, b.acao)) return res.status(400).json({ erro: 'pedido' });
  if (b.acao !== 'criar' && b.acao !== 'situacao' && !/^[A-Za-z0-9]{6,16}$/.test(String(b.gid || ''))) return res.status(400).json({ erro: 'nao-existe' });
  try {
    return res.status(200).json(await acoes[b.acao](b, req));
  } catch (e) {
    if (e instanceof Erro) return res.status(e.status).json({ erro: e.codigo });
    console.error(e);
    return res.status(500).json({ erro: 'servidor' });
  }
};
