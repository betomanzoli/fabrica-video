// tts.mjs — narração por cena via Python edge-tts (WordBoundary = timestamps reais
// por palavra). Gera out/audio/cena-<id>.mp3, out/audio/full.mp3 e out/audio/timings.json.
//
// Escolha do backend (documentada): o pacote npm msedge-tts foi avaliado na rodada
// anterior e não entregou word boundaries confiáveis; o Python edge-tts (pip) expõe
// os eventos WordBoundary do serviço Edge diretamente — é o backend oficial daqui.
import fs from 'node:fs';
import path from 'node:path';
import {
  FACTORY_ROOT, ensureDir, loadRoteiro, outDir, readJson, writeJson,
  run, ffmpeg, probeDuration, round3, log,
} from './util.mjs';

/** Vozes oficiais do projeto (validadas com `python -m edge_tts --list-voices`). */
export const VOICE_MAP = {
  // Três vozes distintas (amostra B, 20/11/2026): narrador e Rafael com a mesma voz
  // e só o tom rebaixado era o que mais soava robótico no diálogo.
  narrador: { voice: 'pt-BR-ThalitaMultilingualNeural', rate: '+0%', pitch: '+0Hz' },
  rafael: { voice: 'pt-BR-AntonioNeural', rate: '+0%', pitch: '+0Hz' },
  luisa: { voice: 'pt-BR-FranciscaNeural', rate: '+5%', pitch: '+0Hz' },
  // Gente da crônica (11/12/2026). Rafael e Luísa são as personas e não fazem papel de outra pessoa:
  // o tom e o ritmo mudam para quem ouve não confundir.
  homem: { voice: 'pt-BR-AntonioNeural', rate: '-6%', pitch: '-14Hz' },
  mulher: { voice: 'pt-BR-FranciscaNeural', rate: '-3%', pitch: '-16Hz' },
};

/** Pausa entre cenas no áudio final (segundos nominais; a real é medida). */
const GAP_SECONDS = 0.4;
const TENTATIVAS = 3;

async function sintetizarCena(cena, audioDir) {
  const worker = path.join(FACTORY_ROOT, 'src', 'tts_worker.py');
  const mp3 = path.join(audioDir, `cena-${cena.id}.mp3`);
  const boundaries = path.join(audioDir, `cena-${cena.id}.words.json`);
  const textFile = path.join(audioDir, `cena-${cena.id}.txt`);
  fs.writeFileSync(textFile, cena.texto, 'utf8');
  const v = VOICE_MAP[cena.voz];
  let lastErr = null;
  for (let tentativa = 1; tentativa <= TENTATIVAS; tentativa++) {
    try {
      // forma --opt=valor: argparse rejeitaria "-4%"/"-6Hz" como flag solta
      await run('python', [
        '-X', 'utf8', worker,
        `--text-file=${textFile}`,
        `--voice=${v.voice}`,
        `--rate=${v.rate}`,
        `--pitch=${v.pitch}`,
        `--out=${mp3}`,
        `--boundaries=${boundaries}`,
      ]);
      return { mp3, boundaries };
    } catch (e) {
      lastErr = e;
      log(`TTS cena ${cena.id}: tentativa ${tentativa}/${TENTATIVAS} falhou (${e.message.split('\n')[0]})`);
    }
  }
  throw new Error(`TTS falhou na cena ${cena.id} apos ${TENTATIVAS} tentativas: ${lastErr.message}`);
}

/** Voz gerada fora (cena-<id>.wav|mp3 + cena-<id>.words.json com { palavras: [{ t, inicio, fim }] }), no formato da fábrica. */
export async function usarVozPronta(cena, pasta, audioDir) {
  const origem = ['wav', 'mp3'].map((e) => path.join(pasta, `cena-${cena.id}.${e}`)).find((f) => fs.existsSync(f));
  const tempos = path.join(pasta, `cena-${cena.id}.words.json`);
  if (!origem || !fs.existsSync(tempos)) throw new Error(`Cena ${cena.id}: faltam o áudio ou os tempos em ${pasta}`);
  if (!readJson(tempos).palavras?.length) throw new Error(`Cena ${cena.id}: tempos sem palavras`);
  const mp3 = path.join(audioDir, `cena-${cena.id}.mp3`);
  await ffmpeg(['-y', '-i', origem, '-ar', '24000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '48k', mp3]);
  const boundaries = path.join(audioDir, `cena-${cena.id}.words.json`);
  if (path.resolve(boundaries) !== tempos) fs.copyFileSync(tempos, boundaries);
  return { mp3, boundaries };
}

export async function main(args) {
  const roteiro = loadRoteiro(args.roteiro);
  const out = outDir(args);
  const audioDir = ensureDir(path.join(out, 'audio'));

  // 1) sintetiza cada cena
  const arquivos = [];
  const prontas = args['voz-pronta'] ? path.resolve(args['voz-pronta']) : null;
  if (!prontas && !args['voz-antiga']) throw new Error('voz Edge aposentada: use --voz-pronta <pasta>');
  for (const cena of roteiro.cenas) {
    const r = prontas ? await usarVozPronta(cena, prontas, audioDir) : await sintetizarCena(cena, audioDir);
    arquivos.push({ cena, ...r });
    log(`audio ok: cena-${cena.id}.mp3 (voz=${cena.voz})`);
  }

  // 2) silêncio entre cenas (mesmo formato do edge-tts: mp3 24kHz mono)
  const silencePath = path.join(audioDir, 'silence.mp3');
  await ffmpeg([
    '-f', 'lavfi', '-i', 'anullsrc=r=24000:cl=mono',
    '-t', String(GAP_SECONDS), '-c:a', 'libmp3lame', '-b:a', '48k', silencePath,
  ]);
  const silenceDur = await probeDuration(silencePath);

  // 3) mede durações reais (decodificação completa) e monta offsets absolutos
  const timings = { cenas: [] };
  const entries = [];
  let cursor = 0;
  for (let i = 0; i < arquivos.length; i++) {
    const { cena, mp3, boundaries } = arquivos[i];
    const dur = await probeDuration(mp3);
    const palavras = (readJson(boundaries).palavras || []).map((w) => ({
      t: w.t,
      inicio: round3(cursor + w.inicio),
      fim: round3(cursor + w.fim),
    }));
    timings.cenas.push({
      id: cena.id,
      inicio: round3(cursor),
      fim: round3(cursor + dur),
      palavras,
    });
    entries.push(`file 'cena-${cena.id}.mp3'`);
    cursor += dur;
    if (i < arquivos.length - 1) {
      entries.push(`file 'silence.mp3'`);
      cursor += silenceDur;
    }
  }

  // 4) concatena em full.mp3 (cwd = audioDir para caminhos relativos simples —
  //    caminho absoluto com acento/espaço no Windows quebra listas/filtros)
  const listPath = path.join(audioDir, 'concat.txt');
  fs.writeFileSync(listPath, entries.join('\n') + '\n', 'utf8');
  await ffmpeg(['-f', 'concat', '-safe', '0', '-i', 'concat.txt', '-c', 'copy', 'full.mp3'], { cwd: audioDir });
  const fullDur = await probeDuration(path.join(audioDir, 'full.mp3'));
  const drift = Math.abs(fullDur - cursor);
  if (drift > 0.35) {
    log(`drift de ${drift.toFixed(3)}s no concat copy — reencodando full.mp3`);
    await ffmpeg([
      '-f', 'concat', '-safe', '0', '-i', 'concat.txt',
      '-c:a', 'libmp3lame', '-b:a', '96k', 'full.mp3',
    ], { cwd: audioDir });
  }

  writeJson(path.join(audioDir, 'timings.json'), timings);
  log(`full.mp3: ${fullDur.toFixed(2)}s (esperado ${cursor.toFixed(2)}s, drift ${drift.toFixed(3)}s)`);
  log(`timings.json: ${timings.cenas.length} cenas, ${timings.cenas.reduce((n, c) => n + c.palavras.length, 0)} palavras`);
}
