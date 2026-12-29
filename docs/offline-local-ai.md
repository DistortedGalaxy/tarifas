# Offline passenger conversations (Windows)

This mode keeps passenger replies and microphone recognition on your PC.

- Ollama + `qwen2.5:3b`: writes new passenger replies locally.
- whisper.cpp: transcribes your microphone locally (Greek or English).
- Existing recorded passenger audio is unchanged and continues to play.
- Piper is not used. New AI replies are displayed as text; this patch does not synthesize new speech.

## 1. Configure the project

Copy the four settings from `.env.offline.example` into the root `.env.keys` file. Keep `.env.keys` private and do not commit it.

The model name must match the one installed in Ollama. The default is `qwen2.5:3b`.\n\nInstall Piper once in the same Windows Python environment used by the `py` launcher:\n\n```powershell\npy -m pip install piper-tts\n```\n\nPut the Greek voice model and its matching `.onnx.json` config in `models/piper/`:\n\n- `el_GR-rapunzelina-medium.onnx`\n- `el_GR-rapunzelina-medium.onnx.json`\n\nThe default model path is `models/piper/el_GR-rapunzelina-medium.onnx`. Set `PIPER_MODEL` in `.env.keys` only if you store it elsewhere.

## 2. Install whisper.cpp runtime files

Download the Windows x64 CPU release archive from the [official whisper.cpp release](https://github.com/ggml-org/whisper.cpp/releases/download/b5907/whisper-bin-x64.zip). Extract its contents into `tools/whisper/` so `whisper-server.exe` and its accompanying DLL files are together there.

Download the multilingual `ggml-small.bin` model (about 488 MB) from [Hugging Face](https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.bin) and save it as `models/ggml-small.bin`.

Use a multilingual model (not a `.en` model), because the game supports Greek and English. The small model is a reasonable starting point for CPU use; transcription speed depends on the PC.

Official project and server API documentation:
- https://github.com/ggml-org/whisper.cpp
- https://github.com/ggml-org/whisper.cpp/tree/master/examples/server

The server must expose `POST http://127.0.0.1:8178/inference`. The app sends WAV audio as multipart form data, as required by whisper.cpp's server endpoint.

## 3. Start local AI

Double-click `scripts/start-local-ai.bat`. It starts the Whisper server. Ollama normally runs in the background on Windows; if it is not running, start Ollama before playing.

Check Ollama in PowerShell with:

```powershell
ollama list
```

Check Whisper in a browser at:

`http://127.0.0.1:8178/`

Leave the Whisper window open.

## 4. Start the game

Use the usual two terminals from the project root:

```powershell
npm run dev
```

and in another terminal:

```powershell
npm run city
```

Open the local game as usual.

## What works / limitations

- Speech recognition: local Whisper.cpp.
- Passenger-generated text: local Ollama.
- Prerecorded passenger voices and lines: preserved.
- Newly generated replies: spoken locally with Piper; audio is converted to the game's 24 kHz mono PCM stream.
- Cloud moderation, live ElevenLabs transcription, and cloud voice generation are not called in this local turn path.
- The offline turn path uses the current ride context and passenger prompt, but does not write cloud conversation analytics or paid usage records.
- Keep the local services bound to `127.0.0.1`; do not expose them to the public internet.

If the passenger screen says the local service is unavailable, check that Ollama is running and that the Whisper server window has loaded its model.
