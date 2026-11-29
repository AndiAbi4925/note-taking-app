export function computeRms(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < samples.length; i++) {
    sumSq += samples[i] * samples[i];
  }
  return Math.sqrt(sumSq / samples.length);
}

export function downsampleFloat32(
  input: Float32Array,
  inputSampleRate: number,
  targetSampleRate = 16000
): Float32Array {
  if (inputSampleRate <= targetSampleRate || input.length === 0) return input;
  const ratio = inputSampleRate / targetSampleRate;
  const outLength = Math.max(1, Math.floor(input.length / ratio));
  const out = new Float32Array(outLength);
  for (let i = 0; i < outLength; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let acc = 0;
    let count = 0;
    for (let j = start; j < end; j++) {
      acc += input[j];
      count++;
    }
    out[i] = count > 0 ? acc / count : 0;
  }
  return out;
}

export function float32ToPcm16Bytes(samples: Float32Array): Uint8Array {
  const buf = new ArrayBuffer(samples.length * 2);
  const view = new DataView(buf);
  for (let i = 0; i < samples.length; i++) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    const int16 = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
    view.setInt16(i * 2, int16, true);
  }
  return new Uint8Array(buf);
}

export function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

export interface CapturedAudioClip {
  pcm16Base64: string;
  peakRms: number;
  durationMs: number;
  sampleCount: number;
}

/**
 * RAM-only live Web Audio microphone capture (U03, U22).
 * Streams 16kHz PCM16 chunks purely in process memory, emits live RMS readings,
 * detects mid-session device disconnects via track.onended, and zero-fills memory on stop/cancel.
 */
export class LiveMicRecorder {
  private stream: MediaStream | null = null;
  private audioCtx: AudioContext | null = null;
  private processor: ScriptProcessorNode | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private chunks: Float32Array[] = [];
  private peakRms = 0;
  private startedAtMs = 0;
  private sampleRate = 16000;
  private active = false;

  public async start(options: {
    deviceId?: string;
    onRms?: (rms: number) => void;
    onDisconnected?: (partialClip: CapturedAudioClip) => void;
  }): Promise<boolean> {
    if (!navigator.mediaDevices?.getUserMedia) {
      return false;
    }
    const audioConstraint: MediaTrackConstraints | boolean =
      options.deviceId && options.deviceId !== 'system-default'
        ? { deviceId: { exact: options.deviceId }, channelCount: 1 }
        : { channelCount: 1 };

    this.stream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraint, video: false });
    this.audioCtx = new AudioContext();
    this.sampleRate = this.audioCtx.sampleRate;
    this.source = this.audioCtx.createMediaStreamSource(this.stream);
    this.processor = this.audioCtx.createScriptProcessor(4096, 1, 1);
    this.chunks = [];
    this.peakRms = 0;
    this.startedAtMs = Date.now();
    this.active = true;

    const track = this.stream.getAudioTracks()[0];
    if (track) {
      track.onended = () => {
        if (!this.active) return;
        const partial = this.finalizeAndZero();
        options.onDisconnected?.(partial);
      };
    }

    this.processor.onaudioprocess = (ev) => {
      if (!this.active) return;
      const input = ev.inputBuffer.getChannelData(0);
      const copy = new Float32Array(input.length);
      copy.set(input);
      this.chunks.push(copy);
      const rms = computeRms(copy);
      if (rms > this.peakRms) this.peakRms = rms;
      options.onRms?.(rms);
    };

    this.source.connect(this.processor);
    this.processor.connect(this.audioCtx.destination);
    return true;
  }

  public stop(): CapturedAudioClip {
    return this.finalizeAndZero();
  }

  public cancel(): void {
    this.active = false;
    this.teardownAndZero();
  }

  private finalizeAndZero(): CapturedAudioClip {
    this.active = false;
    const durationMs = Math.max(0, Date.now() - this.startedAtMs);
    const totalLen = this.chunks.reduce((acc, c) => acc + c.length, 0);
    const merged = new Float32Array(totalLen);
    let offset = 0;
    for (const c of this.chunks) {
      merged.set(c, offset);
      offset += c.length;
    }
    const downsampled = downsampleFloat32(merged, this.sampleRate, 16000);
    const bytes = float32ToPcm16Bytes(downsampled);
    const pcm16Base64 = uint8ToBase64(bytes);
    const clip: CapturedAudioClip = {
      pcm16Base64,
      peakRms: this.peakRms,
      durationMs,
      sampleCount: downsampled.length
    };
    merged.fill(0);
    downsampled.fill(0);
    bytes.fill(0);
    this.teardownAndZero();
    return clip;
  }

  private teardownAndZero(): void {
    for (const c of this.chunks) c.fill(0);
    this.chunks = [];
    try {
      this.processor?.disconnect();
      this.source?.disconnect();
      void this.audioCtx?.close();
      for (const t of this.stream?.getTracks() ?? []) t.stop();
    } catch {
      // Ignore cleanup errors
    }
    this.processor = null;
    this.source = null;
    this.audioCtx = null;
    this.stream = null;
  }
}
