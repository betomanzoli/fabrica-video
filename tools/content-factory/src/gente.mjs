// gente.mjs — cena com personagens de rosto (28/12/2026), no lugar das silhuetas da mesa: recorte de papel com
// traço de tinta. Entra quando cena.visual.gente existe (tipo segue 'mesa'):
//   gente: { esq: <aparencia>, dir: <aparencia> }   plano?: 'rosto' | 'dupla' | 'objeto' | 'porta'
//   aparencia: { pele, cabelo, corte: 'curto'|'curto-f'|'calvo'|'longo'|'coque'|'cacheado', roupa, idade?, barba?: 'bigode'|'cheia',
//                oculos?: true, chapeu?: 'capacete'|'palha', brinco?: true, mulher?: true }
//   gente.fala: aparência de quem fala fora do par (terceiro personagem), com plano 'rosto'
// Sem plano: 'rosto' quando lado é esq/dir; 'porta' se pedido; senão 'dupla'.
import { fitText } from './util.mjs';
import { FONT_SANS, roundRect } from './draw.mjs';
import { drawObjeto } from './objetos.mjs';

const TINTA = '#17130f';
const PAPEL = { esq: '#7fa9c9', dir: '#e6a65a', meio: '#ead9b8' };
const CHAO = '#1b1612';

const traco = (c, w, cor = TINTA) => { c.strokeStyle = cor; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke(); };
const forma = (c, cor, w, fn) => { c.beginPath(); fn(c); c.fillStyle = cor; c.fill(); if (w) traco(c, w); };
const linha = (c, w, fn, cor) => { c.beginPath(); fn(c); traco(c, w, cor); };

/** Talhos de sombra, como goiva na madeira. */
function talhos(c, x, y, n, dx, dy, comp, w = 6) {
  for (let i = 0; i < n; i++) linha(c, w - i * 0.5, (k) => { k.moveTo(x + i * dx, y + i * dy); k.lineTo(x + i * dx - comp * 0.45, y + i * dy + comp); });
}

/** Busto de frente em 3/4, olhando para +x. (0,0) = base do pescoço; altura ~ 620. */
export function busto(c, a, { fala = false } = {}) {
  const velho = (a.idade || 30) >= 50;
  // cabelo de trás
  if (a.corte === 'longo') forma(c, a.cabelo, 9, (k) => { k.moveTo(-165, -330); k.bezierCurveTo(-250, -160, -220, 60, -150, 110); k.lineTo(160, 110); k.bezierCurveTo(210, 40, 215, -170, 160, -330); k.closePath(); });
  if (a.corte === 'curto-f') forma(c, a.cabelo, 9, (k) => { k.moveTo(-165, -400); k.bezierCurveTo(-232, -300, -218, -170, -170, -140); k.lineTo(150, -140); k.bezierCurveTo(206, -180, 210, -300, 165, -400); k.closePath(); });
  if (a.corte === 'coque') forma(c, a.cabelo, 9, (k) => { k.arc(-60, -520, 78, 0, 7); });
  // ombros e roupa
  forma(c, a.roupa, 10, (k) => { k.moveTo(-400, 420); k.bezierCurveTo(-400, 120, -300, 40, -110, 10); k.lineTo(110, 10); k.bezierCurveTo(300, 40, 400, 120, 400, 420); k.closePath(); });
  talhos(c, -330, 150, 6, 22, 34, 60, 8);
  // pescoço
  forma(c, a.pele, 9, (k) => { k.moveTo(-85, -120); k.lineTo(-95, 20); k.quadraticCurveTo(0, 105, 95, 20); k.lineTo(85, -120); k.closePath(); });
  talhos(c, -58, -60, 4, 26, 6, 48, 6);
  // gola
  forma(c, a.roupa, 9, (k) => { k.moveTo(-120, 0); k.lineTo(-10, 118); k.lineTo(-80, 150); k.lineTo(-165, 30); k.closePath(); });
  forma(c, a.roupa, 9, (k) => { k.moveTo(120, 0); k.lineTo(10, 118); k.lineTo(80, 150); k.lineTo(165, 30); k.closePath(); });
  // orelha de trás e cabeça
  forma(c, a.pele, 8, (k) => { k.ellipse(-168, -275, 34, 52, -0.15, 0, 7); });
  linha(c, 5, (k) => { k.arc(-166, -275, 17, 0.6, 4.2); });
  if (a.brinco) forma(c, '#e8c25a', 4, (k) => { k.arc(-172, -212, 12, 0, 7); });
  forma(c, a.pele, 10, (k) => { k.moveTo(-160, -380); k.bezierCurveTo(-160, -530, 160, -530, 168, -380); k.bezierCurveTo(176, -250, 160, -160, 92, -92); k.quadraticCurveTo(20, -44, -52, -88); k.bezierCurveTo(-130, -145, -160, -230, -160, -380); k.closePath(); });
  if (!a.mulher) talhos(c, -128, -230, 5, 17, 24, 36, 6);
  // cabelo da frente
  if (a.corte === 'calvo') { forma(c, a.cabelo, 8, (k) => { k.moveTo(-162, -400); k.bezierCurveTo(-196, -350, -186, -300, -160, -290); k.quadraticCurveTo(-138, -340, -142, -410); k.closePath(); }); }
  else if (a.corte === 'cacheado') { for (const [x, y, r] of [[-150, -400, 58], [-128, -470, 64], [-58, -512, 68], [26, -520, 68], [106, -488, 62], [152, -428, 50]]) forma(c, a.cabelo, 7, (k) => { k.arc(x, y, r, 0, 7); }); }
  else forma(c, a.cabelo, 9, (k) => { k.moveTo(-172, -310); k.bezierCurveTo(-215, -560, 160, -610, 180, -390); k.quadraticCurveTo(130, -440, 60, -446); k.quadraticCurveTo(-60, -440, -128, -400); k.quadraticCurveTo(-140, -360, -146, -300); k.closePath(); });
  // olhos e sobrancelhas
  for (const [x, s] of [[-32, 1], [98, 0.9]]) {
    forma(c, '#fbf6ea', 6, (k) => { k.ellipse(x, -302, 33 * s, 20, 0, 0, 7); });
    forma(c, TINTA, 0, (k) => { k.arc(x + 9, -301, 13, 0, 7); });
    forma(c, '#fff', 0, (k) => { k.arc(x + 13, -306, 4, 0, 7); });
    linha(c, velho ? 17 : 14, (k) => { k.moveTo(x - 42 * s, -346 + (fala ? 4 : 0)); k.quadraticCurveTo(x, -372, x + 40 * s, -350); }, velho ? a.cabelo : TINTA);
    if (velho) { linha(c, 5, (k) => { k.moveTo(x - 26 * s, -270); k.quadraticCurveTo(x, -258, x + 26 * s, -270); }); }
  }
  if (a.mulher) for (const [x, s] of [[-32, 1], [98, 0.9]]) { linha(c, 9, (k) => { k.moveTo(x - 36 * s, -304); k.quadraticCurveTo(x, -336, x + 36 * s, -306); }); for (const d of [-44, -34]) linha(c, 5, (k) => { k.moveTo(x + (d + 10) * s, -314); k.lineTo(x + d * s, -328); }); }
  if (velho) { linha(c, 5, (k) => { k.moveTo(-60, -410); k.quadraticCurveTo(30, -424, 110, -408); }); linha(c, 5, (k) => { k.moveTo(-44, -388); k.quadraticCurveTo(30, -400, 96, -388); }); linha(c, 6, (k) => { k.moveTo(-28, -212); k.quadraticCurveTo(-52, -180, -46, -150); }); linha(c, 6, (k) => { k.moveTo(116, -212); k.quadraticCurveTo(134, -184, 122, -154); }); }
  // nariz
  linha(c, 8, (k) => { k.moveTo(44, -300); k.quadraticCurveTo(66, -250, 70, -222); k.quadraticCurveTo(52, -200, 22, -212); });
  // barba
  if (a.barba === 'cheia') forma(c, a.cabelo, 8, (k) => { k.moveTo(-152, -270); k.bezierCurveTo(-120, -190, -60, -190, -20, -190); k.lineTo(80, -190); k.bezierCurveTo(130, -190, 150, -210, 164, -262); k.bezierCurveTo(166, -140, 110, -60, 24, -36); k.bezierCurveTo(-90, -60, -150, -140, -152, -270); k.closePath(); });
  // boca
  if (a.mulher) forma(c, '#b4473f', 6, (k) => { k.moveTo(-20, -146); k.quadraticCurveTo(18, -176, 38, -162); k.quadraticCurveTo(58, -176, 94, -146); k.quadraticCurveTo(38, fala ? -84 : -112, -20, -146); k.closePath(); });
  if (fala) { forma(c, '#5a1d18', 7, (k) => { k.moveTo(-14, -146); k.quadraticCurveTo(38, -164, 88, -146); k.quadraticCurveTo(38, -98, -14, -146); k.closePath(); }); forma(c, '#fbf6ea', 0, (k) => { k.moveTo(2, -147); k.quadraticCurveTo(38, -156, 74, -147); k.lineTo(68, -138); k.lineTo(8, -138); k.closePath(); }); }
  else linha(c, 9, (k) => { k.moveTo(-10, -140); k.quadraticCurveTo(38, -128, 84, -144); });
  if (a.barba === 'bigode') forma(c, a.cabelo, 7, (k) => { k.moveTo(-34, -152); k.quadraticCurveTo(8, -206, 40, -188); k.quadraticCurveTo(76, -206, 108, -152); k.quadraticCurveTo(70, -166, 38, -164); k.quadraticCurveTo(4, -166, -34, -152); k.closePath(); });
  if (a.oculos) { for (const [x, w] of [[-32, 58], [98, 52]]) { c.beginPath(); c.roundRect(x - w, -338, w * 2, 74, 26); traco(c, 9); } linha(c, 9, (k) => { k.moveTo(26, -306); k.lineTo(46, -306); }); linha(c, 8, (k) => { k.moveTo(-90, -312); k.lineTo(-160, -300); }); }
  if (a.chapeu === 'palha') {
    forma(c, '#e3c47c', 10, (k) => { k.moveTo(-150, -420); k.bezierCurveTo(-150, -640, 160, -640, 160, -420); k.closePath(); });
    forma(c, '#8a4b2f', 7, (k) => { k.rect(-151, -462, 312, 40); });
    forma(c, '#e3c47c', 10, (k) => { k.ellipse(4, -408, 290, 36, -0.02, 0, 7); });
    talhos(c, -110, -560, 5, 18, 8, 44, 6);
  }
  if (a.chapeu === 'capacete') {
    forma(c, '#f0b429', 10, (k) => { k.moveTo(-190, -402); k.bezierCurveTo(-190, -640, 190, -650, 196, -402); k.closePath(); });
    forma(c, '#f0b429', 10, (k) => { k.roundRect(-205, -424, 470, 40, 18); });
    linha(c, 9, (k) => { k.moveTo(-34, -588); k.quadraticCurveTo(-52, -500, -46, -426); }); linha(c, 9, (k) => { k.moveTo(46, -590); k.quadraticCurveTo(66, -500, 60, -426); });
    talhos(c, -140, -520, 4, 20, 14, 44, 7);
  }
}

function figura(ctx, x, y, esc, espelhar, a, op) { ctx.save(); ctx.translate(x, y); ctx.scale(espelhar ? -esc : esc, esc); busto(ctx, a, op); ctx.restore(); }

function raios(ctx, W, H, cor, cx, cy) {
  ctx.save(); ctx.globalAlpha = 0.16; ctx.fillStyle = cor;
  for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * H * 1.3, cy + Math.sin(a) * H * 1.3); ctx.lineTo(cx + Math.cos(a + 0.17) * H * 1.3, cy + Math.sin(a + 0.17) * H * 1.3); ctx.closePath(); ctx.fill(); }
  ctx.restore();
}

function tampo(ctx, W, H, y) {
  ctx.fillStyle = CHAO; ctx.fillRect(0, y, W, H - y); ctx.fillStyle = TINTA; ctx.fillRect(0, y - 7, W, 14);
  ctx.save(); ctx.globalAlpha = 0.25; for (let i = 0; i < 26; i++) { ctx.fillStyle = '#6b4a2c'; ctx.fillRect(((i * 397) % W), y + 24 + ((i * 53) % Math.round(H * 0.035)), 60 + (i * 31) % 120, 5); } ctx.restore();
}

function etiqueta(ctx, texto, cx, cy, W, fundo) {
  ctx.save(); let t = Math.round(W * 0.04); do { ctx.font = `700 ${t}px ${FONT_SANS}`; t -= 1; } while (ctx.measureText(texto).width > W * 0.76);
  const w = ctx.measureText(texto).width + 64; const h = 84; const x = Math.min(Math.max(cx, w / 2 + W * 0.06), W - w / 2 - W * 0.06);
  roundRect(ctx, x - w / 2, cy - h / 2, w, h, 10); ctx.fillStyle = fundo; ctx.fill(); traco(ctx, 7);
  ctx.fillStyle = TINTA; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(texto, x, cy + 2); ctx.restore();
}

function frase(ctx, texto, W, y, cor) {
  const fit = fitText(ctx, texto, { fontTemplate: `bold {size}px ${FONT_SANS}`, maxWidth: W * 0.82, maxLines: 3, min: 48, max: Math.round(W * 0.095) });
  ctx.save(); ctx.font = `bold ${fit.size}px ${FONT_SANS}`; ctx.fillStyle = cor; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; fit.lines.forEach((l, i) => ctx.fillText(l, W / 2, y + i * fit.size * 1.18)); ctx.restore();
}

/** Objeto da história num disco de papel claro. */
function medalha(ctx, objeto, x, y, raio) {
  forma(ctx, '#f6efe0', 10, (k) => k.arc(x, y, raio, 0, 7));
  drawObjeto(ctx, objeto, x, y, raio * 1.15);
}

export function drawGente(ctx, W, H, cena) {
  const v = cena.visual; const g = v.gente; const lado = v.lado ?? 'nenhum'; const y = H * 0.70;
  const plano = v.plano || (lado === 'esq' || lado === 'dir' ? 'rosto' : v.lente === 'rafael' && v.objeto ? 'objeto' : 'dupla');
  const e = W / 1080;
  if (plano === 'rosto') {
    const esq = lado !== 'dir'; const papel = lado === 'esq' || lado === 'dir' ? lado : 'meio';
    ctx.fillStyle = PAPEL[papel]; ctx.fillRect(0, 0, W, H); raios(ctx, W, H, '#fff', W / 2, H * 0.4);
    figura(ctx, W * (esq ? 0.47 : 0.53), H * 0.525, 1.32 * e, !esq, g.fala || g[lado], { fala: true });
    tampo(ctx, W, H, y);
    if (v.rotulo) etiqueta(ctx, v.rotulo, W / 2, y, W, '#f6efe0');
  } else if (plano === 'objeto') {
    const cy = H * (v.titulo ? 0.45 : 0.37); // com título, é o fecho: fundo escuro e objeto mais baixo
    ctx.fillStyle = v.titulo ? '#24405c' : PAPEL[v.lente === 'luisa' ? 'dir' : 'esq']; ctx.fillRect(0, 0, W, H); raios(ctx, W, H, '#fff', W / 2, cy);
    medalha(ctx, v.objeto, W / 2, cy, W * (v.titulo ? 0.31 : 0.36)); tampo(ctx, W, H, y);
    if (v.lente) etiqueta(ctx, v.lente === 'rafael' ? 'Rafael · a história' : 'Luísa · o concreto', W / 2, y, W, '#f6efe0');
  } else if (plano === 'porta') {
    ctx.fillStyle = '#24405c'; ctx.fillRect(0, 0, W, H); tampo(ctx, W, H, y);
    const px = W * 0.31; const pw = W * 0.38; const py = H * 0.33;
    ctx.fillStyle = '#f7d98a'; ctx.beginPath(); ctx.moveTo(px, y + 7); ctx.lineTo(px + pw * 0.55, y + 7); ctx.lineTo(px + pw * 0.2, H * 0.75); ctx.lineTo(px - pw * 0.75, H * 0.75); ctx.closePath(); ctx.fill();
    ctx.fillRect(px, py, pw, y - py); ctx.beginPath(); ctx.rect(px, py, pw, y - py); traco(ctx, 16);
    forma(ctx, '#a5552b', 10, (k) => { k.moveTo(px + pw, py); k.lineTo(px + pw * 0.5, py + H * 0.02); k.lineTo(px + pw * 0.5, y + H * 0.018); k.lineTo(px + pw, y); k.closePath(); });
    for (const f of [0.1, 0.55]) forma(ctx, '#8c4522', 7, (k) => { const alt = (y - py) * 0.34; k.moveTo(px + pw * 0.93, py + (y - py) * f + 8); k.lineTo(px + pw * 0.58, py + (y - py) * f + 22); k.lineTo(px + pw * 0.58, py + (y - py) * f + alt + 14); k.lineTo(px + pw * 0.93, py + (y - py) * f + alt); k.closePath(); });
    forma(ctx, '#f0b429', 6, (k) => { k.arc(px + pw * 0.56, py + (y - py) * 0.5, 13, 0, 7); });
  } else {
    ctx.fillStyle = PAPEL.esq; ctx.fillRect(0, 0, W / 2, H); ctx.fillStyle = PAPEL.dir; ctx.fillRect(W / 2, 0, W / 2, H); ctx.fillStyle = '#f6efe0'; ctx.fillRect(W / 2 - 5, 0, 10, y);
    const falando = lado === 'ambos';
    figura(ctx, W * 0.245, H * 0.575, 0.72 * e, false, g.esq, { fala: falando }); figura(ctx, W * 0.755, H * 0.575, 0.72 * e, true, g.dir, { fala: falando });
    tampo(ctx, W, H, y);
    if (v.lente) etiqueta(ctx, v.lente === 'rafael' ? 'Rafael · a história' : 'Luísa · o concreto', W / 2, y, W, v.lente === 'rafael' ? PAPEL.esq : PAPEL.dir);
    else if (v.rotulo) etiqueta(ctx, v.rotulo, W / 2, y, W, '#f6efe0');
    if (v.objeto) medalha(ctx, v.objeto, W / 2, H * (v.titulo ? 0.3 : 0.225), W * (v.titulo ? 0.135 : 0.17));
  }
  if (v.titulo) frase(ctx, v.titulo, W, plano === 'porta' || plano === 'objeto' ? H * 0.14 : H * 0.1, plano === 'porta' || plano === 'objeto' ? '#f6efe0' : TINTA);
}
