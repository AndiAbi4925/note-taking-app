import crypto from 'node:crypto';
import type {
  DictationLanguage,
  DictationMode,
  DictationResult,
  SpeechProviderId
} from '../../../shared/types';
import { runCleanupPipeline } from './cleanupPipeline';
import { evaluateCriticalFacts } from './factGuard';

export const MAX_DICTIONARY_PROMPT_TERMS = 40;

export interface TranscribeRequest {
  sessionId: string;
  provider: SpeechProviderId;
  pcm16?: Buffer;
  simulatedTranscript?: string;
  durationMs: number;
  mode: DictationMode;
  language: DictationLanguage;
  dictionaryTerms?: string[];
  partial?: boolean;
  apiKey?: string | null;
  whisperHttpUrl?: string;
  fetchImpl?: typeof fetch;
}

export interface ExternalProviderPayloadMeta {
  provider: SpeechProviderId;
  model: string;
  languageParam: string;
  boundedDictionaryTerms: string[];
  includesWindowTitle: false;
  includesClipboard: false;
  includesSurroundingText: false;
}

/**
 * Builds the strictly minimized metadata allowed in external ASR requests (U24).
 * Window titles, clipboard contents, screenshots, and surrounding editor text are NEVER included.
 */
export function buildMinimalExternalPayload(
  provider: SpeechProviderId,
  language: DictationLanguage,
  dictionaryTerms: string[] = []
): ExternalProviderPayloadMeta {
  const boundedDictionaryTerms = dictionaryTerms
    .map((t) => t.trim())
    .filter((t) => t.length > 0 && t.length <= 64)
    .slice(0, MAX_DICTIONARY_PROMPT_TERMS);

  const modelMap: Record<SpeechProviderId, string> = {
    local: 'nome-local-deterministic',
    whisper_http: 'whisper.cpp-local',
    groq: 'whisper-large-v3-turbo',
    deepgram: 'nova-3',
    openai: 'gpt-4o-transcribe'
  };

  const languageParam =
    provider === 'deepgram'
      ? language === 'bilingual'
        ? 'multi'
        : language
      : language === 'bilingual'
        ? ''
        : language;

  return {
    provider,
    model: modelMap[provider],
    languageParam,
    boundedDictionaryTerms,
    includesWindowTitle: false,
    includesClipboard: false,
    includesSurroundingText: false
  };
}

export function encodePcm16ToWav(pcm16: Buffer, sampleRate = 16000, channels = 1): Buffer {
  const byteRate = sampleRate * channels * 2;
  const blockAlign = channels * 2;
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcm16.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20); // PCM
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(16, 34); // bits per sample
  header.write('data', 36);
  header.writeUInt32LE(pcm16.length, 40);
  return Buffer.concat([header, pcm16]);
}

export async function transcribeRawWithProvider(
  req: TranscribeRequest
): Promise<{ rawText: string; detectedLanguage: string; confidence: number }> {
  const payloadMeta = buildMinimalExternalPayload(req.provider, req.language, req.dictionaryTerms);
  const fetcher = req.fetchImpl ?? fetch;

  // 1. Keyless 100% offline Local / Demo engine (always works with zero keys)
  if (req.provider === 'local') {
    if (req.simulatedTranscript && req.simulatedTranscript.trim().length > 0) {
      return {
        rawText: req.simulatedTranscript.trim(),
        detectedLanguage: req.language === 'bilingual' ? 'en-id' : req.language,
        confidence: 0.95
      };
    }
    // Check if audio buffer carries UTF-8 encoded practice text for deterministic local testing
    if (req.pcm16 && req.pcm16.length > 0) {
      const asText = req.pcm16.toString('utf8');
      if (asText.startsWith('NOME_DEMO_TEXT:')) {
        return {
          rawText: asText.slice('NOME_DEMO_TEXT:'.length).trim(),
          detectedLanguage: req.language === 'bilingual' ? 'en-id' : req.language,
          confidence: 0.94
        };
      }
    }
    return {
      rawText:
        'Local dictation captured cleanly. Connect local Whisper HTTP or an optional BYO API key in Settings for live microphone ASR.',
      detectedLanguage: 'en',
      confidence: 0.92
    };
  }

  const pcm = req.pcm16 ?? Buffer.alloc(0);
  const wav = encodePcm16ToWav(pcm);

  // 2. Self-hosted local whisper.cpp HTTP server (no API key needed)
  if (req.provider === 'whisper_http') {
    const endpoint = req.whisperHttpUrl?.trim() || 'http://127.0.0.1:8080/inference';
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(wav)], { type: 'audio/wav' }), 'dictation.wav');
    form.append('response_format', 'json');
    if (payloadMeta.languageParam) form.append('language', payloadMeta.languageParam);
    if (payloadMeta.boundedDictionaryTerms.length > 0) {
      form.append('prompt', payloadMeta.boundedDictionaryTerms.join(', '));
    }
    let res: Response;
    try {
      res = await fetcher(endpoint, { method: 'POST', body: form });
    } catch {
      throw new Error(
        `WHISPER_HTTP_UNREACHABLE: Cannot reach Local Whisper HTTP server at ${endpoint}. Start whisper-server or switch to Local Engine.`
      );
    }
    if (!res.ok) throw new Error(`Local Whisper HTTP failed with status ${res.status}`);
    const data = (await res.json()) as { text?: string };
    return {
      rawText: (data.text ?? '').trim(),
      detectedLanguage: req.language,
      confidence: 0.9
    };
  }

  // Cloud BYO providers require user-supplied API key
  if (!req.apiKey || !req.apiKey.trim()) {
    throw new Error(`MISSING_API_KEY: Add your own ${req.provider.toUpperCase()} API key in Settings or switch to Local Engine.`);
  }

  // 3. Groq Whisper Large-v3-Turbo
  if (req.provider === 'groq' || req.provider === 'openai') {
    const url =
      req.provider === 'groq'
        ? 'https://api.groq.com/openai/v1/audio/transcriptions'
        : 'https://api.openai.com/v1/audio/transcriptions';
    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(wav)], { type: 'audio/wav' }), 'dictation.wav');
    form.append('model', payloadMeta.model);
    if (payloadMeta.languageParam) form.append('language', payloadMeta.languageParam);
    if (payloadMeta.boundedDictionaryTerms.length > 0) {
      form.append('prompt', payloadMeta.boundedDictionaryTerms.join(', '));
    }
    const res = await fetcher(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${req.apiKey.trim()}` },
      body: form
    });
    if (!res.ok) throw new Error(`${req.provider.toUpperCase()} API returned HTTP ${res.status}`);
    const data = (await res.json()) as { text?: string };
    return {
      rawText: (data.text ?? '').trim(),
      detectedLanguage: req.language,
      confidence: 0.93
    };
  }

  // 4. Deepgram Nova-3 with Keyterm Prompting
  const params = new URLSearchParams({
    model: payloadMeta.model,
    smart_format: 'true',
    language: payloadMeta.languageParam || 'multi'
  });
  for (const term of payloadMeta.boundedDictionaryTerms) {
    params.append('keyterm', term);
  }
  const dgRes = await fetcher(`https://api.deepgram.com/v1/listen?${params.toString()}`, {
    method: 'POST',
    headers: {
      Authorization: `Token ${req.apiKey.trim()}`,
      'Content-Type': 'audio/wav'
    },
    body: new Uint8Array(wav)
  });
  if (!dgRes.ok) throw new Error(`Deepgram API returned HTTP ${dgRes.status}`);
  const dgJson = (await dgRes.json()) as {
    results?: { channels?: Array<{ alternatives?: Array<{ transcript?: string; confidence?: number }> }> };
  };
  const alt = dgJson.results?.channels?.[0]?.alternatives?.[0];
  return {
    rawText: (alt?.transcript ?? '').trim(),
    detectedLanguage: req.language,
    confidence: typeof alt?.confidence === 'number' ? alt.confidence : 0.92
  };
}

export async function transcribeAndClean(req: TranscribeRequest): Promise<DictationResult> {
  const asr = await transcribeRawWithProvider(req);
  const cleaned = runCleanupPipeline(asr.rawText, {
    mode: req.mode,
    language: req.language,
    dictionaryTerms: req.dictionaryTerms
  });
  const factResult = evaluateCriticalFacts(
    cleaned.rawText,
    cleaned.selectedText,
    req.dictionaryTerms
  );

  const partial = Boolean(req.partial);
  const deliveryEligibility =
    !partial && asr.confidence >= 0.5 && factResult.safeForAutoInsert && cleaned.selectedText.length > 0
      ? 'auto_insert'
      : 'review_required';

  return {
    sessionId: req.sessionId,
    resultId: `res_${crypto.randomBytes(6).toString('hex')}`,
    rawText: cleaned.rawText,
    cleanText: cleaned.cleanText,
    selectedText: cleaned.selectedText,
    mode: req.mode,
    language: req.language,
    detectedLanguage: asr.detectedLanguage,
    confidence: asr.confidence,
    safetyFlags: factResult.flags,
    safetyDetails: factResult.details,
    deliveryEligibility,
    durationMs: req.durationMs,
    partial,
    provider: req.provider
  };
}
