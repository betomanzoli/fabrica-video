// draw.mjs — primitivas de desenho compartilhadas (fundo, ruído, marca d'água,
// layouts de slide) usando @napi-rs/canvas com fontes do sistema Windows.
import { createCanvas, loadImage, GlobalFonts } from '@napi-rs/canvas';
import { fileURLToPath } from 'node:url';
import { BRAND, fitText } from './util.mjs';

// Cópia pública: no runner Linux não existem Segoe UI nem Georgia e o canvas não
// desenha texto nenhum. Registra fontes livres (listas em FONTE_SANS / FONTE_SERIF,
// separadas por ":") com esses mesmos nomes; no Windows nada muda.
for (const [alias, env] of [['Segoe UI', 'FONTE_SANS'], ['Georgia', 'FONTE_SERIF']]) {
  if (GlobalFonts.has(alias)) continue;
  for (const arq of (process.env[env] || '').split(':').filter(Boolean)) GlobalFonts.registerFromPath(arq, alias);
}

export { createCanvas, loadImage };

export const FONT_SANS = '"Segoe UI"';
export const FONT_SERIF = 'Georgia';

/** Cor da persona pela voz da cena. */
export function personaColor(voz) {
  if (voz === 'rafael') return BRAND.rafael;
  if (voz === 'luisa') return BRAND.luisa;
  return BRAND.gold;
}

/** hex "#RRGGBB" -> "rgba(r,g,b,a)". */
export function hexA(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/** PRNG determinístico (mesmo ruído a cada render). */
function mulberry32(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawNoise(ctx, W, H) {
  const rand = mulberry32(0xE5FE);
  const count = Math.floor((W * H) / 260);
  for (let i = 0; i < count; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const a = 0.012 + rand() * 0.035;
    ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`;
    ctx.fillRect(x, y, 1.5, 1.5);
  }
}

function drawCover(ctx, img, W, H) {
  const scale = Math.max(W / img.width, H / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
}

/**
 * Fundo padrão: gradiente escuro + glow sutil + ruído. Se `photo` (Image) vier,
 * usa como fundo com overlay escuro ~70%.
 */
export function drawBackground(ctx, W, H, { photo = null, glowColor = BRAND.gold } = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, BRAND.bgTop);
  g.addColorStop(1, BRAND.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  if (photo) {
    drawCover(ctx, photo, W, H);
    ctx.fillStyle = 'rgba(10,10,14,0.62)';
    ctx.fillRect(0, 0, W, H);
    const vg = ctx.createLinearGradient(0, 0, 0, H);
    vg.addColorStop(0, 'rgba(11,11,16,0.30)');
    vg.addColorStop(1, 'rgba(11,11,16,0.65)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);
  } else {
    const r = ctx.createRadialGradient(W * 0.22, H * 0.12, 0, W * 0.22, H * 0.12, Math.max(W, H) * 0.85);
    r.addColorStop(0, hexA(glowColor, 0.10));
    r.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = r;
    ctx.fillRect(0, 0, W, H);
  }
  drawNoise(ctx, W, H);
}

/** Marca d'água "ESPELHO INVERTIDO" no rodapé direito. */
export function drawWatermark(ctx, W, H, { size = Math.round(H * 0.022) } = {}) {
  ctx.save();
  ctx.font = `600 ${size}px ${FONT_SANS}`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = hexA('#BEB8A7', 0.55);
  const texto = BRAND.wordmark.toUpperCase().split('').join('  ');
  const margemX = W - H * 0.05;
  // em vídeo vertical o zoom de 10% empurrava a marca para fora do quadro (visto em 11/12/2026)
  const baseY = H - H * (H > W * 1.6 ? 0.075 : 0.04);
  ctx.fillText(texto, margemX, baseY);

  // Selo (losango dourado) ao lado do nome: assinatura visual que identifica
  // o canal em qualquer rede, mesmo fora do contexto original.
  if (seloCache) {
    const larguraTexto = ctx.measureText(texto).width;
    const lado = size * 2.6;
    const escala = Math.min(lado / seloCache.width, lado / seloCache.height);
    const w = seloCache.width * escala;
    const h = seloCache.height * escala;
    ctx.globalAlpha = 0.9;
    ctx.drawImage(seloCache, margemX - larguraTexto - w - size * 0.9, baseY - h * 0.8, w, h);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

// fileURLToPath: o loadImage do @napi-rs/canvas espera caminho de arquivo, não
// um objeto URL — passar URL falhava silenciosamente e o selo sumia.
const SELO_PATH = fileURLToPath(new URL('../../../public/brand/cristal-escuro.png', import.meta.url));
let seloCache = null;
let seloTentado = false;

/** Carrega o selo uma única vez (silencioso se o arquivo não existir). */
export async function carregarSelo() {
  if (seloTentado) return seloCache;
  seloTentado = true;
  try {
    seloCache = await loadImage(SELO_PATH);
  } catch (e) {
    console.warn(`[draw] selo nao carregado (${SELO_PATH}): ${e.message}`);
    seloCache = null;
  }
  return seloCache;
}

export function goldRule(ctx, cx, y, width) {
  const g = ctx.createLinearGradient(cx - width / 2, 0, cx + width / 2, 0);
  g.addColorStop(0, hexA(BRAND.gold, 0));
  g.addColorStop(0.5, BRAND.gold);
  g.addColorStop(1, hexA(BRAND.gold, 0));
  ctx.fillStyle = g;
  ctx.fillRect(cx - width / 2, y, width, 3);
}

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLines(ctx, lines, cx, startY, lineHeight, align = 'center') {
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => ctx.fillText(line, cx, startY + i * lineHeight));
}

/**
 * Renderiza o conteúdo de um slide de cena (card | quote | persona | capitulo)
 * num canvas W x H já com fundo desenhado. `anchorY` é o centro vertical do
 * bloco de texto (fração de H) — o render deixa espaço embaixo para legendas.
 */
export function drawSlideContent(ctx, W, H, cena, { anchorY = 0.45 } = {}) {
  const visual = cena.visual;
  const margin = Math.round(W * 0.09);
  const maxWidth = W - margin * 2;
  const base = Math.min(W, H); // escala tipográfica
  const centerY = H * anchorY;
  ctx.save();

  if (visual.tipo === 'card') {
    const fit = fitText(ctx, visual.titulo, {
      fontTemplate: `bold {size}px ${FONT_SANS}`,
      maxWidth, maxLines: 3, min: 36, max: Math.round(base * 0.085),
    });
    const lh = fit.size * 1.22;
    const blockH = fit.lines.length * lh;
    goldRule(ctx, W / 2, centerY - blockH / 2 - fit.size * 0.75, Math.round(W * 0.12));
    ctx.font = `bold ${fit.size}px ${FONT_SANS}`;
    ctx.fillStyle = BRAND.text;
    drawLines(ctx, fit.lines, W / 2, centerY - blockH / 2 + lh / 2, lh);
    if (visual.subtitulo) {
      const subSize = Math.round(fit.size * 0.44);
      const sub = fitText(ctx, visual.subtitulo, {
        fontTemplate: `{size}px ${FONT_SANS}`,
        maxWidth, maxLines: 2, min: 24, max: subSize,
      });
      ctx.font = `${sub.size}px ${FONT_SANS}`;
      ctx.fillStyle = BRAND.subtext;
      drawLines(ctx, sub.lines, W / 2, centerY + blockH / 2 + sub.size * 1.4, sub.size * 1.3);
    }
  } else if (visual.tipo === 'quote') {
    const fit = fitText(ctx, visual.titulo, {
      fontTemplate: `italic {size}px ${FONT_SERIF}`,
      maxWidth: maxWidth * 0.92, maxLines: 4, min: 34, max: Math.round(base * 0.075),
    });
    const lh = fit.size * 1.3;
    const blockH = fit.lines.length * lh;
    // aspas douradas gigantes
    ctx.font = `bold ${Math.round(base * 0.18)}px ${FONT_SERIF}`;
    ctx.fillStyle = hexA(BRAND.gold, 0.85);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('“', W / 2, centerY - blockH / 2 - fit.size * 1.0);
    ctx.font = `italic ${fit.size}px ${FONT_SERIF}`;
    ctx.fillStyle = BRAND.text;
    drawLines(ctx, fit.lines, W / 2, centerY - blockH / 2 + lh / 2, lh);
    if (visual.subtitulo) {
      const subSize = Math.round(fit.size * 0.42);
      ctx.font = `${subSize}px ${FONT_SANS}`;
      ctx.fillStyle = BRAND.gold;
      ctx.fillText(`— ${visual.subtitulo}`, W / 2, centerY + blockH / 2 + subSize * 1.8);
    }
  } else if (visual.tipo === 'persona') {
    const cor = personaColor(cena.voz);
    // Conversa: Rafael ancora à ESQUERDA, Luísa à DIREITA. A troca de lado a
    // cada turno faz o espectador sentir o vaivém do diálogo, em vez de ver
    // uma sequência de slides iguais.
    const luisa = cena.voz === 'luisa';
    ctx.fillStyle = cor;
    if (luisa) ctx.fillRect(W - Math.round(W * 0.012), 0, Math.round(W * 0.012), H);
    else ctx.fillRect(0, 0, Math.round(W * 0.012), H);

    const glow = luisa
      ? ctx.createLinearGradient(W, 0, W * 0.45, 0)
      : ctx.createLinearGradient(0, 0, W * 0.55, 0);
    glow.addColorStop(0, hexA(cor, 0.22));
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(luisa ? W * 0.45 : 0, 0, W * 0.55, H);

    // Texto ancora do lado da persona: Rafael à esquerda, Luísa à direita.
    const x = luisa ? W - margin : margin;
    const alinhamento = luisa ? 'right' : 'left';
    // Nome de quem fala sempre visível — é o que dá a leitura de "quem está
    // falando agora" num debate.
    const nomeFala = cena.voz === 'rafael' ? 'RAFAEL' : cena.voz === 'luisa' ? 'LUÍSA' : String(cena.visual?.rotulo || 'NARRADOR').toUpperCase();
    const labelText = visual.subtitulo ? `${nomeFala} · ${visual.subtitulo.toUpperCase()}` : nomeFala;
    const labelSize = Math.round(base * 0.026);
    ctx.font = `600 ${labelSize}px ${FONT_SANS}`;
    const labelW = ctx.measureText(labelText).width + labelSize * 1.6;
    const labelH = labelSize * 2.1;
    const labelY = centerY - base * 0.16;
    const labelX = luisa ? x - labelW : x;
    roundRect(ctx, labelX, labelY - labelH / 2, labelW, labelH, labelH / 2);
    ctx.strokeStyle = cor;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = BRAND.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(labelText, labelX + labelSize * 0.8, labelY + 1);
    const fit = fitText(ctx, visual.titulo, {
      fontTemplate: `bold {size}px ${FONT_SANS}`,
      maxWidth: maxWidth * 0.95, maxLines: 3, min: 34, max: Math.round(base * 0.08),
    });
    const lh = fit.size * 1.2;
    ctx.font = `bold ${fit.size}px ${FONT_SANS}`;
    ctx.fillStyle = BRAND.text;
    drawLines(ctx, fit.lines, x, centerY + fit.size * 0.2, lh, alinhamento);
  } else if (visual.tipo === 'lista') {
    // N-134b: lista fixa que acende item a item, em contagem regressiva (o último item é o 1).
    // aceso = quantos itens já foram ditos; o mais novo fica dourado, os que faltam só mostram o número.
    const { itens, aceso } = visual;
    const tit = fitText(ctx, visual.titulo, {
      fontTemplate: `bold {size}px ${FONT_SANS}`,
      maxWidth, maxLines: 3, min: 34, max: Math.round(base * 0.065),
    });
    const passo = Math.min(base * 0.125, (H * 0.42) / itens.length);
    const topo = centerY - (itens.length * passo) / 2 + tit.size;
    ctx.font = `bold ${tit.size}px ${FONT_SANS}`;
    ctx.fillStyle = BRAND.text;
    const lhT = tit.size * 1.22;
    drawLines(ctx, tit.lines, W / 2, topo - passo * 0.9 - (tit.lines.length - 0.5) * lhT, lhT);
    goldRule(ctx, W / 2, topo - passo * 0.75, Math.round(W * 0.12));
    itens.forEach((item, i) => {
      const y = topo + i * passo;
      const dito = i < aceso;
      const atual = i === aceso - 1;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.font = `bold ${Math.round(base * 0.06)}px ${FONT_SERIF}`;
      ctx.fillStyle = hexA(BRAND.gold, atual ? 1 : dito ? 0.55 : 0.25);
      ctx.fillText(String(itens.length - i), margin, y);
      if (!dito) return;
      const fit = fitText(ctx, item, {
        fontTemplate: `${atual ? 'bold ' : ''}{size}px ${FONT_SANS}`,
        maxWidth: maxWidth - base * 0.09, maxLines: 1, min: 28, max: Math.round(base * 0.048),
      });
      ctx.font = `${atual ? 'bold ' : ''}${fit.size}px ${FONT_SANS}`;
      ctx.fillStyle = atual ? BRAND.text : BRAND.subtext;
      ctx.fillText(fit.lines[0], margin + base * 0.09, y);
    });
  } else if (visual.tipo === 'capitulo') {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const kickerSize = Math.round(base * 0.026);
    ctx.font = `600 ${kickerSize}px ${FONT_SANS}`;
    ctx.fillStyle = BRAND.gold;
    ctx.fillText('C A P Í T U L O', W / 2, centerY - base * 0.20);
    ctx.font = `bold ${Math.round(base * 0.14)}px ${FONT_SERIF}`;
    ctx.fillStyle = hexA(BRAND.gold, 0.9);
    ctx.fillText(String(cena.id), W / 2, centerY - base * 0.075);
    const fit = fitText(ctx, visual.titulo, {
      fontTemplate: `bold {size}px ${FONT_SANS}`,
      maxWidth, maxLines: 2, min: 34, max: Math.round(base * 0.065),
    });
    const lh = fit.size * 1.2;
    ctx.font = `bold ${fit.size}px ${FONT_SANS}`;
    ctx.fillStyle = BRAND.text;
    drawLines(ctx, fit.lines, W / 2, centerY + base * 0.06, lh);
    if (visual.subtitulo) {
      const subSize = Math.round(fit.size * 0.45);
      ctx.font = `${subSize}px ${FONT_SANS}`;
      ctx.fillStyle = BRAND.subtext;
      ctx.fillText(visual.subtitulo, W / 2, centerY + base * 0.06 + fit.lines.length * lh * 0.8 + subSize * 1.4);
    }
  }
  ctx.restore();
}
