// visuals.mjs — PNG programático por cena (1920x1080; --vertical = 1080x1920).
// Fundo: gradiente escuro + ruído, 100% programático (cópia pública: sem busca
// de foto externa, sem chave).
import fs from 'node:fs';
import path from 'node:path';
import { ensureDir, loadRoteiro, outDir, log } from './util.mjs';
import { createCanvas, drawBackground, drawWatermark, drawSlideContent, personaColor, carregarSelo } from './draw.mjs';
import { drawMesa } from './mesa.mjs';
import { drawGente } from './gente.mjs';

export async function main(args) {
  const roteiro = loadRoteiro(args.roteiro);
  const out = outDir(args);
  const vertical = !!args.vertical;
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;
  const dir = ensureDir(path.join(out, 'visuals'));
  await carregarSelo(); // selo do projeto em todos os slides

  for (const cena of roteiro.cenas) {
    const photo = null;
    const canvas = createCanvas(W, H);
    const ctx = canvas.getContext('2d');
    if (cena.visual.gente) {
      drawGente(ctx, W, H, cena);
    } else if (cena.visual.tipo === 'mesa') {
      drawMesa(ctx, W, H, cena); // desenha o próprio fundo dividido
    } else {
      drawBackground(ctx, W, H, { photo, glowColor: personaColor(cena.voz) });
      // âncora um pouco acima do centro: o terço de baixo fica para as legendas
      drawSlideContent(ctx, W, H, cena, { anchorY: vertical ? 0.42 : 0.44 });
    }
    drawWatermark(ctx, W, H);
    const file = path.join(dir, `cena-${cena.id}.png`);
    fs.writeFileSync(file, canvas.toBuffer('image/png'));
    log(`visual ok: cena-${cena.id}.png (${W}x${H}, tipo=${cena.visual.tipo})`);
  }
}
