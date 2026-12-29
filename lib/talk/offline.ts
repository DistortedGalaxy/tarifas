// Local-only adapters for Ollama and whisper.cpp. No audio or prompts leave this machine.
import { Buffer } from 'node:buffer';

export async function* streamOllama(options: {
  baseUrl: string;
  model: string;
  system: string;
  prompt: string;
  signal: AbortSignal;
}): AsyncGenerator<string> {
  const base = options.baseUrl.replace(/\/+$/, '');
  const response = await fetch(base + '/api/chat', {
    method: 'POST',
    signal: options.signal,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({
      model: options.model,
      stream: true,
      messages: [
        { role: 'system', content: options.system },
        { role: 'user', content: options.prompt },
      ],
      options: { temperature: 0.75, top_p: 0.9, num_predict: 160 },
      keep_alive: '10m',
    }),
  });
  if (!response.ok) throw new Error(`Ollama ${response.status}: ${(await response.text()).slice(0, 240)}`);
  if (!response.body) throw new Error('Ollama returned no response stream');

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let pending = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      pending += decoder.decode(value, { stream: !done });
      const lines = pending.split('\n');
      pending = lines.pop() || '';
      for (const line of lines) {
        if (!line.trim()) continue;
        const item = JSON.parse(line) as { message?: { content?: string }; error?: string; done?: boolean };
        if (item.error) throw new Error(item.error);
        if (item.message?.content) yield item.message.content;
        if (item.done) return;
      }
      if (done) break;
    }
    if (pending.trim()) {
      const item = JSON.parse(pending) as { message?: { content?: string }; error?: string };
      if (item.error) throw new Error(item.error);
      if (item.message?.content) yield item.message.content;
    }
  } finally {
    reader.releaseLock();
  }
}

/** Accepts mono 16 kHz signed 16-bit PCM from the browser and wraps it as WAV. */
export async function transcribePcm(
  input: ArrayBuffer,
  language: 'el' | 'en',
  inferenceUrl: string,
): Promise<string> {
  const source = Buffer.from(input);
  const pcm = source.length % 2 ? source.subarray(0, source.length - 1) : source;
  if (!pcm.length) return '';
  const wav = Buffer.alloc(44 + pcm.length);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + pcm.length, 4);
  wav.write('WAVE', 8);
  wav.write('fmt ', 12);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20); // PCM
  wav.writeUInt16LE(1, 22); // mono
  wav.writeUInt32LE(16000, 24);
  wav.writeUInt32LE(32000, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(pcm.length, 40);
  pcm.copy(wav, 44);

  const form = new FormData();
  form.set('file', new Blob([new Uint8Array(wav)], { type: 'audio/wav' }), 'driver.wav');
  form.set('response_format', 'json');
  form.set('language', language);
  form.set('temperature', '0');
  const response = await fetch(inferenceUrl, {
    method: 'POST',
    body: form,
    signal: AbortSignal.timeout(90_000),
  });
  if (!response.ok) throw new Error(`Whisper.cpp ${response.status}: ${(await response.text()).slice(0, 240)}`);
  const result = await response.json() as { text?: string; transcription?: string };
  return String(result.text ?? result.transcription ?? '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim();
}


/** Convert Piper's mono/stereo 16-bit PCM WAV to the 24 kHz mono PCM used by the game. */
export function wavToPcm24k(wav: Buffer): Buffer {
  if (wav.length < 44 || wav.toString('ascii', 0, 4) !== 'RIFF' || wav.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('Piper returned an invalid WAV file');
  }
  let format = 0, channels = 0, sampleRate = 0, bits = 0, data: Buffer | undefined;
  for (let at = 12; at + 8 <= wav.length;) {
    const name = wav.toString('ascii', at, at + 4), size = wav.readUInt32LE(at + 4), start = at + 8;
    if (start + size > wav.length) throw new Error('Piper returned a truncated WAV file');
    if (name === 'fmt ' && size >= 16) {
      format = wav.readUInt16LE(start);
      channels = wav.readUInt16LE(start + 2);
      sampleRate = wav.readUInt32LE(start + 4);
      bits = wav.readUInt16LE(start + 14);
    } else if (name === 'data') data = wav.subarray(start, start + size);
    at = start + size + (size & 1);
  }
  if (format !== 1 || ![1, 2].includes(channels) || bits !== 16 || !sampleRate || !data) {
    throw new Error('Piper WAV must be 16-bit mono or stereo PCM');
  }
  const frames = Math.floor(data.length / (channels * 2));
  if (!frames) return Buffer.alloc(0);
  const sample = (frame: number) => {
    let sum = 0;
    for (let ch = 0; ch < channels; ch++) sum += data!.readInt16LE((frame * channels + ch) * 2);
    return sum / channels;
  };
  const count = Math.max(1, Math.round(frames * 24000 / sampleRate));
  const pcm = Buffer.allocUnsafe(count * 2);
  for (let i = 0; i < count; i++) {
    const pos = i * sampleRate / 24000, lo = Math.min(frames - 1, Math.floor(pos));
    const hi = Math.min(frames - 1, lo + 1), mix = pos - lo;
    const value = Math.max(-32768, Math.min(32767, Math.round(sample(lo) * (1 - mix) + sample(hi) * mix)));
    pcm.writeInt16LE(value, i * 2);
  }
  return pcm;
}
