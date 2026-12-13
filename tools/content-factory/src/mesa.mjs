// mesa.mjs — visual "mesa" da série Ceia sem guerra:
// tela dividida permanente, lado frio (esquerda, Rafael) e lado quente
// (direita, Luísa), com a linha do espelho no meio. Personagens são silhuetas
// estilizadas — claramente desenho, nunca rosto realista gerado por IA.
//
// cena.visual = { tipo: 'mesa', lado: 'esq'|'dir'|'ambos'|'nenhum',
//                 rotulo?: 'TIO JORGE, 61', titulo?: 'até 7 palavras',
//                 lente?: 'rafael'|'luisa', kicker?: 'CEIA SEM GUERRA · EP 1' }
import { BRAND, fitText } from './util.mjs';
import { FONT_SANS, hexA, roundRect } from './draw.mjs';
import { drawObjeto } from './objetos.mjs';

const FRIO = BRAND.rafael;
const QUENTE = BRAND.luisa;
// tamanho das duas figuras em conflito (as do fundo ficam menores)
const ESCALA = 1.35;

function fundoDividido(ctx, W, H) {
  const esq = ctx.createLinearGradient(0, 0, 0, H);
  esq.addColorStop(0, '#0d1826');
  esq.addColorStop(1, '#0b0c10');
  ctx.fillStyle = esq;
  ctx.fillRect(0, 0, W / 2, H);
  const dir = ctx.createLinearGradient(0, 0, 0, H);
  dir.addColorStop(0, '#26170c');
  dir.addColorStop(1, '#0c0b0a');
  ctx.fillStyle = dir;
  ctx.fillRect(W / 2, 0, W / 2, H);
}

function linhaDoEspelho(ctx, W, H) {
  const g = ctx.createLinearGradient(0, H * 0.1, 0, H * 0.66);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(W / 2 - 1.5, H * 0.1, 3, H * 0.56);
}

function luz(ctx, x, y, raio, cor, forca) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, raio);
  g.addColorStop(0, hexA(cor, forca));
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(x - raio, y - raio, raio * 2, raio * 2);
}

/** Busto estilizado: cabeça + ombros, contorno na cor do lado. */
function silhueta(ctx, cx, baseY, escala, cor, aceso) {
  const cab = 62 * escala;
  const ombro = 150 * escala;
  ctx.save();
  if (aceso) luz(ctx, cx, baseY - cab * 2.2, cab * 4.2, cor, 0.30);
  ctx.fillStyle = aceso ? '#1c1f26' : '#121419';
  ctx.strokeStyle = hexA(cor, aceso ? 0.95 : 0.28);
  ctx.lineWidth = aceso ? 5 : 3;
  // ombros
  ctx.beginPath();
  ctx.moveTo(cx - ombro, baseY);
  ctx.bezierCurveTo(cx - ombro, baseY - cab * 1.6, cx - cab * 0.9, baseY - cab * 1.9, cx, baseY - cab * 1.9);
  ctx.bezierCurveTo(cx + cab * 0.9, baseY - cab * 1.9, cx + ombro, baseY - cab * 1.6, cx + ombro, baseY);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // cabeça
  ctx.beginPath();
  ctx.arc(cx, baseY - cab * 2.9, cab, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function mesa(ctx, W, H) {
  const topo = H * 0.50;
  const base = H * 0.60;
  // toalha: metade fria, metade quente
  for (const [x0, x1, cor] of [[0, W / 2, FRIO], [W / 2, W, QUENTE]]) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(Math.max(x0, W * 0.04), topo);
    ctx.lineTo(Math.min(x1, W * 0.96), topo);
    ctx.lineTo(x1 === W ? W * 1.04 : x1, base);
    ctx.lineTo(x0 === 0 ? -W * 0.04 : x0, base);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, topo, 0, base);
    g.addColorStop(0, hexA(cor, 0.55));
    g.addColorStop(1, hexA(cor, 0.22));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }
  // borda da mesa
  ctx.fillStyle = 'rgba(243,239,228,0.18)';
  ctx.fillRect(W * 0.04, topo - 2, W * 0.92, 4);
  // pratos
  ctx.fillStyle = 'rgba(243,239,228,0.75)';
  for (const fx of [0.16, 0.34, 0.66, 0.84]) {
    ctx.beginPath();
    ctx.ellipse(W * fx, topo + (base - topo) * 0.38, W * 0.065, H * 0.012, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // vela no espelho
  const vx = W / 2;
  luz(ctx, vx, topo - H * 0.045, W * 0.22, BRAND.goldSoft, 0.28);
  ctx.fillStyle = '#efe6cf';
  ctx.fillRect(vx - 9, topo - H * 0.04, 18, H * 0.04);
  ctx.fillStyle = BRAND.goldSoft;
  ctx.beginPath();
  ctx.ellipse(vx, topo - H * 0.048, 9, 20, 0, 0, Math.PI * 2);
  ctx.fill();
}

function chip(ctx, texto, cx, cy, cor, tamanho) {
  ctx.save();
  ctx.font = `700 ${tamanho}px ${FONT_SANS}`;
  const w = ctx.measureText(texto).width + tamanho * 1.8;
  const h = tamanho * 2.2;
  roundRect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2);
  ctx.fillStyle = hexA(cor, 0.9);
  ctx.fill();
  ctx.fillStyle = BRAND.text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(texto, cx, cy + 1);
  ctx.restore();
}

export function drawMesa(ctx, W, H, cena) {
  const v = cena.visual;
  const lado = v.lado ?? 'nenhum';
  fundoDividido(ctx, W, H);
  linhaDoEspelho(ctx, W, H);

  const baseY = H * 0.50;
  const xEsq = W * 0.27;
  const xDir = W * 0.73;
  // família ao fundo, apagada: dá a ideia de mesa cheia sem roubar a cena
  silhueta(ctx, W * 0.08, baseY, 0.62, FRIO, false);
  silhueta(ctx, W * 0.92, baseY, 0.62, QUENTE, false);

  if (v.lente) {
    // lente: medalhão da persona no lado dela
    const r = v.lente === 'rafael';
    const cx = r ? xEsq : xDir;
    const cor = r ? FRIO : QUENTE;
    luz(ctx, cx, baseY - H * 0.12, W * 0.42, cor, 0.35);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, baseY - H * 0.115, W * 0.15, 0, Math.PI * 2);
    ctx.fillStyle = '#15171d';
    ctx.fill();
    ctx.lineWidth = 8;
    ctx.strokeStyle = cor;
    ctx.stroke();
    ctx.font = `700 ${Math.round(W * 0.15)}px ${FONT_SANS}`;
    ctx.fillStyle = BRAND.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(r ? 'R' : 'L', cx, baseY - H * 0.112);
    ctx.restore();
    silhueta(ctx, r ? xDir : xEsq, baseY, ESCALA, r ? QUENTE : FRIO, false);
    chip(ctx, r ? 'LENTE DO RAFAEL · HISTÓRIA' : 'LENTE DA LUÍSA · O CONCRETO', W / 2, H * 0.635, cor, Math.round(W * 0.03));
  } else {
    silhueta(ctx, xEsq, baseY, ESCALA, FRIO, lado === 'esq' || lado === 'ambos');
    silhueta(ctx, xDir, baseY, ESCALA, QUENTE, lado === 'dir' || lado === 'ambos');
    if (v.rotulo && (lado === 'esq' || lado === 'dir')) {
      chip(ctx, v.rotulo.toUpperCase(), lado === 'esq' ? xEsq : xDir, H * 0.635, lado === 'esq' ? FRIO : QUENTE, Math.round(W * 0.03));
    }
  }
  mesa(ctx, W, H);
  // o objeto da história, na frente da mesa e acima da legenda: é o que diferencia uma peça da outra
  if (v.objeto) drawObjeto(ctx, v.objeto, W / 2, H * 0.716, H * 0.11);

  // topo: série e frase curta (a palavra é falada; na tela, só o essencial)
  if (v.kicker) {
    ctx.save();
    ctx.font = `600 ${Math.round(W * 0.026)}px ${FONT_SANS}`;
    ctx.fillStyle = hexA(BRAND.text, 0.7);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(v.kicker.toUpperCase().split('').join(' '), W / 2, H * 0.07);
    ctx.restore();
  }
  if (v.titulo) {
    const fit = fitText(ctx, v.titulo, {
      fontTemplate: `bold {size}px ${FONT_SANS}`,
      maxWidth: W * 0.84, maxLines: 3, min: 44, max: Math.round(W * 0.085),
    });
    const lh = fit.size * 1.18;
    ctx.save();
    ctx.font = `bold ${fit.size}px ${FONT_SANS}`;
    ctx.fillStyle = BRAND.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const y0 = H * 0.19 - ((fit.lines.length - 1) * lh) / 2;
    fit.lines.forEach((l, i) => ctx.fillText(l, W / 2, y0 + i * lh));
    ctx.restore();
  }
}
