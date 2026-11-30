'use strict';
/* Desenhos (SVG) da identidade: Wichtel, casa enxaimel, coração de Lebkuchen e ícones */

const CORACAO = 'M12 21 C5 15 2 11.5 2 8 A5.1 5.1 0 0 1 12 6.5 A5.1 5.1 0 0 1 22 8 C22 11.5 19 15 12 21 Z';
const ESTRELA = 'M12 2.5l2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z';

const Arte = {
  /* Jogo da Forca: o biscoito de pão de mel pendurado na viga */
  forca: (t = 58) => `<svg width="${t}" height="${t}" viewBox="0 0 64 64" aria-hidden="true" style="flex-shrink:0">
    <path d="M6 60H58" stroke="#3E2416" stroke-width="4" stroke-linecap="round"/>
    <path d="M13 60V8H45M13 23L27 8" fill="none" stroke="#3E2416" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M41 10V20" stroke="#C8372D" stroke-width="3"/>
    <path d="M41 35V43M32 37H50M37.500 46L35.500 54M44.500 46L46.500 54" fill="none" stroke="#3E2416" stroke-width="11" stroke-linecap="round"/><circle cx="41" cy="27" r="9" fill="#3E2416"/>
    <path d="M41 35V43M32 37H50M37.500 46L35.500 54M44.500 46L46.500 54" fill="none" stroke="#96572A" stroke-width="7" stroke-linecap="round"/><circle cx="41" cy="27" r="7" fill="#96572A"/>
    <circle cx="38.500" cy="26" r="1.4" fill="#FFFAEF"/><circle cx="43.500" cy="26" r="1.4" fill="#FFFAEF"/><path d="M38.200 29.500Q41 32 43.800 29.500" fill="none" stroke="#FFFAEF" stroke-width="1.4" stroke-linecap="round"/></svg>`,
  /* Jogo da Velha: a estrela (adversária do coração) e o tabuleiro em forma de janela */
  estrela: (t = 24) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ESTRELA}" fill="#E9A52B" stroke="#3E2416" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
  velha: (t = 58) => `<svg width="${t}" height="${t}" viewBox="0 0 64 64" aria-hidden="true" style="flex-shrink:0">
    <rect x="3" y="3" width="58" height="58" rx="7" fill="#FFFAEF" stroke="#3E2416" stroke-width="4"/>
    <path d="M22.5 5V59M41.5 5V59M5 22.5H59M5 41.5H59" stroke="#3E2416" stroke-width="3.5"/>
    <path d="${CORACAO}" transform="translate(6.3 6.1) scale(.6)" fill="#96572A"/><path d="${CORACAO}" transform="translate(24.8 24.6) scale(.6)" fill="#96572A"/><path d="${CORACAO}" transform="translate(43.3 43.1) scale(.6)" fill="#96572A"/>
    <path d="${ESTRELA}" transform="translate(43.3 6.3) scale(.6)" fill="#E9A52B" stroke="#3E2416" stroke-width="1.6" stroke-linejoin="round"/><path d="${ESTRELA}" transform="translate(6.3 43.3) scale(.6)" fill="#E9A52B" stroke="#3E2416" stroke-width="1.6" stroke-linejoin="round"/></svg>`,
  /* Papai Noel / Wichtel: gorro caído com pompom, bigode e uma piscadinha (segredo é segredo) */
  _wichtel: `<circle cx="60" cy="66" r="23" fill="#F2B98F"/>
    <path d="M35 64 C28 90 44 114 60 114 C76 114 92 90 85 64 C80 76 70 81 60 81 C50 81 40 76 35 64 Z" fill="#FFFAEF"/>
    <path d="M30 52 C30 24 52 9 71 12 C86 14 96 26 97 40 C91 31 84 28 77 30 C84 37 88 45 89 52 Z" fill="#C8372D"/>
    <path d="M77 30 C84 37 88 45 89 52" fill="none" stroke="#8A1B14" stroke-width="2" stroke-linecap="round" opacity=".5"/>
    <rect x="27" y="46" width="66" height="15" rx="7.5" fill="#FFFAEF"/>
    <circle cx="98" cy="42" r="7.5" fill="#FFFAEF"/>
    <circle cx="45" cy="71" r="4.5" fill="#EE8E7C" opacity=".75"/><circle cx="75" cy="71" r="4.5" fill="#EE8E7C" opacity=".75"/>
    <circle cx="50" cy="66.5" r="2.8" fill="#3E2416"/>
    <path d="M66 67 Q70.5 62.5 75 67" fill="none" stroke="#3E2416" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M60 77 C55 71 45 72 42 80 C50 85 57 83 60 77 Z M60 77 C65 71 75 72 78 80 C70 85 63 83 60 77 Z" fill="#FFFFFF" stroke="#E3D2B4" stroke-width="1"/>
    <path d="M55 88 Q60 92 65 88" fill="none" stroke="#C9B48F" stroke-width="2" stroke-linecap="round"/>
    <circle cx="60" cy="74.5" r="5.5" fill="#E58F6B"/>`,
  bau: (t = 72) => `<svg width="${t}" height="${Math.round(t * 0.86)}" viewBox="0 0 140 120" aria-hidden="true" style="flex-shrink:0">
    <path d="M22 60 V44 A26 26 0 0 1 48 18 H92 A26 26 0 0 1 118 44 V60 Z" fill="#96572A" stroke="#3E2416" stroke-width="4" stroke-linejoin="round"/>
    <rect x="18" y="58" width="104" height="52" rx="4" fill="#A9652F" stroke="#3E2416" stroke-width="4"/>
    <path d="M42 20 V108 M98 20 V108" stroke="#E9A52B" stroke-width="9"/>
    <path d="M18 58 H122" stroke="#3E2416" stroke-width="4"/>
    <rect x="59" y="48" width="22" height="26" rx="4" fill="#E9A52B" stroke="#3E2416" stroke-width="3"/>
    <circle cx="70" cy="58" r="3.4" fill="#3E2416"/><path d="M70 58 V67" stroke="#3E2416" stroke-width="3" stroke-linecap="round"/>
    <path d="M12 26 L14 20 L16 26 L22 28 L16 30 L14 36 L12 30 L6 28 Z M124 12 L126 7 L128 12 L133 14 L128 16 L126 21 L124 16 L119 14 Z" fill="#E9A52B"/></svg>`,
  /* Lupa do Jogo dos Erros */
  lupa: (t = 58) => `<svg width="${t}" height="${t}" viewBox="0 0 64 64" aria-hidden="true" style="flex-shrink:0">
    <path d="M41 41L56 56" stroke="#3E2416" stroke-width="12" stroke-linecap="round"/><path d="M42 42L56 56" stroke="#E9A52B" stroke-width="6" stroke-linecap="round"/>
    <circle cx="27" cy="27" r="19" fill="#FFFAEF" stroke="#3E2416" stroke-width="4.5"/>
    <path d="${CORACAO}" transform="translate(13.8 13) scale(1.1)" fill="#B8281F"/></svg>`,
  logo: (t = 120) => `<svg class="logo" width="${t}" height="${t}" viewBox="0 0 120 120" role="img" aria-label="Natal na Papanduva">
    <rect width="120" height="120" rx="26" fill="#1E5B43"/>
    <circle cx="20" cy="24" r="2.5" fill="#E9A52B"/><circle cx="100" cy="32" r="2.5" fill="#E9A52B"/>
    <circle cx="96" cy="14" r="1.8" fill="#FFFAEF"/><circle cx="14" cy="50" r="1.8" fill="#FFFAEF"/>
    ${Arte._wichtel}</svg>`,
  wichtel: (t = 54) => `<svg width="${t}" height="${t}" viewBox="0 0 120 120" aria-hidden="true" style="flex-shrink:0">
    <circle cx="60" cy="60" r="57" fill="#1E5B43" stroke="#3E2416" stroke-width="6"/>${Arte._wichtel}</svg>`,
  presente: (t = 200) => `<svg width="${t}" height="${t}" viewBox="14 12 92 96" aria-hidden="true">
    <path d="M60 40 C46 18 30 26 36 36 C40 43 52 42 60 40 Z" fill="#E9A52B" stroke="#3E2416" stroke-width="2.5"/>
    <path d="M60 40 C74 18 90 26 84 36 C80 43 68 42 60 40 Z" fill="#E9A52B" stroke="#3E2416" stroke-width="2.5"/>
    <rect x="28" y="58" width="64" height="44" rx="4" fill="#B8281F" stroke="#3E2416" stroke-width="2.5"/>
    <rect x="22" y="42" width="76" height="20" rx="4" fill="#C8372D" stroke="#3E2416" stroke-width="2.5"/>
    <circle cx="60" cy="41" r="6" fill="#FFE2A3" stroke="#3E2416" stroke-width="2.5"/>
    <path d="M51 76 C51 68 55 65 60 65 C65 65 69 68 69 73 C69 78 60 78 60 85" fill="none" stroke="#FFFAEF" stroke-width="6" stroke-linecap="round"/>
    <circle cx="60" cy="94" r="3.6" fill="#FFFAEF"/></svg>`,
  araucaria: (a = 136) => `<svg width="${Math.round(a * 0.54)}" height="${a}" viewBox="0 0 100 184" aria-hidden="true">
    <rect x="46" y="34" width="8" height="150" rx="3" fill="#6B4A36"/>
    <path d="M28 68 Q50 106 72 68 Q50 86 28 68 Z" fill="#154030"/>
    <path d="M16 46 Q50 94 84 46 Q50 68 16 46 Z" fill="#1E5B43"/>
    <path d="M4 24 Q50 80 96 24 Q50 50 4 24 Z" fill="#2A7355"/>
    <ellipse cx="50" cy="30" rx="17" ry="10" fill="#2A7355"/>
    <path d="M50 4 L53 12.4 L62 12.9 L55 18.4 L57.4 27 L50 22 L42.6 27 L45 18.4 L38 12.9 L47 12.4 Z" fill="#E9A52B"/></svg>`,
  casa: (l = 186) => `<svg width="${l}" height="${Math.round(l * 0.85)}" viewBox="0 0 200 170" aria-hidden="true">
    <path d="M100 14 L176 80 L24 80 Z" fill="#FFFAEF" stroke="#3E2416" stroke-width="4" stroke-linejoin="round"/>
    <path d="M100 16 V80 M62 48 H138 M62 48 L44 80 M138 48 L156 80" stroke="#3E2416" stroke-width="4" fill="none"/>
    <rect x="30" y="80" width="140" height="84" fill="#FFFAEF" stroke="#3E2416" stroke-width="4"/>
    <path d="M30 120 H170 M76 80 V164 M124 80 V164 M30 80 L76 120 M170 80 L124 120" stroke="#3E2416" stroke-width="4" fill="none"/>
    <path d="M10 88 L100 8 L190 88" stroke="#B8281F" stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="88" y="88" width="24" height="24" fill="#E9A52B" stroke="#3E2416" stroke-width="3"/>
    <path d="M100 88 V112 M88 100 H112" stroke="#3E2416" stroke-width="2"/>
    <rect x="40" y="128" width="26" height="26" fill="#E9A52B" stroke="#3E2416" stroke-width="3"/>
    <rect x="134" y="128" width="26" height="26" fill="#E9A52B" stroke="#3E2416" stroke-width="3"/>
    <path d="M86 164 V136 A14 14 0 0 1 114 136 V164 Z" fill="#1E5B43" stroke="#3E2416" stroke-width="3"/>
    <path d="M100 40 C95 36 93 33.5 93 31.5 A3.5 3.5 0 0 1 100 30.5 A3.5 3.5 0 0 1 107 31.5 C107 33.5 105 36 100 40 Z" fill="#B8281F"/></svg>`,
  telhado: `<svg class="casa-telhado" viewBox="0 0 350 96" aria-hidden="true">
    <path d="M175 12 L330 96 L20 96 Z" fill="#FFFAEF" stroke="#3E2416" stroke-width="6" stroke-linejoin="round"/>
    <path d="M175 14 V96 M105 54 H245 M105 54 L78 96 M245 54 L272 96" stroke="#3E2416" stroke-width="6" fill="none"/>
    <path d="M6 96 L175 6 L344 96" stroke="#B8281F" stroke-width="12" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M175 46 C168 40.5 165.5 37 165.5 34 A5 5 0 0 1 175 32.500 A5 5 0 0 1 184.5 34 C184.5 37 182 40.5 175 46 Z" fill="#B8281F"/></svg>`,
  porta: (aberta) => `<svg width="64" height="84" viewBox="0 0 64 84" aria-hidden="true">
    <path d="M3 84 V32 A29 29 0 0 1 61 32 V84 Z" fill="${aberta ? '#E9A52B' : '#B8281F'}" stroke="#3E2416" stroke-width="4"/>
    ${aberta
      ? '<path d="M32 62 C22 54 18 49 18 44.500 A7.200 7.200 0 0 1 32 42 A7.200 7.200 0 0 1 46 44.500 C46 49 42 54 32 62 Z" fill="#B8281F" stroke="#3E2416" stroke-width="2.5"/>'
      : '<rect x="22" y="42" width="20" height="16" rx="3" fill="none" stroke="#FFFAEF" stroke-width="3"/><path d="M26 42 V37 A6 6 0 0 1 38 37 V42" fill="none" stroke="#FFFAEF" stroke-width="3"/>'}</svg>`,
  faixa: (() => {
    const n = 6, w = 390, p = w / n;
    let d = `M0 2H${w}M0 28H${w}`;
    for (let i = 0; i <= n; i++) d += `M${Math.min(w - 2, Math.max(2, i * p))} 0V30`;
    for (let i = 0; i < n; i++) {
      const a = i * p, b = (i + 1) * p;
      d += i % 2 ? `M${a} 28L${b} 2` : `M${a} 2L${b} 28M${b} 2L${a} 28`;
    }
    return `<svg class="faixa" viewBox="0 0 ${w} 30" preserveAspectRatio="none" aria-hidden="true"><rect width="${w}" height="30" fill="#FFFAEF"/><path d="${d}" stroke="#3E2416" stroke-width="4" fill="none" vector-effect="non-scaling-stroke"/></svg>`;
  })(),
  devs: (t = 22) => `<svg width="${t}" height="${t}" viewBox="0 0 72 72" fill="none" aria-hidden="true">
    <path d="M36 4L64 20V52L36 68L8 52V20L36 4Z" stroke="#00D4FF" stroke-width="1.5" opacity="0.3"/>
    <path d="M36 12L58 24V48L36 60L14 48V24L36 12Z" fill="#0A0F1E" stroke="#00D4FF" stroke-width="1.6"/>
    <rect x="22" y="24" width="20" height="4" rx="2" fill="#00D4FF"/><rect x="30" y="33" width="20" height="4" rx="2" fill="#00D4FF"/><rect x="22" y="42" width="20" height="4" rx="2" fill="#00D4FF"/>
    <line x1="42" y1="28" x2="30" y2="33" stroke="#00D4FF" stroke-width="1.5" stroke-linecap="round" opacity="0.55"/>
    <line x1="30" y1="37" x2="42" y2="42" stroke="#00D4FF" stroke-width="1.5" stroke-linecap="round" opacity="0.55"/></svg>`,
  /* Coração de Lebkuchen: a recompensa das missões */
  coracao: (t = 24, cheio = true) => cheio
    ? `<svg width="${t}" height="${t}" viewBox="0 0 24 24" aria-hidden="true"><path d="${CORACAO}" fill="#96572A"/><path d="${CORACAO}" fill="none" stroke="#FFFAEF" stroke-width="1.7" stroke-dasharray="1.5 2.6" stroke-linecap="round" transform="translate(12 12.8) scale(.66) translate(-12 -12.8)"/></svg>`
    : `<svg width="${t}" height="${t}" viewBox="0 0 24 24" aria-hidden="true"><path d="${CORACAO}" fill="none" stroke="#96572A" stroke-width="1.6" opacity=".55"/></svg>`,
  coracoes: (n, total = 3, t = 30) => `<span class="coracoes" role="img" aria-label="${n} de ${total} corações">${Array.from({ length: total }, (_, i) => Arte.coracao(t, i < n)).join('')}</span>`,
  coracaoGrande: (t = 150) => `<svg width="${t}" height="${Math.round(t * 0.88)}" viewBox="0 0 150 132" aria-hidden="true">
    <path d="M75 126 C28 88 8 64 8 40 A32 32 0 0 1 75 30 A32 32 0 0 1 142 40 C142 64 122 88 75 126 Z" fill="#96572A" stroke="#3E2416" stroke-width="4"/>
    <path d="M75 126 C28 88 8 64 8 40 A32 32 0 0 1 75 30 A32 32 0 0 1 142 40 C142 64 122 88 75 126 Z" fill="none" stroke="#FFFAEF" stroke-width="5" stroke-dasharray="3 9" stroke-linecap="round" transform="translate(75 72) scale(.8) translate(-75 -72)"/></svg>`,
  i: (nome, t = 24, cor = 'currentColor') => {
    const d = {
      check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
      voltar: '<path d="M15 5l-7 7 7 7"/>',
      enviar: '<path d="M4 12v7h16v-7"/><path d="M12 15V4"/><path d="M7.5 8.5L12 4l4.5 4.5"/>',
      som: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4 4 0 0 1 0 6"/><path d="M18 6.5a7.5 7.5 0 0 1 0 11"/>',
      mudo: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
      fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
      cadeado: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    }[nome];
    return `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="none" stroke="${cor}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  },
  play: (t = 24) => `<svg width="${t}" height="${t}" viewBox="0 0 24 24" fill="#3E2416" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>`,
};
