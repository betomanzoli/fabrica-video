# fabrica-video

Render de vídeo a partir de um `roteiro.json` já comitado em `roteiros/`.
Sem segredos: voz pelo Edge TTS gratuito (sem chave), imagens desenhadas no próprio
código (cena "mesa"), montagem com ffmpeg. Nada é enviado a lugar nenhum: o vídeo
sai como artifact do Actions, guardado por 3 dias.

Renderizar outro roteiro:

    gh workflow run render.yml -R betomanzoli/fabrica-video -f roteiro=roteiros/<nome>.json -f vertical=true
