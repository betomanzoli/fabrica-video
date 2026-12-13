#!/usr/bin/env node
// run.mjs — dispatcher da Fábrica de Conteúdo do Espelho Invertido.
// Uso: node run.mjs <comando> [--roteiro out/roteiro.json] [--out out] [--vertical]
import process from 'node:process';
import { parseArgs, log } from './src/util.mjs';

const AJUDA = `Fabrica de Conteudo — Espelho Invertido

Uso: node run.mjs <comando> [opcoes]

Comandos:
  tts        --roteiro <json> --out <dir>              audio por cena + full.mp3 + timings.json
  visuals    --roteiro <json> --out <dir> [--vertical] PNG 1920x1080 por cena (vertical: 1080x1920)
  subtitles  --out <dir> [--vertical]                  legendas.ass karaoke a partir de timings.json
  render     --roteiro <json> --out <dir> [--vertical] video.mp4 (Ken Burns + legendas + audio)
  all        --roteiro <json> --out <dir> [--vertical] tts -> visuals -> subtitles -> render

Opcoes:
  --roteiro  caminho do roteiro.json (relativo ao cwd)
  --out      diretorio de saida (relativo ao cwd; padrao: out)
  --vertical formato vertical 1080x1920 (Shorts/Reels/TikTok)
`;

const comandos = {
  tts: () => import('./src/tts.mjs'),
  visuals: () => import('./src/visuals.mjs'),
  subtitles: () => import('./src/subtitles.mjs'),
  render: () => import('./src/render.mjs'),
};

const ETAPAS_ALL = ['tts', 'visuals', 'subtitles', 'render'];

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const args = parseArgs(rest);

  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') {
    console.log(AJUDA);
    return;
  }

  if (cmd === 'all') {
    const t0 = Date.now();
    for (const etapa of ETAPAS_ALL) {
      log(`== etapa: ${etapa} ==`);
      const mod = await comandos[etapa]();
      await mod.main(args);
    }
    log(`all concluido em ${((Date.now() - t0) / 1000).toFixed(1)}s`);
    return;
  }

  const loader = comandos[cmd];
  if (!loader) {
    console.error(`Comando desconhecido: "${cmd}"\n`);
    console.log(AJUDA);
    process.exitCode = 2;
    return;
  }
  const mod = await loader();
  await mod.main(args);
}

main().catch((e) => {
  console.error(`[content-factory] ERRO: ${e.message}`);
  process.exitCode = 1;
});
