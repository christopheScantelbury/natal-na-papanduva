'use strict';
/* Jogo dos Erros (Fehlersuche): dois desenhos quase iguais. O de cima está certo, o de baixo
   tem erros escondidos. Cada quadro tem uma lista de erros possíveis e, a cada partida, o jogo
   sorteia alguns deles: dá para jogar o mesmo quadro de novo sem decorar as respostas. */

const ERROS_QTD = [4, 5, 5, 6, 6, 7];                 // quantos erros em cada quadro
const ERROS_FOLGA = 36;                               // distância mínima entre dois erros sorteados

/* Cada quadro é desenhado em uma área de 300 x 200. `desenhar(e)` recebe os erros ligados:
   sem nenhum, sai o desenho certo. Cada erro diz onde fica (x, y), o tamanho do círculo (r)
   e a frase que aparece quando a criança acha. */
const CENAS_ERROS = (() => {
  const M = '#3E2416', P = '#FFFAEF', R = '#B8281F', T = '#1E5B43', T2 = '#2A7355', H = '#E9A52B', H2 = '#FFE2A3';
  const LB = '#96572A', AZ = '#2F6DA8', CEU = '#D5E9F0', NOITE = '#22304A', APAG = '#3A4A6B', CHAO = '#B98A5A', VIDRO = '#CFE6F2';
  const tr = (l = 3) => `stroke="${M}" stroke-width="${l}" stroke-linejoin="round"`;
  const estrela = (cx, cy, r, cor, borda = 2) => {
    let d = '';
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5, raio = i % 2 ? r * 0.45 : r;
      d += (i ? 'L' : 'M') + (cx + Math.cos(a) * raio).toFixed(1) + ' ' + (cy + Math.sin(a) * raio).toFixed(1);
    }
    return `<path d="${d}Z" fill="${cor}"${borda ? ` ${tr(borda)}` : ''}/>`;
  };
  const coracao = (cx, cy, s, cor, borda = 2, corBorda = M) => `<path d="${CORACAO}" transform="translate(${(cx - 12 * s).toFixed(1)} ${(cy - 13 * s).toFixed(1)}) scale(${s})" fill="${cor}"${borda ? ` stroke="${corBorda}" stroke-width="${(borda / s).toFixed(1)}" stroke-linejoin="round"` : ''}/>`;
  const araucaria = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">
    <rect x="46" y="34" width="8" height="150" rx="3" fill="#6B4A36"/>
    <path d="M28 68Q50 106 72 68Q50 86 28 68Z" fill="#154030"/><path d="M16 46Q50 94 84 46Q50 68 16 46Z" fill="${T}"/>
    <path d="M4 24Q50 80 96 24Q50 50 4 24Z" fill="${T2}"/><ellipse cx="50" cy="30" rx="17" ry="10" fill="${T2}"/></g>`;
  const janela = (x, y, t, cor, cruz = true) => `<rect x="${x}" y="${y}" width="${t}" height="${t}" fill="${cor}" ${tr()}/>${cruz ? `<path d="M${x + t / 2} ${y}V${y + t}M${x} ${y + t / 2}H${x + t}" stroke="${M}" stroke-width="2"/>` : ''}`;
  const presente = (x, y, w, h, cor, fita, laco = true) => {
    const c = x + w / 2;
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${cor}" ${tr()}/>
      <rect x="${c - 3.5}" y="${y}" width="7" height="${h}" fill="${fita}" stroke="${M}" stroke-width="1.5"/>
      ${laco ? `<path d="M${c} ${y}C${c - 5} ${y - 13} ${c - 17} ${y - 9} ${c} ${y}C${c + 5} ${y - 13} ${c + 17} ${y - 9} ${c} ${y}Z" fill="${fita}" ${tr(2)}/>` : ''}`;
  };
  const bola = (x, y, r, cor) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}" ${tr(2)}/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${(r * 0.25).toFixed(1)}" fill="${P}" opacity=".8"/>`;
  const pingos = (lista, cor = P, r = 1.8) => lista.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${cor}"/>`).join('');

  return [
    /* ---------- 1. A casa ---------- */
    {
      id: 'casa', nome: 'A casa', de: 'Fachwerkhaus',
      erros: [
        { id: 'sol', x: 258, y: 34, r: 27, txt: 'O sol perdeu os raios.' },
        { id: 'ave', x: 195, y: 22, r: 18, txt: 'Apareceu mais um passarinho.' },
        { id: 'fumaca', x: 99, y: 22, r: 18, txt: 'Falta uma bolinha de fumaça.' },
        { id: 'oculo', x: 150, y: 66, r: 18, txt: 'A janelinha redonda apagou.' },
        { id: 'cruz', x: 150, y: 116, r: 18, txt: 'A janela do meio perdeu a cruz.' },
        { id: 'porta', x: 150, y: 156, r: 19, txt: 'A porta mudou de cor.' },
        { id: 'flores', x: 190, y: 163, r: 18, txt: 'As flores mudaram de cor.' },
        { id: 'estrela', x: 40, y: 87, r: 18, txt: 'A estrela da araucária sumiu.' },
        { id: 'cerca', x: 264, y: 164, r: 18, txt: 'Falta uma ripa na cerca.' },
      ],
      desenhar: (e) => `<rect width="300" height="200" fill="${CEU}"/>
        ${e.sol ? '' : `<path d="M258 7V13M258 55V61M231 34H237M279 34H285M239 15L243 19M273 49L277 53M277 15L273 19M243 49L239 53" stroke="${H}" stroke-width="3.5" stroke-linecap="round"/>`}
        <circle cx="258" cy="34" r="15" fill="${H}" ${tr()}/>
        <path d="M22 46a10 10 0 0 1 8-16a13 13 0 0 1 24-2a10 10 0 0 1 10 18Z" fill="${P}" ${tr(2.5)}/>
        <path d="M226 76q5-7 10 0q5-7 10 0${e.ave ? 'M185 25q5-7 10 0q5-7 10 0' : ''}" fill="none" stroke="${M}" stroke-width="2.5" stroke-linecap="round"/>
        <path d="M0 158Q150 140 300 158V200H0Z" fill="${T2}" ${tr()}/>
        <path d="M140 170Q138 186 126 200H178Q164 186 160 170Z" fill="#F1E4CB" ${tr(2)}/>
        ${araucaria(15, 80, 0.5)}${e.estrela ? '' : estrela(40, 87, 9, H)}
        <rect x="104" y="50" width="14" height="30" fill="${R}" ${tr()}/>
        <circle cx="112" cy="41" r="5" fill="${P}" ${tr(2)}/><circle cx="106" cy="31" r="6" fill="${P}" ${tr(2)}/>${e.fumaca ? '' : `<circle cx="98" cy="20" r="7" fill="${P}" ${tr(2)}/>`}
        <path d="M150 40L222 100H78Z" fill="${P}" ${tr()}/>
        <rect x="90" y="98" width="120" height="72" fill="${P}" ${tr()}/>
        <path d="M90 134H210M130 98V170M170 98V170M90 98L130 134M210 98L170 134M100 84H200" fill="none" ${tr()}/>
        <path d="M70 106L150 36L230 106" fill="none" stroke="${R}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="150" cy="66" r="9" fill="${e.oculo ? AZ : H}" ${tr()}/><path d="M150 57V75M141 66H159" stroke="${M}" stroke-width="1.5"/>
        ${janela(139, 105, 22, H, !e.cruz)}${janela(99, 141, 22, H)}${janela(179, 141, 22, H)}
        <rect x="96" y="163" width="28" height="6" rx="2" fill="${LB}" ${tr(2)}/>${[102, 110, 118].map((x) => `<circle cx="${x}" cy="161" r="3.4" fill="${R}" ${tr(1.5)}/>`).join('')}
        <rect x="176" y="163" width="28" height="6" rx="2" fill="${LB}" ${tr(2)}/>${[182, 190, 198].map((x) => `<circle cx="${x}" cy="161" r="3.4" fill="${e.flores ? H : R}" ${tr(1.5)}/>`).join('')}
        <path d="M138 170V146A12 12 0 0 1 162 146V170Z" fill="${e.porta ? R : T}" ${tr()}/><circle cx="157" cy="158" r="2" fill="${H2}"/>
        <path d="M220 165H296" stroke="${M}" stroke-width="3"/>
        ${[228, 240, 252, 264, 276, 288].map((x) => (e.cerca && x === 264 ? '' : `<path d="M${x - 3.5} 177V156L${x} 151L${x + 3.5} 156V177Z" fill="${P}" ${tr(2)}/>`)).join('')}
        ${pingos([[30, 186], [70, 192], [210, 190], [248, 194]], H2, 2.6)}`,
    },

    /* ---------- 2. A árvore ---------- */
    {
      id: 'arvore', nome: 'A árvore', de: 'Tannenbaum',
      erros: [
        { id: 'ponta', x: 165, y: 18, r: 18, txt: 'A estrela da ponta ficou vermelha.' },
        { id: 'bola1', x: 180, y: 90, r: 17, txt: 'Uma bola mudou de cor.' },
        { id: 'bola2', x: 141, y: 128, r: 17, txt: 'Sumiu uma bola da árvore.' },
        { id: 'fita', x: 100, y: 168, r: 22, txt: 'A fita do presente mudou de cor.' },
        { id: 'laco', x: 228, y: 145, r: 18, txt: 'O presente verde perdeu o laço.' },
        { id: 'pacote', x: 267, y: 176, r: 20, txt: 'Sumiu o presente pequeno.' },
        { id: 'lua', x: 66, y: 46, r: 18, txt: 'A lua sumiu da janela.' },
        { id: 'relogio', x: 252, y: 50, r: 22, txt: 'O ponteiro do relógio virou de lado.' },
        { id: 'tapete', x: 165, y: 192, r: 20, txt: 'O tapete mudou de cor.' },
      ],
      desenhar: (e) => `<rect width="300" height="200" fill="#F3E2C2"/>
        <rect x="-4" y="162" width="308" height="42" fill="${CHAO}" ${tr()}/><path d="M0 178H300M60 162V178M150 178V200M240 162V178" stroke="${M}" stroke-width="1.5" opacity=".45"/>
        <rect x="20" y="28" width="62" height="70" rx="3" fill="${NOITE}" ${tr(4)}/>
        ${e.lua ? '' : `<circle cx="66" cy="46" r="8" fill="${H2}"/>`}${pingos([[34, 44], [40, 80], [68, 82], [30, 70]])}
        <path d="M51 28V98M20 63H82" stroke="${M}" stroke-width="3"/><rect x="14" y="98" width="74" height="7" rx="2" fill="${LB}" ${tr(2.5)}/>
        <path d="M252 67V84" stroke="${M}" stroke-width="2.5"/><circle cx="252" cy="88" r="5" fill="${H}" ${tr(2)}/>
        <circle cx="252" cy="50" r="17" fill="${P}" ${tr(4)}/><path d="M252 36V39M252 61V64M238 50H241M263 50H266" stroke="${M}" stroke-width="2"/>
        <path d="M252 50V40M252 50H${e.relogio ? 243 : 261}" fill="none" stroke="${M}" stroke-width="3" stroke-linecap="round"/><circle cx="252" cy="50" r="2" fill="${R}"/>
        <ellipse cx="165" cy="186" rx="70" ry="10" fill="${e.tapete ? AZ : '#C8372D'}" ${tr()}/><ellipse cx="165" cy="186" rx="57" ry="6" fill="none" stroke="${P}" stroke-width="1.5" stroke-dasharray="4 4"/>
        <rect x="158" y="158" width="14" height="10" fill="#6B4A36" ${tr(2)}/><path d="M148 166H182L178 186H152Z" fill="${R}" ${tr()}/>
        <path d="M165 86L222 160H108Z" fill="${T}" ${tr()}/><path d="M165 50L208 114H122Z" fill="#236A4E" ${tr()}/><path d="M165 22L196 72H134Z" fill="${T2}" ${tr()}/>
        <path d="M143 60Q165 70 188 60M134 100Q165 114 197 98M122 144Q165 158 208 142" fill="none" stroke="${H2}" stroke-width="3" stroke-linecap="round"/>
        ${bola(165, 46, 5, R)}${bola(152, 82, 6, H)}${bola(180, 90, 6, e.bola1 ? AZ : R)}${e.bola2 ? '' : bola(141, 128, 6.5, H)}${bola(167, 122, 6.5, AZ)}${bola(192, 132, 6.5, R)}
        ${estrela(165, 18, 11, e.ponta ? R : H)}
        ${presente(82, 158, 36, 30, R, e.fita ? P : H)}${presente(208, 150, 40, 38, T, P, !e.laco)}<rect x="208" y="165" width="40" height="7" fill="${P}" stroke="${M}" stroke-width="1.5"/>
        ${e.pacote ? '' : presente(254, 168, 26, 20, H, R, false)}`,
    },

    /* ---------- 3. A ceia ---------- */
    {
      id: 'ceia', nome: 'A ceia', de: 'Festtafel',
      erros: [
        { id: 'quadro', x: 50, y: 42, r: 22, txt: 'O coração do quadro virou estrela.' },
        { id: 'bandeira', x: 190, y: 30, r: 18, txt: 'Uma bandeirinha mudou de cor.' },
        { id: 'pote', x: 250, y: 58, r: 18, txt: 'O pote sumiu da prateleira.' },
        { id: 'vela', x: 162, y: 68, r: 17, txt: 'Uma vela apagou.' },
        { id: 'laco', x: 150, y: 116, r: 17, txt: 'A guirlanda perdeu o laço.' },
        { id: 'paes', x: 80, y: 104, r: 17, txt: 'Comeram um pão de mel.' },
        { id: 'caneca', x: 232, y: 104, r: 19, txt: 'A caneca mudou de cor.' },
        { id: 'brezel', x: 274, y: 107, r: 17, txt: 'O Brezel (pão em forma de laço) sumiu.' },
        { id: 'toalha', x: 201, y: 160, r: 17, txt: 'Um coração da toalha virou estrela.' },
      ],
      desenhar: (e) => {
        const cores = [R, T, H, e.bandeira ? AZ : R, T, H, R];
        const bandeiras = [[112, 16], [138, 19.8], [164, 22.1], [190, 23], [216, 22.4], [242, 20.2], [268, 16.6]]
          .map(([x, y], i) => `<path d="M${x - 9} ${y}H${x + 9}L${x} ${y + 16}Z" fill="${cores[i]}" ${tr(2)}/>`).join('');
        let toalha = 'M14 130H286V178';
        for (let x = 286; x > 14; x -= 34) toalha += `Q${x - 17} 192 ${x - 34} 178`;
        return `<rect width="300" height="200" fill="#F6E6C6"/><path d="M0 98H300" stroke="${M}" stroke-width="2" opacity=".3"/>
          <rect x="24" y="18" width="52" height="48" rx="3" fill="${LB}" ${tr()}/><rect x="31" y="25" width="38" height="34" fill="${P}" ${tr(2)}/>
          ${e.quadro ? estrela(50, 42, 11, R) : coracao(50, 42, 0.85, R)}
          <path d="M92 12Q190 34 292 12" fill="none" stroke="${M}" stroke-width="2"/>${bandeiras}
          <rect x="232" y="70" width="62" height="6" rx="2" fill="${LB}" ${tr(2.5)}/><path d="M242 76V86M284 76V86" stroke="${M}" stroke-width="3"/>
          ${e.pote ? '' : `<rect x="241" y="48" width="18" height="22" rx="3" fill="${VIDRO}" ${tr(2.5)}/><rect x="239" y="43" width="22" height="6" rx="2" fill="${R}" ${tr(2)}/>`}
          <path d="M277 42L287 70H267Z" fill="${T}" ${tr(2.5)}/>
          <rect x="-4" y="186" width="308" height="18" fill="${CHAO}" ${tr(2)}/>
          <rect x="30" y="170" width="10" height="26" fill="${LB}" ${tr(2)}/><rect x="260" y="170" width="10" height="26" fill="${LB}" ${tr(2)}/>
          <path d="${toalha}Z" fill="${P}" ${tr()}/><path d="M14 141H286" stroke="${R}" stroke-width="4"/>
          ${[48, 99, 150, 201, 252].map((x) => (e.toalha && x === 201 ? estrela(x, 160, 9.5, R, 0) : coracao(x, 160, 0.72, R, 0))).join('')}
          <rect x="8" y="118" width="284" height="12" rx="3" fill="${P}" ${tr()}/>
          ${[118, 140, 162, 184].map((x) => `<rect x="${x - 4.5}" y="76" width="9" height="32" fill="${R}" ${tr(2.5)}/><path d="M${x} 76V71" stroke="${M}" stroke-width="2"/>${e.vela && x === 162 ? '' : `<path d="M${x} 58Q${x + 7} 68 ${x} 74Q${x - 7} 68 ${x} 58Z" fill="${H}" ${tr(2)}/>`}`).join('')}
          <ellipse cx="150" cy="110" rx="46" ry="10" fill="${T}" ${tr()}/>${pingos([[114, 108], [128, 113], [174, 113], [188, 108]], R, 2.6)}
          ${e.laco ? '' : `<path d="M150 116L137 108V124ZM150 116L163 108V124Z" fill="${H}" ${tr(2)}/><circle cx="150" cy="116" r="3.5" fill="${H}" ${tr(2)}/>`}
          <ellipse cx="62" cy="114" rx="36" ry="7" fill="${P}" ${tr(2.5)}/>
          ${coracao(44, 105, 0.75, LB)}${coracao(62, 103, 0.75, LB)}${e.paes ? '' : coracao(80, 105, 0.75, LB)}
          <path d="M226 86q-4-6 0-12M236 86q-4-6 0-12" fill="none" stroke="${M}" stroke-width="2" stroke-linecap="round" opacity=".5"/>
          <path d="M242 98q13 0 13 8t-13 8" fill="none" ${tr()}/><rect x="218" y="92" width="26" height="26" rx="3" fill="${e.caneca ? R : AZ}" ${tr()}/>
          ${e.brezel ? '' : `<path d="M263 114C258 99 270 93 274 104C278 93 290 99 285 114M266 116L282 101M282 116L266 101" fill="none" stroke="${M}" stroke-width="7" stroke-linecap="round"/><path d="M263 114C258 99 270 93 274 104C278 93 290 99 285 114M266 116L282 101M282 116L266 101" fill="none" stroke="#C98B45" stroke-width="3.5" stroke-linecap="round"/>`}`;
      },
    },

    /* ---------- 4. Os brinquedos ---------- */
    {
      id: 'oficina', nome: 'O duende', de: 'Werkstatt',
      erros: [
        { id: 'enfeite', x: 40, y: 28, r: 20, txt: 'A estrela da parede virou coração.' },
        { id: 'pompom', x: 122, y: 76, r: 18, txt: 'O gorro perdeu o pompom.' },
        { id: 'olho', x: 91, y: 102, r: 17, txt: 'O duende parou de piscar.' },
        { id: 'bola', x: 172, y: 54, r: 19, txt: 'A bola mudou de cor.' },
        { id: 'urso', x: 263, y: 35, r: 17, txt: 'O ursinho perdeu uma orelha.' },
        { id: 'roda', x: 215, y: 118, r: 17, txt: 'O trenzinho perdeu uma roda.' },
        { id: 'presente', x: 256, y: 104, r: 20, txt: 'A fita do presente mudou de cor.' },
        { id: 'bloco', x: 187, y: 161, r: 17, txt: 'Um bloco mudou de cor.' },
        { id: 'martelo', x: 252, y: 180, r: 19, txt: 'O martelo sumiu.' },
      ],
      desenhar: (e) => {
        let duende = Arte._wichtel;
        if (e.pompom) duende = duende.replace('<circle cx="98" cy="42" r="7.5" fill="#FFFAEF"/>', '');
        if (e.olho) duende = duende.replace(/<path d="M66 67 Q70\.5 62\.5 75 67"[^>]*\/>/, '<circle cx="70.5" cy="66.5" r="2.8" fill="#3E2416"/>');
        return `<rect width="300" height="200" fill="${T2}"/><path d="M0 46H300M0 92H300M0 138H300" stroke="#154030" stroke-width="2" opacity=".6"/>
          <rect x="-4" y="170" width="308" height="34" fill="${CHAO}" ${tr()}/>
          ${e.enfeite ? coracao(40, 28, 0.95, R) : estrela(40, 28, 13, H)}${coracao(92, 22, 0.6, R)}
          <rect x="152" y="66" width="142" height="7" rx="2" fill="${LB}" ${tr(2.5)}/><path d="M166 73V84M280 73V84" stroke="${M}" stroke-width="3"/>
          <circle cx="172" cy="54" r="12" fill="${e.bola ? AZ : R}" ${tr()}/><path d="M160.5 54Q172 61 183.5 54" fill="none" stroke="${P}" stroke-width="3"/>
          <rect x="200" y="42" width="28" height="24" fill="${H}" ${tr()}/><path d="M200 44L207 64L214 44L221 64L228 44" fill="none" stroke="${M}" stroke-width="2"/><ellipse cx="214" cy="42" rx="14" ry="4" fill="${P}" ${tr(2.5)}/>
          <circle cx="249" cy="32" r="4.5" fill="${LB}" ${tr(2.5)}/>${e.urso ? '' : `<circle cx="267" cy="32" r="4.5" fill="${LB}" ${tr(2.5)}/>`}
          <circle cx="258" cy="57" r="10" fill="${LB}" ${tr(2.5)}/><circle cx="258" cy="41" r="10" fill="${LB}" ${tr(2.5)}/>
          <circle cx="258" cy="44" r="4" fill="${H2}"/>${pingos([[254, 38], [262, 38], [258, 43]], M, 1.5)}
          <g transform="translate(14 30) scale(1.1)">${duende}</g>
          <rect x="18" y="148" width="116" height="40" fill="${LB}" ${tr()}/><path d="M18 161H134M18 175H134" stroke="${M}" stroke-width="2" opacity=".6"/>${estrela(76, 168, 9, P, 0)}
          <rect x="158" y="131" width="8" height="40" fill="${LB}" ${tr(2.5)}/><rect x="276" y="131" width="8" height="40" fill="${LB}" ${tr(2.5)}/>
          <rect x="150" y="122" width="142" height="9" rx="2" fill="${LB}" ${tr()}/>
          <rect x="165" y="86" width="7" height="12" fill="${M}"/><rect x="180" y="88" width="14" height="12" fill="${R}" ${tr()}/><rect x="160" y="98" width="34" height="18" rx="2" fill="${R}" ${tr()}/>
          <rect x="198" y="102" width="23" height="14" rx="2" fill="${H}" ${tr()}/><path d="M194 111H198" stroke="${M}" stroke-width="3"/>
          ${[[168, 5], [186, 5], [203, 4.5], [215, 4.5]].map(([x, r]) => (e.roda && x === 215 ? '' : `<circle cx="${x}" cy="118" r="${r}" fill="${M}"/><circle cx="${x}" cy="118" r="1.8" fill="${P}"/>`)).join('')}
          ${presente(240, 94, 32, 28, AZ, e.presente ? R : H)}
          <rect x="178" y="152" width="18" height="18" fill="${e.bloco ? AZ : R}" ${tr(2.5)}/><rect x="198" y="152" width="18" height="18" fill="${P}" ${tr(2.5)}/><rect x="188" y="134" width="18" height="18" fill="${H}" ${tr(2.5)}/>
          ${e.martelo ? '' : `<path d="M236 188L262 178" stroke="${M}" stroke-width="8" stroke-linecap="round"/><path d="M236 188L262 178" stroke="#C98B45" stroke-width="4" stroke-linecap="round"/><rect x="258" y="166" width="12" height="22" rx="2" fill="#9A9A9A" ${tr(2.5)} transform="rotate(-20 264 177)"/>`}`;
      },
    },

    /* ---------- 5. A feira ---------- */
    {
      id: 'feira', nome: 'A feira', de: 'Weihnachtsmarkt',
      erros: [
        { id: 'lua', x: 40, y: 30, r: 20, txt: 'A lua cheia virou meia-lua.' },
        { id: 'placa', x: 150, y: 33, r: 20, txt: 'O coração da placa virou estrela.' },
        { id: 'toldo', x: 189, y: 66, r: 18, txt: 'Uma faixa do toldo mudou de cor.' },
        { id: 'enfeite', x: 150, y: 98, r: 17, txt: 'Sumiu um coração pendurado.' },
        { id: 'canecas', x: 94, y: 105, r: 17, txt: 'Sumiu uma caneca do balcão.' },
        { id: 'pote', x: 222, y: 90, r: 17, txt: 'A tampa do pote mudou de cor.' },
        { id: 'guirlanda', x: 150, y: 152, r: 19, txt: 'O laço da guirlanda mudou de cor.' },
        { id: 'pinheiro', x: 26, y: 94, r: 17, txt: 'O pinheiro perdeu a estrela.' },
        { id: 'lanterna', x: 274, y: 72, r: 19, txt: 'A lanterna apagou.' },
        { id: 'barril', x: 272, y: 153, r: 19, txt: 'O barril ganhou mais um aro.' },
      ],
      desenhar: (e) => {
        let toldo = '';
        for (let i = 0; i < 8; i++) {
          const x = 46 + i * 26;
          toldo += `<path d="M${x} 52H${x + 26}V76Q${x + 13} 89 ${x} 76Z" fill="${i % 2 === 0 || (e.toldo && i === 5) ? R : P}" ${tr(2.5)}/>`;
        }
        const pendurados = [118, 150, 182].map((x) => (e.enfeite && x === 150 ? '' : `<path d="M${x} 84V92" stroke="${P}" stroke-width="1.5"/>${coracao(x, 101, 0.8, LB, 1.5, P)}`)).join('');
        return `<rect width="300" height="200" fill="#2B3A55"/>${pingos([[96, 14], [222, 18], [288, 28], [14, 70], [70, 34], [250, 40]])}
          <circle cx="40" cy="30" r="13" fill="${H2}"/>${e.lua ? '<circle cx="47" cy="26" r="11.5" fill="#2B3A55"/>' : ''}
          <rect x="-4" y="170" width="308" height="34" fill="#7A5A44" ${tr()}/><path d="M0 184H300M40 170V184M110 184V200M190 170V184M250 184V200" stroke="${M}" stroke-width="1.5" opacity=".5"/>
          <path d="M26 114L46 148H6Z" fill="${T2}" ${tr(2.5)}/><path d="M26 98L42 128H10Z" fill="${T2}" ${tr(2.5)}/><rect x="22" y="148" width="8" height="24" fill="#6B4A36" ${tr(2)}/>
          ${pingos([[20, 122], [32, 136], [16, 140]], H, 2.4)}${e.pinheiro ? '' : estrela(26, 93, 8, H)}
          <rect x="66" y="78" width="168" height="44" fill="#4A3020"/>
          <rect x="58" y="78" width="8" height="94" fill="${LB}" ${tr(2.5)}/><rect x="234" y="78" width="8" height="94" fill="${LB}" ${tr(2.5)}/>
          ${pendurados}
          <path d="M124 46V52M176 46V52" stroke="${M}" stroke-width="4"/><rect x="112" y="20" width="76" height="26" rx="4" fill="${P}" ${tr()}/>
          ${e.placa ? estrela(150, 33, 9.5, R, 0) : coracao(150, 33, 0.78, R, 0)}${pingos([[126, 33], [174, 33]], T, 3)}
          ${toldo}<rect x="44" y="47" width="212" height="7" rx="2" fill="${M}"/>
          <rect x="52" y="120" width="196" height="52" fill="${LB}" ${tr()}/><path d="M80 122V172M108 122V172M192 122V172M220 122V172" stroke="${M}" stroke-width="2" opacity=".55"/>
          <rect x="48" y="113" width="204" height="9" rx="2" fill="${CHAO}" ${tr()}/>
          ${[78, 94].map((x) => (e.canecas && x === 94 ? '' : `<path d="M${x + 5} 102q7 0 7 4.5t-7 4.5" fill="none" ${tr(2)}/><rect x="${x - 6}" y="99" width="12" height="14" rx="2" fill="${R}" ${tr(2.5)}/>`)).join('')}
          <rect x="212" y="91" width="20" height="22" rx="3" fill="${VIDRO}" ${tr(2.5)}/><rect x="210" y="85" width="24" height="7" rx="2" fill="${e.pote ? H : R}" ${tr(2)}/>${pingos([[218, 104], [226, 100], [224, 108]], LB, 2.4)}
          <circle cx="150" cy="144" r="14" fill="none" stroke="${M}" stroke-width="12"/><circle cx="150" cy="144" r="14" fill="none" stroke="${T2}" stroke-width="7"/>
          <path d="M150 158L139 151V165ZM150 158L161 151V165Z" fill="${e.guirlanda ? H : R}" ${tr(2)}/><circle cx="150" cy="158" r="3" fill="${e.guirlanda ? H : R}" ${tr(2)}/>
          <rect x="272" y="84" width="5" height="88" fill="${M}"/><rect x="264" y="62" width="21" height="24" rx="3" fill="${e.lanterna ? APAG : H}" ${tr()}/><path d="M261 63L274.5 52L288 63Z" fill="${M}"/>
          <rect x="252" y="132" width="40" height="42" rx="9" fill="${LB}" ${tr()}/><path d="M252 142H292M252 164H292${e.barril ? 'M252 153H292' : ''}" stroke="${M}" stroke-width="3"/>`;
      },
    },

    /* ---------- 6. A noite ---------- */
    {
      id: 'noite', nome: 'A noite', de: 'Heilige Nacht',
      erros: [
        { id: 'estrela', x: 150, y: 24, r: 17, txt: 'Sumiu uma estrela do céu.' },
        { id: 'cometa', x: 196, y: 49, r: 18, txt: 'A estrela cadente sumiu.' },
        { id: 'lua', x: 250, y: 36, r: 20, txt: 'A lua virou para o outro lado.' },
        { id: 'cruz', x: 85, y: 22, r: 17, txt: 'A cruz da torre virou estrela.' },
        { id: 'sino', x: 85, y: 85, r: 17, txt: 'A janela da torre apagou.' },
        { id: 'janela', x: 174, y: 138, r: 17, txt: 'Uma janela da casa apagou.' },
        { id: 'chamine', x: 273, y: 86, r: 17, txt: 'A fumaça da chaminé sumiu.' },
        { id: 'porta', x: 260, y: 157, r: 17, txt: 'A porta mudou de cor.' },
        { id: 'pinheiro', x: 128, y: 168, r: 18, txt: 'Sumiu um pinheirinho.' },
      ],
      desenhar: (e) => `<rect width="300" height="200" fill="${NOITE}"/>
        ${pingos([[20, 20], [56, 46], [118, 56], [226, 74], [284, 16], [188, 16], [38, 82], [296, 78], [120, 18]])}
        ${e.estrela ? '' : estrela(150, 24, 7, H2, 0)}${estrela(24, 54, 5, H2, 0)}
        <circle cx="250" cy="36" r="14" fill="${H2}"/><circle cx="${e.lua ? 243 : 257}" cy="32" r="12" fill="${NOITE}"/>
        ${e.cometa ? '' : `<path d="M204 45L180 57" stroke="${H2}" stroke-width="2.5" stroke-linecap="round"/>${estrela(207, 43, 5.5, H2, 0)}`}
        <path d="M0 150Q80 120 160 146T300 138V200H0Z" fill="#154030" ${tr()}/>
        ${araucaria(8, 98, 0.45)}
        <rect x="70" y="64" width="30" height="100" fill="${P}" ${tr()}/><path d="M66 66L85 30L104 66Z" fill="${R}" ${tr()}/>
        ${e.cruz ? estrela(85, 22, 7, H) : `<path d="M85 13V30M79 20H91" stroke="${H}" stroke-width="3.5" stroke-linecap="round"/>`}
        <path d="M79 93V83A6 6 0 0 1 91 83V93Z" fill="${e.sino ? APAG : H}" ${tr(2.5)}/><path d="M78 164V148A7 7 0 0 1 92 148V164Z" fill="${LB}" ${tr(2.5)}/>
        <rect x="100" y="112" width="44" height="52" fill="${P}" ${tr()}/><path d="M96 114L122 92L148 114Z" fill="${R}" ${tr()}/>
        ${[112, 132].map((x) => `<path d="M${x - 5} 146V134A5 5 0 0 1 ${x + 5} 134V146Z" fill="${H}" ${tr(2.5)}/>`).join('')}
        <rect x="160" y="118" width="52" height="48" fill="${P}" ${tr()}/><path d="M186 118V166M160 150H212" stroke="${M}" stroke-width="2.5"/><path d="M154 120L186 92L218 120Z" fill="${R}" ${tr()}/>
        <rect x="166" y="130" width="16" height="16" fill="${e.janela ? APAG : H}" ${tr(2.5)}/><rect x="191" y="130" width="16" height="16" fill="${H}" ${tr(2.5)}/>
        <rect x="269" y="98" width="9" height="18" fill="${LB}" ${tr(2.5)}/>${e.chamine ? '' : `<circle cx="275" cy="90" r="4" fill="#CBD5E8"/><circle cx="270" cy="80" r="5.5" fill="#CBD5E8"/>`}
        <rect x="232" y="124" width="56" height="46" fill="${P}" ${tr()}/><path d="M226 126L260 98L294 126Z" fill="${R}" ${tr()}/>
        <rect x="237" y="136" width="12" height="12" fill="${H}" ${tr(2.5)}/><rect x="271" y="136" width="12" height="12" fill="${H}" ${tr(2.5)}/>
        <path d="M252 170V154A8 8 0 0 1 268 154V170Z" fill="${e.porta ? AZ : T}" ${tr(2.5)}/>
        <path d="M0 178Q150 164 300 178V200H0Z" fill="${T}" ${tr()}/>
        ${e.pinheiro ? '' : `<path d="M128 150L141 182H115Z" fill="${T2}" ${tr(2.5)}/>`}<path d="M222 160L233 188H211Z" fill="${T2}" ${tr(2.5)}/>
        ${pingos([[60, 188], [180, 190], [270, 192]], H2, 2.4)}`,
    },
  ];
})();

/* Sorteia os erros da partida, sem deixar dois deles grudados */
function sortearErros(cena, qtd) {
  const escolhidos = [];
  for (const d of embaralhar(cena.erros)) {
    if (escolhidos.length >= qtd) break;
    if (escolhidos.every((o) => Math.hypot(o.x - d.x, o.y - d.y) >= ERROS_FOLGA)) escolhidos.push(d);
  }
  return escolhidos;
}

/* ================= Telas do Jogo dos Erros ================= */
function telaErros() {
  const dados = Object.assign({ feitas: {} }, Store.get('erros', {}));
  const guardar = () => Store.set('erros', dados);
  const total = () => CENAS_ERROS.reduce((s, c) => s + (dados.feitas[c.id] || 0), 0);
  const livre = (i) => i === 0 || !!dados.feitas[CENAS_ERROS[i - 1].id];
  const proximo = () => { const i = CENAS_ERROS.findIndex((c) => !dados.feitas[c.id]); return i < 0 ? CENAS_ERROS.length - 1 : i; };
  const ir = (tela, a) => transicao(() => { limparTela(); window.scrollTo(0, 0); telas[tela](a); });
  const desenho = (cena, ativos, rotulo) => `<svg class="quadro-svg" viewBox="0 0 300 200" role="img" aria-label="${rotulo}">${cena.desenhar(ativos)}<g class="marcas"></g></svg>`;

  const telas = {
    quadros() {
      const prox = proximo();
      const tudo = CENAS_ERROS.every((c) => dados.feitas[c.id]);
      raiz.innerHTML = `<section class="tela">
        <header class="topo">
          <a class="icone-btn" href="#/" aria-label="Voltar">${Arte.i('voltar')}</a>
          <div style="flex:1;min-width:0"><div class="sub">${de('Fehlersuche')}</div><h1>Jogo dos Erros</h1></div>
          <span class="contador" role="img" aria-label="${total()} de ${CENAS_ERROS.length * 3} corações">${Arte.coracao(20)} ${total()}/${CENAS_ERROS.length * 3}</span>
        </header>
        <div class="cartao claro" style="flex-direction:row;align-items:center;gap:14px">
          ${Arte.lupa(60)}
          <p class="nota"><b>O que fazer:</b> achar os erros escondidos no desenho de baixo. São <b>${CENAS_ERROS.length} quadros</b>, cada vez com mais erros.</p>
        </div>
        <ol class="como-jogar">
          <li>Toque em um quadro para abrir. Aparecem dois desenhos: o de cima está certo, o de baixo tem erros.</li>
          <li>Compare os dois com calma. Achou uma diferença? <b>Toque em cima dela</b>, em qualquer um dos dois desenhos.</li>
          <li>Cada erro achado ganha um círculo vermelho. Ache todos para liberar o próximo quadro.</li>
          <li>Travou? O botão <b>Dica</b> mostra a região de um erro. Toque errado e dica são deslizes: com até 1 deslize você ganha 3 corações.</li>
        </ol>
        <h2 class="secao">Escolha o quadro</h2>
        <div class="quadros">
          ${CENAS_ERROS.map((c, i) => {
            const feita = dados.feitas[c.id], aberta = livre(i);
            const est = feita ? 'feita' : aberta ? 'atual' : 'travada';
            return `<button class="quadro-btn ${est}" data-i="${i}" style="--i:${i}" aria-label="Quadro ${i + 1}, ${c.nome}, ${ERROS_QTD[i]} erros${feita ? `, ${feita} de 3 corações` : aberta ? '' : ', fechado'}" ${aberta ? '' : 'aria-disabled="true"'}>
              <svg viewBox="0 0 300 200" aria-hidden="true">${c.desenhar({})}</svg>
              <span class="quadro-info"><strong>${i + 1}. ${c.nome}</strong>
                <span class="quadro-linha">${feita ? Arte.coracoes(feita, 3, 15) : `<span class="fase-tag">${aberta ? ERROS_QTD[i] + ' erros' : 'fechado'}</span>`}</span></span>
            </button>`;
          }).join('')}
        </div>
        <p class="nota" style="text-align:center">Os erros mudam a cada partida: dá para jogar o mesmo quadro de novo.</p>
        <div class="espaco"></div>
        <button class="btn" id="jogar-quadro">${tudo ? 'Jogar um quadro de surpresa' : `Jogar o quadro ${prox + 1}`}</button>
        ${creditos()}
      </section>`;
      $('#jogar-quadro').onclick = () => ir('jogo', tudo ? Math.floor(Math.random() * CENAS_ERROS.length) : prox);
      $('.quadros').addEventListener('click', (ev) => {
        const b = ev.target.closest('.quadro-btn');
        if (!b) return;
        if (b.classList.contains('travada')) { Som.toque(); return avisar('Termine o quadro anterior primeiro!'); }
        ir('jogo', +b.dataset.i);
      });
    },

    jogo(i) {
      const cena = CENAS_ERROS[i];
      const erros = sortearErros(cena, ERROS_QTD[i]);
      const ativos = Object.fromEntries(erros.map((d) => [d.id, true]));
      const achados = new Set();
      const esperas = [];
      const depois = (f, ms) => esperas.push(setTimeout(f, ms));
      let deslizes = 0, parado = true, pausa = 0;
      const valendo = () => (deslizes <= 1 ? 3 : deslizes <= 3 ? 2 : 1);

      raiz.innerHTML = `<section class="tela erros-tela">
        <header class="topo">
          <button class="icone-btn" id="voltar" aria-label="Voltar para os quadros">${Arte.i('voltar')}</button>
          <div style="flex:1;min-width:0"><div class="sub">${de(cena.de)}</div><h1>${i + 1}. ${cena.nome}</h1></div>
          <button class="icone-btn" id="som" aria-label="Ligar ou desligar o som">${Arte.i(Som.ligado ? 'som' : 'mudo')}</button>
        </header>
        <div class="lab-hud"><span class="erros-pontos" id="err-pontos" role="img"></span><span id="err-cor"></span></div>
        <div class="erros-palco">
          <figure class="quadro"><figcaption>Desenho certo</figcaption><div class="quadro-moldura">${desenho(cena, {}, 'Desenho certo')}</div></figure>
          <figure class="quadro"><figcaption>Desenho com ${erros.length} erros</figcaption><div class="quadro-moldura">${desenho(cena, ativos, `Desenho com ${erros.length} erros`)}</div></figure>
        </div>
        <div class="erros-acoes">
          <p class="o-que-fazer" id="err-msg" aria-live="polite">Toque onde os dois desenhos estão diferentes.</p>
          <button class="btn peq sec" id="dica">Dica</button>
        </div>
      </section>`;

      const quadros = $$('.quadro-svg');
      const marcar = (html, onde = quadros) => onde.forEach((s) => $('.marcas', s).insertAdjacentHTML('beforeend', html));
      const dizer = (txt) => { $('#err-msg').textContent = txt; };
      const atualizar = () => {
        $('#err-pontos').innerHTML = erros.map((_, n) => `<i class="${n < achados.size ? 'on' : ''}"></i>`).join('') + `<b>${achados.size} de ${erros.length}</b>`;
        $('#err-pontos').setAttribute('aria-label', `${achados.size} de ${erros.length} erros achados`);
        $('#err-cor').innerHTML = Arte.coracoes(valendo(), 3, 24);
      };

      function fim() {
        const cor = valendo();
        dados.feitas[cena.id] = Math.max(dados.feitas[cena.id] || 0, cor);
        guardar();
        Som.vitoria();
        Confete.estourar(cor === 3 ? 160 : 80);
        const ultimo = i === CENAS_ERROS.length - 1;
        modal(`<div><h2 class="destaque">Geschafft!</h2><p class="sub">é “conseguiu!” em alemão</p></div>
          <div>${Arte.coracoes(cor, 3, 48)}</div>
          <p>${deslizes === 0 ? `Perfeito: os ${erros.length} erros sem nenhum deslize!` : `Você achou os ${erros.length} erros com ${deslizes} ${deslizes === 1 ? 'deslize' : 'deslizes'}.`}</p>
          <div class="modal-acoes">
            ${ultimo ? `<p class="destaque">Você passou por todos os quadros. Wunderbar! <span class="trad">(Maravilhoso!)</span></p>` : '<button class="btn" id="proximo" data-foco>Próximo quadro</button>'}
            <button class="btn sec peq" id="denovo" style="align-self:center">Jogar de novo com outros erros</button>
            <button class="btn sec peq" id="lista" style="align-self:center">Ver os quadros</button>
          </div>`, (f) => {
          if (!ultimo) $('#proximo', f).onclick = () => ir('jogo', i + 1);
          $('#denovo', f).onclick = () => ir('jogo', i);
          $('#lista', f).onclick = () => ir('quadros');
        }, { fechavel: false });
      }

      function tocar(ev) {
        if (parado) return;
        const svg = ev.currentTarget, area = svg.getBoundingClientRect();
        if (!area.width) return;
        const x = (ev.clientX - area.left) / area.width * 300, y = (ev.clientY - area.top) / area.height * 200;
        const folga = 22 / (area.width / 300);                 // em telas pequenas o dedo cobre mais desenho
        let alvo = null, menor = Infinity, repetido = false;
        for (const d of erros) {
          const dist = Math.hypot(d.x - x, d.y - y);
          if (dist > Math.min(30, Math.max(d.r + 4, folga))) continue;
          if (achados.has(d.id)) { repetido = true; continue; }
          if (dist < menor) { alvo = d; menor = dist; }
        }
        if (alvo) {
          achados.add(alvo.id);
          Som.ok();
          $$('.dica-luz').forEach((n) => n.remove());
          marcar(`<circle class="achado-fundo" cx="${alvo.x}" cy="${alvo.y}" r="${alvo.r}"/><circle class="achado" cx="${alvo.x}" cy="${alvo.y}" r="${alvo.r}"/>`);
          const faltam = erros.length - achados.size;
          dizer(alvo.txt + (faltam ? ` ${faltam === 1 ? 'Falta 1 erro.' : `Faltam ${faltam} erros.`}` : ' Achou todos!'));
          atualizar();
          if (!faltam) { parado = true; depois(fim, 900); }
          return;
        }
        if (repetido) return dizer('Esse erro você já achou. Procure os outros.');
        if (performance.now() < pausa) return;                 // segura quem sai tocando em tudo
        pausa = performance.now() + 500;
        deslizes++;
        Som.erro();
        marcar(`<path class="errou" d="M${(x - 7).toFixed(1)} ${(y - 7).toFixed(1)}l14 14m0-14l-14 14"/>`, [svg]);
        depois(() => { const n = $('.errou', svg); if (n) n.remove(); }, 800);
        dizer('Aí os dois desenhos estão iguais. Compare de novo com calma.');
        atualizar();
      }
      quadros.forEach((s) => s.addEventListener('click', tocar));

      $('#dica').onclick = () => {
        if (parado) return;
        const resto = erros.filter((d) => !achados.has(d.id));
        if (!resto.length) return;
        const d = escolher(resto);
        deslizes++;
        Som.toque();
        $$('.dica-luz').forEach((n) => n.remove());
        const cx = Math.min(254, Math.max(46, d.x + (Math.random() - 0.5) * 34));
        const cy = Math.min(154, Math.max(46, d.y + (Math.random() - 0.5) * 34));
        marcar(`<circle class="dica-luz" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="44"/>`);
        depois(() => $$('.dica-luz').forEach((n) => n.remove()), 3200);
        dizer('Tem um erro dentro do círculo amarelo.');
        atualizar();
      };
      $('#voltar').onclick = () => ir('quadros');
      $('#som').onclick = (ev) => { ev.currentTarget.innerHTML = Arte.i(Som.alternar() ? 'som' : 'mudo'); };

      App.partida = { cena, erros, achados, deslizes: () => deslizes };
      App.limpar = () => { esperas.forEach(clearTimeout); App.partida = null; };
      atualizar();

      modal(`<div><p class="sub">Quadro ${i + 1} de ${CENAS_ERROS.length} · ${de(cena.de)}</p><h2>${cena.nome}</h2></div>
        <p><b>O que fazer:</b> achar os <b>${erros.length} erros</b> do desenho de baixo. Compare com o de cima e toque em cada diferença.</p>
        <p class="nota">Toque errado e dica são deslizes. Com até 1 deslize você ganha 3 corações.</p>
        <div class="modal-acoes"><button class="btn" id="valendo" data-foco>Jogar!</button></div>`,
      (f) => { $('#valendo', f).onclick = () => { fecharModal(); Som.toque(); parado = false; }; }, { fechavel: false });
    },
  };

  telas.quadros();
}
