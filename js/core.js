'use strict';
/* Natal na Papanduva — utilidades, armazenamento, sorteio, convites e som */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const embaralhar = (lista) => {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
const escolher = (lista) => lista[Math.floor(Math.random() * lista.length)];
const movimentoReduzido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Armazenamento local ---------- */
const Store = {
  get(k, padrao = null) {
    try {
      const v = localStorage.getItem('asp.' + k);
      return v == null ? padrao : JSON.parse(v);
    } catch (e) { return padrao; }
  },
  set(k, v) { try { localStorage.setItem('asp.' + k, JSON.stringify(v)); } catch (e) { /* sem espaço ou modo privado */ } },
  del(k) { try { localStorage.removeItem('asp.' + k); } catch (e) { /* idem */ } },
};

/* ---------- Alemão sempre com tradução ---------- */
const ALEMAO = {
  'Frohe Weihnachten!': 'Feliz Natal!',
  'Wichteln': 'amigo secreto',
  'Schatzsuche': 'caça ao tesouro',
  'Wichtel-Labyrinth': 'labirinto do duende',
  'Wichtel': 'duende de Natal',
  'Lebkuchen': 'pão de mel',
  'Pelznickel': 'ajudante bravo do São Nicolau',
  'Nikolaus': 'São Nicolau',
  'Hallo': 'olá',
  'Sehr gut!': 'Muito bem!',
  'Wunderbar!': 'Maravilhoso!',
  'Super!': 'Demais!',
  'Richtig!': 'Certo!',
  'Geschafft!': 'Conseguiu!',
  'Schatz gefunden!': 'Tesouro encontrado!',
  'Fehlersuche': 'caça aos erros',
  'Fachwerkhaus': 'casa enxaimel',
  'Tannenbaum': 'pinheiro de Natal',
  'Festtafel': 'mesa de festa',
  'Werkstatt': 'oficina',
  'Weihnachtsmarkt': 'feira de Natal',
  'Heilige Nacht': 'noite santa',
};
/* Escreve a palavra em alemão seguida da tradução entre parênteses */
const de = (palavra) => `<span lang="de">${palavra}</span> <span class="trad">(${ALEMAO[palavra]})</span>`;

/* ---------- Códigos que viajam embaralhados dentro de um link (caça ao tesouro) ---------- */
const Convite = {
  chave: 'papanduva',
  mascara(i) { return this.chave.charCodeAt(i % this.chave.length) ^ ((i * 7) & 255); },
  codificar(obj) {
    const bytes = new TextEncoder().encode(JSON.stringify(obj));
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i] ^ this.mascara(i));
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  },
  ler(txt) {
    try {
      const b64 = txt.replace(/-/g, '+').replace(/_/g, '/');
      const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i) ^ this.mascara(i);
      const obj = JSON.parse(new TextDecoder().decode(bytes));
      return obj && typeof obj === 'object' ? obj : null;
    } catch (e) { return null; }
  },
};
const resumo = (txt) => {
  let h = 5381;
  for (let i = 0; i < txt.length; i++) h = ((h << 5) + h + txt.charCodeAt(i)) >>> 0;
  return h.toString(36);
};

/* ---------- Pistas: das mais vagas às mais reveladoras ---------- */
function montarPistas(convite) {
  const a = convite.a;
  const nome = a.n.trim();
  const letras = nome.replace(/[^\p{L}]/gu, '');
  const semAcento = letras.normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();
  const vogais = (semAcento.match(/[AEIOU]/g) || []).length;
  const proprias = (a.h || []).slice(0, 3);
  const autom = {
    tipo: a.k ? 'Seu amigo secreto é criança, igual a você!' : 'Seu amigo secreto é gente grande.',
    vogais: `O nome tem ${vogais} ${vogais === 1 ? 'vogal' : 'vogais'}.`,
    letras: `O nome tem ${letras.length} letras.`,
    fim: `O nome termina com a letra ${semAcento.slice(-1)}.`,
    inicio: `O nome começa com a letra ${semAcento[0]}.`,
  };
  const prioridade = ['inicio', 'letras', 'tipo', 'fim', 'vogais'].slice(0, 5 - proprias.length);
  const tem = (k) => prioridade.includes(k);
  return [
    ...(tem('tipo') ? [autom.tipo] : []),
    ...proprias.map((d) => 'Dica da família: ' + d.replace(/\.$/, '') + '.'),
    ...(tem('vogais') ? [autom.vogais] : []),
    ...(tem('letras') ? [autom.letras] : []),
    ...(tem('fim') ? [autom.fim] : []),
    ...(tem('inicio') ? [autom.inicio] : []),
  ];
}

const AVATARES = ['🦊', '🐻', '🐼', '🦁', '🐸', '🐵', '🦉', '🐧', '🐶', '🐱', '🦄', '🐢', '🐰', '🐯', '🐨', '🦋'];

function dataPadrao() {
  const hoje = new Date();
  const natal = new Date(hoje.getFullYear(), 11, 24);
  const virada = new Date(hoje.getFullYear(), 11, 31);
  const d = hoje <= natal ? natal : hoje <= virada ? virada : new Date(hoje.getFullYear() + 1, 11, 24);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function dataBonita(iso) {
  if (!iso) return '';
  const d = new Date(iso + 'T12:00:00');
  return isNaN(d) ? '' : d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
}

/* ---------- Som e vibração ---------- */
const Som = {
  ctx: null,
  ligado: Store.get('som', true),
  alternar() { this.ligado = !this.ligado; Store.set('som', this.ligado); if (this.ligado) this.toque(); return this.ligado; },
  nota(freq, dur = 0.12, tipo = 'sine', vol = 0.15, quando = 0) {
    if (!this.ligado) return;
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      const t = this.ctx.currentTime + quando;
      const osc = this.ctx.createOscillator();
      const ganho = this.ctx.createGain();
      osc.type = tipo;
      osc.frequency.value = freq;
      ganho.gain.setValueAtTime(vol, t);
      ganho.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(ganho).connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    } catch (e) { /* sem áudio neste aparelho */ }
  },
  toque() { this.nota(520, 0.06, 'triangle', 0.1); },
  ok() { this.nota(660, 0.1); this.nota(880, 0.14, 'sine', 0.15, 0.09); },
  erro() { this.nota(190, 0.22, 'square', 0.07); this.vibrar(120); },
  vitoria() { [523, 659, 784, 1047].forEach((f, i) => this.nota(f, 0.22, 'triangle', 0.16, i * 0.12)); this.vibrar([60, 40, 120]); },
  vibrar(ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* ignora */ } },
};

/* ---------- Confete ---------- */
const Confete = {
  quadro: 0,
  estourar(qtd = 140) {
    if (movimentoReduzido()) return;
    const tela = $('#confete');
    const ctx = tela.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const L = (tela.width = innerWidth * dpr);
    const A = (tela.height = innerHeight * dpr);
    const cores = ['#B8281F', '#1E5B43', '#E9A52B', '#96572A', '#FFFAEF'];
    const pecas = Array.from({ length: qtd }, () => ({
      x: L / 2 + (Math.random() - 0.5) * L * 0.3, y: A * 0.35,
      vx: (Math.random() - 0.5) * 16 * dpr, vy: (-6 - Math.random() * 12) * dpr,
      t: (6 + Math.random() * 7) * dpr, g: Math.random() * 6.28, vg: (Math.random() - 0.5) * 0.4,
      cor: escolher(cores),
    }));
    cancelAnimationFrame(this.quadro);
    const inicio = performance.now();
    const passo = (agora) => {
      ctx.clearRect(0, 0, L, A);
      const vida = (agora - inicio) / 3600;
      pecas.forEach((p) => {
        p.vy += 0.32 * dpr; p.vx *= 0.99; p.x += p.vx; p.y += p.vy; p.g += p.vg;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - vida * vida);
        ctx.translate(p.x, p.y); ctx.rotate(p.g);
        ctx.fillStyle = p.cor;
        ctx.fillRect(-p.t / 2, -p.t / 4, p.t, p.t / 2);
        ctx.restore();
      });
      if (vida < 1) this.quadro = requestAnimationFrame(passo);
      else ctx.clearRect(0, 0, L, A);
    };
    this.quadro = requestAnimationFrame(passo);
  },
};
