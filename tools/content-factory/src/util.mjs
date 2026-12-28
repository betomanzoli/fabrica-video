// util.mjs — shared helpers: args, env, fs, ffmpeg, brand constants.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

/** content-factory root (dir that contains run.mjs and src/). */
export const FACTORY_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
/** espelhoinvertido project root (two levels above content-factory). */
export const PROJECT_ROOT = path.resolve(FACTORY_ROOT, '..', '..');

/** Visual identity — dark elegant palette with gold accent. */
export const BRAND = {
  gold: '#C9A227',
  goldSoft: '#E3C566',
  // Rafael no lado frio (azul), Luísa no lado quente (laranja).
  rafael: '#2F5D8A',
  luisa: '#C8742A',
  bgTop: '#14141A',
  bgBottom: '#0B0B10',
  panel: '#1B1B23',
  text: '#F3EFE4',
  subtext: '#BEB8A7',
  wordmark: 'Espelho Invertido',
};

export const FPS = 30;

/**
 * Minimal CLI arg parser: `--flag` → true, `--key value` → string.
 * Returns { _: positionals, ...flags }.
 */
export function parseArgs(argv) {
  const out = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next !== undefined && !next.startsWith('--')) {
        out[key] = next;
        i++;
      } else {
        out[key] = true;
      }
    } else {
      out._.push(a);
    }
  }
  return out;
}

// (cópia pública: sem leitura de .env — o render roda sem nenhuma chave)

export function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
  return p;
}

export function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

export function writeJson(p, obj) {
  ensureDir(path.dirname(p));
  fs.writeFileSync(p, JSON.stringify(obj, null, 2), 'utf8');
}

export const VOZES = ['narrador', 'rafael', 'luisa', 'homem', 'mulher'];
export const TIPOS_VISUAL = ['card', 'quote', 'persona', 'capitulo', 'mesa', 'lista'];
export const FORMATOS = ['longo', 'short'];

/** Load and validate a roteiro.json against the factory contract. */
export function loadRoteiro(p) {
  if (!p || p === true) throw new Error('Faltou --roteiro <caminho do roteiro.json>');
  const roteiro = readJson(path.resolve(p));
  if (typeof roteiro.titulo !== 'string' || !roteiro.titulo.trim()) {
    throw new Error(`Roteiro invalido (${p}): "titulo" vazio`);
  }
  if (roteiro.formato != null && !FORMATOS.includes(roteiro.formato)) {
    throw new Error(`Roteiro invalido (${p}): "formato" deve ser ${FORMATOS.join('|')}, veio "${roteiro.formato}"`);
  }
  if (!Array.isArray(roteiro.cenas) || roteiro.cenas.length === 0) {
    throw new Error(`Roteiro invalido (${p}): "cenas" deve ser um array nao vazio`);
  }
  const ids = new Set();
  for (const cena of roteiro.cenas) {
    if (cena.id == null) throw new Error('Cena sem "id" no roteiro');
    if (ids.has(cena.id)) throw new Error(`Cena com "id" duplicado: ${cena.id}`);
    ids.add(cena.id);
    if (typeof cena.texto !== 'string' || !cena.texto.trim()) {
      throw new Error(`Cena ${cena.id}: "texto" vazio`);
    }
    // 28/12/2026: personagem com voz própria entra pelo "elenco" do roteiro
    if (!VOZES.includes(cena.voz) && !Object.hasOwn(roteiro.elenco || {}, cena.voz)) {
      throw new Error(`Cena ${cena.id}: "voz" deve ser ${VOZES.join('|')}, veio "${cena.voz}"`);
    }
    if (!cena.visual || typeof cena.visual !== 'object') {
      throw new Error(`Cena ${cena.id}: bloco "visual" ausente`);
    }
    if (!TIPOS_VISUAL.includes(cena.visual.tipo)) {
      throw new Error(`Cena ${cena.id}: visual.tipo deve ser ${TIPOS_VISUAL.join('|')}, veio "${cena.visual.tipo}"`);
    }
    // na "mesa" a palavra é falada (§8): o título na tela é opcional
    if (cena.visual.tipo !== 'mesa' && (typeof cena.visual.titulo !== 'string' || !cena.visual.titulo.trim())) {
      throw new Error(`Cena ${cena.id}: visual.titulo vazio`);
    }
    if (cena.visual.tipo === 'lista') {
      const { itens, aceso } = cena.visual;
      if (!Array.isArray(itens) || itens.length < 2 || itens.length > 7 || itens.some((i) => typeof i !== 'string' || !i.trim())) {
        throw new Error(`Cena ${cena.id}: visual.itens deve ter de 2 a 7 textos`);
      }
      if (!Number.isInteger(aceso) || aceso < 0 || aceso > itens.length) {
        throw new Error(`Cena ${cena.id}: visual.aceso deve ir de 0 (nenhum) a ${itens.length}`);
      }
    }
  }
  return roteiro;
}

/** Path to the bundled ffmpeg binary (ffmpeg-static). */
export function ffmpegPath() {
  const p = require('ffmpeg-static');
  if (!p || !fs.existsSync(p)) {
    throw new Error(
      'binario do ffmpeg-static ausente (o pacote existe mas ffmpeg.exe nao foi baixado — postinstall interrompido). ' +
      'Rode "npm rebuild ffmpeg-static" dentro de tools/content-factory; se persistir, apague node_modules e rode "npm install".'
    );
  }
  return p;
}

/**
 * Run a child process, streaming nothing; resolves { code, stdout, stderr }.
 * Rejects when exit code != 0 unless opts.allowFail.
 */
export function run(cmd, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: opts.cwd || FACTORY_ROOT,
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0 && !opts.allowFail) {
        reject(new Error(`${path.basename(cmd)} saiu com codigo ${code}\n${stderr.slice(-2000)}`));
      } else {
        resolve({ code, stdout, stderr });
      }
    });
  });
}

/** Run ffmpeg (bundled) with args. */
export function ffmpeg(args, opts = {}) {
  return run(ffmpegPath(), ['-hide_banner', '-y', ...args], opts);
}

/**
 * Exact media duration in seconds by decoding with ffmpeg -f null.
 * Falls back to the container "Duration:" header if needed.
 */
export async function probeDuration(file) {
  const { stderr } = await run(ffmpegPath(), ['-hide_banner', '-i', file, '-f', 'null', '-'], { allowFail: true });
  const times = [...stderr.matchAll(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/g)];
  if (times.length > 0) {
    const [, h, m, s] = times[times.length - 1];
    return Number(h) * 3600 + Number(m) * 60 + Number(s);
  }
  const dur = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (dur) {
    const [, h, m, s] = dur;
    return Number(h) * 3600 + Number(m) * 60 + Number(s);
  }
  throw new Error(`Nao consegui medir a duracao de ${file}`);
}

/** Round to 3 decimal places (milliseconds). */
export function round3(n) {
  return Math.round(n * 1000) / 1000;
}

/**
 * Resolve the output dir from args (--out), default "out".
 * Resolvido relativo ao cwd do processo — MESMA regra do --roteiro
 * (loadRoteiro usa path.resolve(p)), para os dois serem consistentes.
 */
export function outDir(args) {
  const v = args.out && args.out !== true ? args.out : 'out';
  return path.resolve(v);
}

/** Simple word wrap for canvas text: returns array of lines. */
export function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/).filter(Boolean);
  const lines = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/**
 * Pick the largest font size (px) between min..max at which `text` wraps into
 * at most maxLines lines of maxWidth. Returns { size, lines }.
 */
export function fitText(ctx, text, { fontTemplate, maxWidth, maxLines, min = 28, max = 120 }) {
  for (let size = max; size >= min; size -= 2) {
    ctx.font = fontTemplate.replace('{size}', String(size));
    const lines = wrapText(ctx, text, maxWidth);
    if (lines.length <= maxLines) return { size, lines };
  }
  ctx.font = fontTemplate.replace('{size}', String(min));
  return { size: min, lines: wrapText(ctx, text, maxWidth).slice(0, maxLines) };
}

export function log(...msg) {
  console.log('[content-factory]', ...msg);
}
