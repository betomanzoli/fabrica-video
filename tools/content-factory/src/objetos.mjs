// objetos.mjs — o objeto da história, desenhado uma vez e visto dos dois lados:
// metade esquerda na cor fria, metade direita na cor quente (linha do espelho no meio).
// cena.visual.objeto = uma das chaves de OBJETOS. Cada desenho cabe em x,y de -100 a 100.
// Motivo (11/12/2026): três vídeos da série saíram com a mesma cena; cada peça precisa da sua.
import { BRAND } from './util.mjs';
import { hexA } from './draw.mjs';

const linha = (c, ...pts) => { c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); };
const circulo = (c, x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 2); };

export const OBJETOS = {
  arquivo(c) {
    c.roundRect(-66, -94, 132, 188, 6);
    for (const y of [-84, -26, 32]) { c.rect(-54, y, 108, 50); c.rect(-20, y + 10, 40, 14); linha(c, -14, y + 36, 14, y + 36); }
  },
  celular(c) {
    c.roundRect(-50, -95, 100, 190, 16); c.roundRect(-40, -74, 80, 138, 4);
    linha(c, -12, -85, 12, -85); circulo(c, 0, 79, 7);
  },
  relogio(c) {
    circulo(c, 0, 0, 92); circulo(c, 0, 0, 5);
    for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; linha(c, Math.sin(a) * 74, -Math.cos(a) * 74, Math.sin(a) * 84, -Math.cos(a) * 84); }
    linha(c, 0, 0, -34, -34); linha(c, 0, 0, 44, 44);
  },
  foto(c) {
    c.rect(-95, -75, 190, 150); c.rect(-80, -60, 160, 106);
    for (const x of [-52, -18, 18, 52]) { circulo(c, x, -14, 11); c.moveTo(x - 17, 46); c.quadraticCurveTo(x - 17, 2, x, 2); c.quadraticCurveTo(x + 17, 2, x + 17, 46); }
  },
  lapis(c) {
    for (const [i, x] of [-75, -45, -15, 15, 45, 75].entries()) {
      const t = -70 + (i % 2) * 18;
      linha(c, x - 11, 85, x - 11, t, x, t - 25, x + 11, t, x + 11, 85, x - 11, 85); linha(c, x - 11, t, x + 11, t);
    }
  },
  caderno(c) {
    c.roundRect(-72, -92, 148, 184, 8); linha(c, -46, -92, -46, 92);
    for (const y of [-70, -35, 0, 35, 70]) linha(c, -84, y, -58, y);
    for (const y of [-50, -22, 6, 34]) linha(c, -28, y, 58, y);
  },
  camera(c) {
    c.roundRect(-80, -50, 130, 66, 10); circulo(c, 34, -17, 22); circulo(c, 34, -17, 9);
    linha(c, 50, -42, 84, -56, 84, 22, 50, 8); linha(c, -44, 16, -44, 60, -84, 60); linha(c, -84, 30, -84, 92);
  },
  tenis(c) {
    c.moveTo(-88, 48); c.lineTo(-88, -42); c.quadraticCurveTo(-62, -22, -34, -46); c.lineTo(20, 2); c.quadraticCurveTo(86, 8, 92, 48); c.closePath();
    c.roundRect(-92, 48, 188, 20, 8); linha(c, -18, -22, -34, -6); linha(c, 0, -8, -16, 10); linha(c, 18, 6, 2, 24);
  },
  mala(c) {
    c.roundRect(-92, -46, 184, 126, 14); c.roundRect(-34, -80, 68, 34, 10);
    linha(c, -56, -46, -56, 80); linha(c, 56, -46, 56, 80); c.rect(-12, 6, 24, 20);
  },
  livro(c) {
    c.moveTo(0, -56); c.quadraticCurveTo(-46, -84, -94, -62); c.lineTo(-94, 62); c.quadraticCurveTo(-46, 40, 0, 68); c.lineTo(0, -56);
    c.quadraticCurveTo(46, -84, 94, -62); c.lineTo(94, 62); c.quadraticCurveTo(46, 40, 0, 68);
    for (const y of [-32, -6, 20]) { linha(c, -76, y - 4, -20, y); linha(c, 20, y, 76, y - 4); }
  },
  predio(c) {
    c.rect(-62, -95, 124, 188); c.rect(-15, 56, 30, 37);
    for (const y of [-76, -42, -8, 26]) for (const x of [-46, -11, 24]) c.rect(x, y, 22, 18);
  },
  cupom(c) {
    linha(c, -56, 84, -56, -92, 56, -92, 56, 84, 37, 70, 19, 84, 0, 70, -19, 84, -37, 70, -56, 84);
    for (const y of [-66, -42, -18, 6]) { linha(c, -38, y, 8, y); linha(c, 24, y, 38, y); }
    linha(c, -38, 40, 38, 40);
  },
  fazenda(c) {
    linha(c, -80, 70, -80, -8, -30, -52, 20, -8, 20, 70, -80, 70); linha(c, -92, 2, -30, -52, 32, 2); c.rect(-44, 26, 28, 44);
    circulo(c, 62, -24, 30); linha(c, 62, 6, 62, 70); linha(c, -98, 70, 98, 70);
  },
  // 12/12: carro (a corrida recusada) e capacete (o operador da empilhadeira), para as capas de 22 e 23/12
  carro(c) {
    linha(c, -94, 34, -94, 2, -60, -6, -34, -46, 34, -46, 62, -6, 94, 2, 94, 34, -94, 34);
    linha(c, -50, -8, -28, -36, -4, -36, -4, -8, -50, -8); linha(c, 8, -8, 8, -36, 28, -36, 50, -8, 8, -8);
    circulo(c, -54, 40, 20); circulo(c, 54, 40, 20); circulo(c, -54, 40, 7); circulo(c, 54, 40, 7);
  },
  capacete(c) {
    c.moveTo(-74, 30); c.quadraticCurveTo(-74, -66, 0, -70); c.quadraticCurveTo(74, -66, 74, 30);
    c.roundRect(-96, 30, 192, 22, 8); c.rect(-16, -70, 32, 46); linha(c, -44, -52, -44, 30); linha(c, 44, -52, 44, 30);
  },
  // 25/12: um objeto próprio para cada peça do lote de 29/12 em diante
  copo(c) {
    linha(c, -56, -90, 56, -90, 42, 90, -42, 90, -56, -90); linha(c, -49, -10, -20, -20, 20, 0, 49, -10);
  },
  engrenagem(c) {
    for (let i = 0; i < 40; i++) { const a = (i * Math.PI) / 20; const r = i % 4 < 2 ? 94 : 72; const x = Math.cos(a) * r, y = Math.sin(a) * r; if (i) c.lineTo(x, y); else c.moveTo(x, y); }
    c.closePath(); circulo(c, 0, 0, 30);
  },
  bigorna(c) {
    linha(c, -60, -50, 88, -50, 88, -16, 34, -8, 24, 28, 60, 48, 60, 72, -60, 72, -60, 48, -24, 28, -34, -6, -60, -14);
    c.quadraticCurveTo(-92, -22, -98, -46); c.lineTo(-60, -50);
  },
  estatua(c) {
    c.rect(-58, 34, 116, 58); c.rect(-70, 22, 140, 12); circulo(c, 0, -62, 28);
    c.moveTo(-52, 22); c.quadraticCurveTo(-50, -22, -14, -26); c.lineTo(14, -26); c.quadraticCurveTo(50, -22, 52, 22);
    c.rect(-32, 52, 64, 20);
  },
  megafone(c) {
    linha(c, -78, -24, -34, -24, 62, -74, 62, 66, -34, 20, -78, 20, -78, -24); linha(c, -34, -24, -34, 20);
    linha(c, -62, 20, -48, 78, -22, 78, -34, 20); linha(c, 78, -34, 96, -46); linha(c, 80, -4, 98, -4); linha(c, 78, 26, 96, 38);
  },
  pilao(c) {
    c.moveTo(-80, -14); c.lineTo(80, -14); c.quadraticCurveTo(76, 62, 34, 70); c.lineTo(44, 90); c.lineTo(-44, 90); c.lineTo(-34, 70); c.quadraticCurveTo(-76, 62, -80, -14);
    linha(c, -6, -14, 34, -94, 60, -82, 26, -14);
  },
  xicara(c) {
    c.moveTo(-66, -30); c.lineTo(50, -30); c.quadraticCurveTo(48, 50, 14, 56); c.lineTo(-30, 56); c.quadraticCurveTo(-64, 50, -66, -30);
    c.moveTo(48, -16); c.quadraticCurveTo(92, -18, 82, 14); c.quadraticCurveTo(74, 36, 40, 32); c.roundRect(-86, 66, 156, 12, 6);
    for (const x of [-34, -8, 18]) { c.moveTo(x, -44); c.quadraticCurveTo(x - 14, -60, x, -72); c.quadraticCurveTo(x + 12, -84, x, -96); }
  },
  balde(c) {
    linha(c, -70, -26, 70, -26, 50, 90, -50, 90, -70, -26); linha(c, -65, 4, 65, 4);
    c.moveTo(-70, -26); c.quadraticCurveTo(0, -152, 70, -26);
  },
  pneu(c) {
    circulo(c, 0, 0, 94); circulo(c, 0, 0, 58); circulo(c, 0, 0, 14);
    for (let i = 0; i < 5; i++) { const a = (i * 2 * Math.PI) / 5 - Math.PI / 2; linha(c, Math.cos(a) * 14, Math.sin(a) * 14, Math.cos(a) * 58, Math.sin(a) * 58); }
  },
  pao(c) {
    c.ellipse(0, 6, 96, 50, -0.18, 0, Math.PI * 2);
    for (const x of [-46, -4, 38]) { c.moveTo(x - 16, 30 - x * 0.18); c.quadraticCurveTo(x - 6, -10 - x * 0.18, x + 20, -26 - x * 0.18); }
  },
  televisao(c) {
    c.roundRect(-94, -50, 188, 124, 12); c.roundRect(-80, -36, 124, 96, 8);
    circulo(c, 68, -16, 10); circulo(c, 68, 16, 10); linha(c, -50, 74, -62, 94); linha(c, 50, 74, 62, 94);
    linha(c, -6, -50, -46, -96); linha(c, 6, -50, 46, -96);
  },
  moeda(c) {
    circulo(c, 0, 0, 94); circulo(c, 0, 0, 78);
    linha(c, -44, -26, -26, -42, -26, 42); linha(c, -44, 42, -8, 42);
    c.moveTo(50, 0); c.ellipse(26, 0, 24, 42, 0, 0, Math.PI * 2);
  },
};

/** Desenha o objeto centrado em (cx, cy); `tam` é a altura total em pixels. */
export function drawObjeto(ctx, nome, cx, cy, tam) {
  const forma = OBJETOS[nome];
  if (!forma) throw new Error(`objeto desconhecido: "${nome}" (use ${Object.keys(OBJETOS).join(', ')})`);
  const e = tam / 200;
  for (const [lado, cor] of [[-1, BRAND.rafael], [1, BRAND.luisa]]) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(e, e);
    ctx.beginPath();
    ctx.rect(lado < 0 ? -130 : 0, -130, 130, 260);
    ctx.clip();
    ctx.beginPath();
    forma(ctx);
    ctx.fillStyle = hexA(cor, 0.16);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = cor;
    ctx.stroke();
    ctx.restore();
  }
}
