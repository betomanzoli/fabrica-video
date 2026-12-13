# tts_worker.py - single-scene Edge TTS synthesis with word boundaries.
# Called by src/tts.mjs via: python -X utf8 src/tts_worker.py --text-file ... --voice ...
# Writes the MP3 and a JSON with per-word timestamps (seconds, relative to scene start).
import argparse
import asyncio
import json

import edge_tts


async def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--text-file", required=True)
    ap.add_argument("--voice", required=True)
    ap.add_argument("--rate", default="+0%")
    ap.add_argument("--pitch", default="+0Hz")
    ap.add_argument("--out", required=True)
    ap.add_argument("--boundaries", required=True)
    args = ap.parse_args()

    with open(args.text_file, "r", encoding="utf-8") as f:
        text = f.read().strip()
    if not text:
        raise SystemExit("texto vazio")

    # boundary="WordBoundary": o default do edge-tts 7.x e SentenceBoundary,
    # que nao daria timestamps por palavra.
    communicate = edge_tts.Communicate(
        text, args.voice, rate=args.rate, pitch=args.pitch, boundary="WordBoundary"
    )
    words = []
    wrote_audio = False
    with open(args.out, "wb") as audio:
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                audio.write(chunk["data"])
                wrote_audio = True
            elif chunk["type"] == "WordBoundary":
                # offset/duration em ticks de 100ns -> segundos
                start = chunk["offset"] / 1e7
                end = (chunk["offset"] + chunk["duration"]) / 1e7
                words.append({"t": chunk["text"], "inicio": round(start, 3), "fim": round(end, 3)})

    if not wrote_audio:
        raise SystemExit("nenhum audio recebido do servico Edge TTS")

    with open(args.boundaries, "w", encoding="utf-8") as f:
        json.dump({"palavras": words}, f, ensure_ascii=False)


if __name__ == "__main__":
    asyncio.run(main())
