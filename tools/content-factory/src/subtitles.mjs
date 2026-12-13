// subtitles.mjs — gera out/legendas.ass a partir de out/audio/timings.json.
// Estilo karaoke com \k por palavra: a palavra corrente (e as já ditas) ficam
// douradas (PrimaryColour), as próximas ficam brancas (SecondaryColour).
import fs from 'node:fs';
import path from 'node:path';
import { outDir, readJson, log } from './util.mjs';

// ASS usa &HAABBGGRR
const GOLD = '&H0027A2C9';   // #C9A227
const WHITE = '&H00FFFFFF';
const OUTLINE = '&H00101010';
const SHADOW = '&H96000000';

function assTime(seconds) {
  const s = Math.max(0, seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  const cs = Math.round((s - Math.floor(s)) * 100);
  return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}.${String(Math.min(99, cs)).padStart(2, '0')}`;
}

/**
 * O edge-tts devolve as palavras sem pontuação; o roteiro tem. Só troca quando as duas listas
 * batem palavra por palavra: se o serviço juntou ou partiu alguma, fica como veio.
 */
export function comPontuacao(palavras, texto) {
  const limpa = (t) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
  const ws = (texto || '').split(/\s+/).filter((t) => limpa(t));
  if (ws.length !== palavras.length || ws.some((t, i) => limpa(t) !== limpa(palavras[i].t))) return palavras;
  return palavras.map((w, i) => ({ ...w, t: ws[i] }));
}

/** Quebra as palavras de uma cena em linhas de legenda, também no fim de frase. */
export function agruparLinhas(palavras, { maxPalavras, maxChars }) {
  const linhas = [];
  let atual = [];
  let chars = 0;
  for (const w of palavras) {
    if (atual.length > 0 && (atual.length >= maxPalavras || chars + w.t.length + 1 > maxChars)) {
      linhas.push(atual);
      atual = [];
      chars = 0;
    }
    atual.push(w);
    chars += w.t.length + 1;
    if (/[.?!]$/.test(w.t)) { linhas.push(atual); atual = []; chars = 0; }
  }
  if (atual.length > 0) linhas.push(atual);
  return linhas;
}

export async function main(args) {
  const out = outDir(args);
  const timingsPath = path.join(out, 'audio', 'timings.json');
  if (!fs.existsSync(timingsPath)) {
    throw new Error(`timings.json ausente em ${timingsPath} — rode "node run.mjs tts" antes de subtitles.`);
  }
  const timings = readJson(timingsPath);
  const textos = args.roteiro && fs.existsSync(args.roteiro)
    ? new Map(readJson(args.roteiro).cenas.map((c) => [c.id, c.texto])) : new Map();
  const vertical = !!args.vertical;
  const playX = vertical ? 1080 : 1920;
  const playY = vertical ? 1920 : 1080;
  const fontSize = vertical ? 76 : 64;
  const marginV = vertical ? 320 : 88;
  const limites = vertical ? { maxPalavras: 4, maxChars: 22 } : { maxPalavras: 7, maxChars: 42 };

  const eventos = [];
  for (const cena of timings.cenas) {
    if (!cena.palavras || cena.palavras.length === 0) continue;
    const linhas = agruparLinhas(comPontuacao(cena.palavras, textos.get(cena.id)), limites);
    for (let li = 0; li < linhas.length; li++) {
      const linha = linhas[li];
      const inicio = linha[0].inicio;
      const fimPalavras = linha[linha.length - 1].fim;
      const proximoInicio = li + 1 < linhas.length ? linhas[li + 1][0].inicio : cena.fim;
      const fim = Math.min(Math.max(fimPalavras, inicio + 0.2) + 0.35, Math.max(proximoInicio, fimPalavras));
      // \k em centissegundos; a duração de cada palavra absorve a pausa até a próxima
      const partes = linha.map((w, wi) => {
        const proxima = wi + 1 < linha.length ? linha[wi + 1].inicio : Math.max(w.fim, fimPalavras);
        const durCs = Math.max(1, Math.round((proxima - w.inicio) * 100));
        return `{\\k${durCs}}${w.t}`;
      });
      eventos.push(`Dialogue: 0,${assTime(inicio)},${assTime(fim)},Karaoke,,0,0,0,,${partes.join(' ')}`);
    }
  }

  const ass = [
    '[Script Info]',
    '; Gerado por content-factory (Espelho Invertido)',
    'ScriptType: v4.00+',
    `PlayResX: ${playX}`,
    `PlayResY: ${playY}`,
    'ScaledBorderAndShadow: yes',
    'WrapStyle: 2',
    '',
    '[V4+ Styles]',
    'Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding',
    `Style: Karaoke,Segoe UI,${fontSize},${GOLD},${WHITE},${OUTLINE},${SHADOW},-1,0,0,0,100,100,0,0,1,3,1,2,110,110,${marginV},1`,
    '',
    '[Events]',
    'Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text',
    ...eventos,
    '',
  ].join('\n');

  const assPath = path.join(out, 'legendas.ass');
  fs.writeFileSync(assPath, ass, 'utf8');
  log(`legendas.ass: ${eventos.length} linhas de legenda (${playX}x${playY})`);
}
