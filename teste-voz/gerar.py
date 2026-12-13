# Gera a mesma fala nas 3 vozes pt-BR do Kokoro, para comparar com a voz de hoje.
import os
import numpy as np
import soundfile as sf
from kokoro import KPipeline

TEXTO = ("Romeu diz: meu pai levantou essas paredes sem dever a banco nem esperar favor. "
         "Clara responde: o terreno veio de um lote doado pela prefeitura. "
         "Teste prático: conte a história da sua família sem a palavra sorte e sem a palavra sistema. "
         "Fica faltando alguma coisa?")
os.makedirs('teste-voz/saida', exist_ok=True)
pipe = KPipeline(lang_code='p')
for voz in ['pf_dora', 'pm_alex', 'pm_santa']:
    partes = [a for _, _, a in pipe(TEXTO, voice=voz)]
    audio = np.concatenate(partes)
    sf.write(f'teste-voz/saida/kokoro-{voz}.wav', audio, 24000)
    print(voz, round(len(audio) / 24000, 1), 's')
