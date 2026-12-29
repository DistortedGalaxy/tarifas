// Local-only adapters for Ollama and whisper.cpp. No audio or prompts leave this machine.
import { Buffer } from 'node:buffer';
import { spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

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


/** Runs the locally installed Piper CLI, then sends mono signed 16-bit PCM at the game's playback rate. */
export async function synthesizePiper(
  text: string,
  model: string,
  rate: number,
  onAudio: (base64: string) => void,
  signal: AbortSignal,
): Promise<void> {
  if (!text.trim()) return;
  if (signal.aborted) throw new Error('Piper speech cancelled');
  const folder = await mkdtemp(join(tmpdir(), 'tarifas-piper-'));
  const input = join(folder, 'reply.txt'), output = join(folder, 'reply.wav');
  try {
    await writeFile(input, text.replace(/^\uFEFF/, ''), 'utf8');
    const command = process.env.PIPER_PYTHON || 'py';
    await new Promise<void>((resolve, reject) => {
      const child = spawn(command, ['-m', 'piper', '-m', model, '-i', input, '-f', output], {
        windowsHide: true,
        stdio: ['ignore', 'ignore', 'pipe'],
        signal,
      });
      let stderr = '';
      child.stderr?.on('data', (part: Buffer) => { stderr = (stderr + part.toString()).slice(-3000); });
      child.once('error', reject);
      child.once('close', (code) => code === 0 ? resolve() : reject(new Error(`Piper exited ${code}: ${stderr.trim() || 'no details'}`)));
    });
    if (signal.aborted) throw new Error('Piper speech cancelled');

    const wav = await readFile(output);
    if (wav.toString('ascii', 0, 4) !== 'RIFF' || wav.toString('ascii', 8, 12) !== 'WAVE') throw new Error('Piper did not create a WAV file');
    let format = 0, channels = 0, sampleRate = 0, bits = 0, pcm: Buffer | undefined;
    for (let at = 12; at + 8 <= wav.length;) {
      const name = wav.toString('ascii', at, at + 4), size = wav.readUInt32LE(at + 4), start = at + 8;
      if (start + size > wav.length) throw new Error('Piper WAV is incomplete');
      if (name === 'fmt ') {
        format = wav.readUInt16LE(start);
        channels = wav.readUInt16LE(start + 2);
        sampleRate = wav.readUInt32LE(start + 4);
        bits = wav.readUInt16LE(start + 14);
      } else if (name === 'data') pcm = wav.subarray(start, start + size);
      at = start + size + (size & 1);
    }
    if (format !== 1 || channels !== 1 || bits !== 16 || !sampleRate || !pcm || !pcm.length) {
      throw new Error(`Unsupported Piper WAV format (format ${format}, channels ${channels}, bits ${bits})`);
    }
    const count = Math.floor(pcm.length / 2), samples = new Int16Array(count);
    for (let i = 0; i < count; i++) samples[i] = pcm.readInt16LE(i * 2);
    const length = Math.max(1, Math.round(count * rate / sampleRate)), converted = Buffer.alloc(length * 2);
    for (let i = 0; i < length; i++) {
      const at = i * sampleRate / rate, before = Math.min(count - 1, Math.floor(at)), after = Math.min(count - 1, before + 1);
      const value = samples[before] + (samples[after] - samples[before]) * (at - before);
      converted.writeInt16LE(Math.max(-32768, Math.min(32767, Math.round(value))), i * 2);
    }
    // Small chunks let the browser start playing before the entire response has been transferred.
    const bytesPerChunk = 8192 * 2;
    for (let at = 0; at < converted.length && !signal.aborted; at += bytesPerChunk) {
      onAudio(converted.subarray(at, Math.min(at + bytesPerChunk, converted.length)).toString('base64'));
    }
    if (signal.aborted) throw new Error('Piper speech cancelled');
  } finally {
    await rm(folder, { recursive: true, force: true }).catch(() => {});
  }
}
