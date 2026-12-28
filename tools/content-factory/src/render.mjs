// render.mjs — monta out/video.mp4: cada cena vira um segmento com Ken Burns
// suave (zoompan) na duração exata do áudio (timings.json), concat, mux com
// out/audio/full.mp3 e queima out/legendas.ass.
//
// IMPORTANTE (Windows): o filtro subtitles quebra com caminho absoluto tipo
// "D:\...\Espelho Invertido\..." (dois-pontos, espaço e acento). Por isso o
// ffmpeg final roda com cwd = diretório out e recebe "legendas.ass" RELATIVO.
import fs from 'node:fs';
import path from 'node:path';
import {
  FPS, ensureDir, loadRoteiro, outDir, readJson, ffmpeg, probeDuration, log,
} from './util.mjs';

const ZOOM_MAX = 0.10; // 10% de zoom ao longo da cena

// Lê width/height do IHDR de um PNG (offsets 16/20, big-endian)
function pngSize(file) {
  const buf = Buffer.alloc(24);
  const fd = fs.openSync(file, 'r');
  fs.readSync(fd, buf, 0, 24, 0);
  fs.closeSync(fd);
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

export async function main(args) {
  const roteiro = loadRoteiro(args.roteiro);
  const out = outDir(args);
  const vertical = !!args.vertical;
  const W = vertical ? 1080 : 1920;
  const H = vertical ? 1920 : 1080;

  const timingsPath = path.join(out, 'audio', 'timings.json');
  const fullMp3 = path.join(out, 'audio', 'full.mp3');
  const assPath = path.join(out, 'legendas.ass');
  if (!fs.existsSync(timingsPath)) throw new Error(`timings.json ausente — rode "node run.mjs tts" antes do render.`);
  if (!fs.existsSync(fullMp3)) throw new Error(`audio/full.mp3 ausente — rode "node run.mjs tts" antes do render.`);
  const temLegendas = fs.existsSync(assPath);
  if (!temLegendas) log('aviso: legendas.ass ausente — video sem legendas queimadas');
  if (temLegendas) {
    const m = fs.readFileSync(assPath, 'utf8').match(/PlayResX:\s*(\d+)/);
    if (m && Number(m[1]) !== W) {
      throw new Error(`legendas.ass foi gerado para outra orientacao (PlayResX=${m[1]}, esperado ${W}) — rode "node run.mjs all${vertical ? ' --vertical' : ''}" para regenerar visuals+subtitles na orientacao certa.`);
    }
  }

  const timings = readJson(timingsPath);
  const audioDur = await probeDuration(fullMp3);
  const segDir = ensureDir(path.join(out, 'segments'));
  const entries = [];

  for (let i = 0; i < timings.cenas.length; i++) {
    const tc = timings.cenas[i];
    const cena = roteiro.cenas.find((c) => c.id === tc.id);
    if (!cena) throw new Error(`Cena ${tc.id} do timings.json nao existe no roteiro`);
    const png = path.join(out, 'visuals', `cena-${tc.id}.png`);
    if (!fs.existsSync(png)) throw new Error(`Visual ausente: ${png} — rode "node run.mjs visuals" antes do render.`);
    if (i === 0) {
      const dim = pngSize(png);
      if (dim.width !== W || dim.height !== H) {
        throw new Error(`Visuais estao em ${dim.width}x${dim.height}, mas o render pede ${W}x${H} — rode "node run.mjs all${vertical ? ' --vertical' : ''}" (regenera visuals+subtitles+render na orientacao certa).`);
      }
    }

    // duração do segmento cobre a cena + a pausa até a próxima cena
    const inicio = tc.inicio;
    const fim = i + 1 < timings.cenas.length ? timings.cenas[i + 1].inicio : audioDur;
    let dur = Math.max(0.5, fim - inicio);
    if (i === timings.cenas.length - 1) dur += 1.0; // folga; -shortest corta no áudio
    const frames = Math.max(Math.round(dur * FPS), 15);

    // Ken Burns: alterna zoom-in / zoom-out, centrado; input 2x para suavizar
    const zoomIn = i % 2 === 0;
    const z = zoomIn
      ? `1+${ZOOM_MAX}*on/${frames}`
      : `1+${ZOOM_MAX}-${ZOOM_MAX}*on/${frames}`;
    const vf = [
      `scale=${W * 2}:${H * 2}`,
      `zoompan=z=${z}:x=iw/2-(iw/zoom)/2:y=ih/2-(ih/zoom)/2:d=${frames}:s=${W}x${H}:fps=${FPS}`,
      'format=yuv420p',
    ].join(',');

    const segName = `seg-${tc.id}.mp4`;
    // cwd = out; caminhos relativos simples evitam problemas de acento/espaço
    await ffmpeg([
      '-i', `visuals/cena-${tc.id}.png`,
      '-vf', vf,
      '-frames:v', String(frames),
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18',
      `segments/${segName}`,
    ], { cwd: out });
    entries.push(`file 'segments/${segName}'`);
    log(`segmento ok: ${segName} (${dur.toFixed(2)}s, ${frames} frames, ${zoomIn ? 'zoom-in' : 'zoom-out'})`);
  }

  fs.writeFileSync(path.join(out, 'concat.txt'), entries.join('\n') + '\n', 'utf8');

  const filtro = temLegendas ? ['-vf', 'subtitles=legendas.ass'] : [];
  await ffmpeg([
    '-f', 'concat', '-safe', '0', '-i', 'concat.txt',
    '-i', 'audio/full.mp3',
    ...filtro,
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p',
    '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-ar', '48000',
    '-c:a', 'aac', '-b:a', '192k',
    '-movflags', '+faststart',
    '-shortest',
    'video.mp4',
  ], { cwd: out });

  const videoDur = await probeDuration(path.join(out, 'video.mp4'));
  log(`video.mp4 pronto: ${W}x${H}, ${videoDur.toFixed(2)}s (audio ${audioDur.toFixed(2)}s)`);
}
