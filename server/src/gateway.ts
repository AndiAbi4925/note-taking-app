import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  AppSettings,
  DictationLanguage,
  DictationMode,
  SpeechProviderId
} from '../../shared/types';
import { NomeDatabase } from './storage/database';
import { MemoRepository, type SaveMemoInput } from './storage/memoRepository';
import { DictionaryRepository } from './data/dictionaryRepository';
import { HistoryRepository } from './data/historyRepository';
import { UsageLedger } from './speech/usageLedger';
import { DiagnosticsLogger } from './privacy/diagnosticsLogger';
import { transcribeAndClean } from './speech/providers';
import { validateShortcutChange } from './session/shortcutValidator';
import { writeFileAtomic } from './storage/markdownFormat';

export interface GatewayOptions {
  workspaceRoot: string;
  profileId?: string;
  profileName?: string;
  buildVersion?: string;
  sessionToken?: string;
  port?: number;
  getProviderApiKey?: (provider: SpeechProviderId) => string | null;
}

export interface RunningGateway {
  port: number;
  url: string;
  token: string;
  service: NomeLocalService;
  close: () => Promise<void>;
}

export class NomeLocalService {
  public readonly db: NomeDatabase;
  public memos: MemoRepository;
  public dictionary: DictionaryRepository;
  public history: HistoryRepository;
  public readonly usage: UsageLedger;
  public readonly diagnostics: DiagnosticsLogger;
  public profileId: string;
  public workspaceRoot: string;
  public readonly buildVersion: string;
  private readonly getProviderApiKey: (provider: SpeechProviderId) => string | null;

  constructor(opts: GatewayOptions) {
    this.workspaceRoot = opts.workspaceRoot;
    this.profileId = opts.profileId ?? 'default';
    this.buildVersion = opts.buildVersion ?? '1.0.0';
    this.getProviderApiKey = opts.getProviderApiKey ?? (() => null);

    const metaDir = path.join(this.workspaceRoot, '.nome-meta');
    fs.mkdirSync(metaDir, { recursive: true });
    this.db = new NomeDatabase(path.join(metaDir, 'index.sqlite'));
    this.db.ensureProfile(this.profileId, opts.profileName ?? 'Personal', this.workspaceRoot);

    this.memos = new MemoRepository(this.db, this.profileId, this.workspaceRoot);
    this.dictionary = new DictionaryRepository(this.db, this.profileId);
    this.history = new HistoryRepository(this.db, this.profileId);
    this.usage = new UsageLedger(this.db);
    this.diagnostics = new DiagnosticsLogger(this.buildVersion, path.join(metaDir, 'diagnostics.jsonl'));
  }

  public switchProfile(targetProfileId: string): { id: string; name: string; workspaceRoot: string } {
    const profile = this.db.listProfiles().find((p) => p.id === targetProfileId);
    if (!profile) {
      throw new Error(`PROFILE_NOT_FOUND: Profile "${targetProfileId}" does not exist.`);
    }
    this.profileId = profile.id;
    this.workspaceRoot = profile.workspaceRoot;
    this.memos = new MemoRepository(this.db, this.profileId, this.workspaceRoot);
    this.dictionary = new DictionaryRepository(this.db, this.profileId);
    this.history = new HistoryRepository(this.db, this.profileId);
    return profile;
  }

  public getSettings(): AppSettings {
    const rows = this.db.db
      .prepare('SELECT key, value_json FROM settings WHERE profile_id = ?')
      .all(this.profileId) as Array<{ key: string; value_json: string }>;
    const raw: Record<string, unknown> = {};
    for (const r of rows) {
      try {
        raw[r.key] = JSON.parse(r.value_json);
      } catch {
        // Ignore malformed setting entry
      }
    }

    const defaultPtt = process.platform === 'win32' ? 'Ctrl+Win' : 'Fn';
    const defaultHf = process.platform === 'win32' ? 'Ctrl+Win+Space' : 'Fn+Space';

    return {
      profileId: this.profileId,
      workspaceRoot: this.workspaceRoot,
      onboardingCompleted: Boolean(raw.onboardingCompleted ?? false),
      launchAtLogin: Boolean(raw.launchAtLogin ?? false),
      pushToTalkShortcut: String(raw.pushToTalkShortcut ?? defaultPtt),
      handsFreeShortcut: String(raw.handsFreeShortcut ?? defaultHf),
      selectedMicId: String(raw.selectedMicId ?? 'system-default'),
      language: (raw.language as DictationLanguage) ?? 'en',
      primaryLanguage: raw.primaryLanguage === 'id' ? 'id' : 'en',
      mode: raw.mode === 'verbatim' ? 'verbatim' : 'clean',
      provider: (raw.provider as SpeechProviderId) ?? 'local',
      whisperHttpUrl: String(raw.whisperHttpUrl ?? 'http://127.0.0.1:8080/inference'),
      saveHistory: raw.saveHistory === undefined ? true : Boolean(raw.saveHistory),
      historyRetentionDays: (raw.historyRetentionDays as 1 | 30 | 0) ?? 30,
      soundCuesEnabled: raw.soundCuesEnabled === undefined ? true : Boolean(raw.soundCuesEnabled),
      softCapMinutes: typeof raw.softCapMinutes === 'number' ? raw.softCapMinutes : null,
      hasProviderKey: {
        local: true,
        whisper_http: true,
        groq: Boolean(this.getProviderApiKey('groq')),
        deepgram: Boolean(this.getProviderApiKey('deepgram')),
        openai: Boolean(this.getProviderApiKey('openai'))
      }
    };
  }

  public updateSettings(patch: Partial<AppSettings>): { settings: AppSettings; shortcutError?: string } {
    const current = this.getSettings();
    let shortcutError: string | undefined;

    if (typeof patch.pushToTalkShortcut === 'string' && patch.pushToTalkShortcut !== current.pushToTalkShortcut) {
      const check = validateShortcutChange(
        patch.pushToTalkShortcut,
        current.pushToTalkShortcut,
        patch.handsFreeShortcut ?? current.handsFreeShortcut
      );
      if (!check.valid) {
        shortcutError = check.conflictReason;
        patch.pushToTalkShortcut = check.activeShortcut;
      }
    }

    if (typeof patch.handsFreeShortcut === 'string' && patch.handsFreeShortcut !== current.handsFreeShortcut) {
      const check = validateShortcutChange(
        patch.handsFreeShortcut,
        current.handsFreeShortcut,
        patch.pushToTalkShortcut ?? current.pushToTalkShortcut
      );
      if (!check.valid) {
        shortcutError = check.conflictReason;
        patch.handsFreeShortcut = check.activeShortcut;
      }
    }

    const upsert = this.db.db.prepare(
      `INSERT INTO settings (profile_id, key, value_json) VALUES (?, ?, ?)
       ON CONFLICT(profile_id, key) DO UPDATE SET value_json = excluded.value_json`
    );

    const allowedKeys: Array<keyof AppSettings> = [
      'onboardingCompleted',
      'launchAtLogin',
      'pushToTalkShortcut',
      'handsFreeShortcut',
      'selectedMicId',
      'language',
      'primaryLanguage',
      'mode',
      'provider',
      'whisperHttpUrl',
      'saveHistory',
      'historyRetentionDays',
      'soundCuesEnabled',
      'softCapMinutes'
    ];

    for (const key of allowedKeys) {
      if (patch[key] !== undefined) {
        upsert.run(this.profileId, key, JSON.stringify(patch[key]));
      }
    }

    return { settings: this.getSettings(), shortcutError };
  }

  public exportScopedData(scope: 'history' | 'dictionary' | 'memos' | 'all'): {
    scope: string;
    exportedAt: string;
    filePath: string;
    data: Record<string, unknown>;
  } {
    const data: Record<string, unknown> = {};
    if (scope === 'history' || scope === 'all') data.history = this.history.list();
    if (scope === 'dictionary' || scope === 'all') data.dictionary = this.dictionary.list();
    if (scope === 'memos' || scope === 'all') data.memos = this.memos.listMemos();

    const exportedAt = new Date().toISOString();
    const outPath = path.join(
      this.workspaceRoot,
      'exports',
      `nome-export-${scope}-${exportedAt.replace(/[:.]/g, '-')}.json`
    );
    writeFileAtomic(outPath, JSON.stringify({ scope, exportedAt, data }, null, 2));
    return { scope, exportedAt, filePath: outPath, data };
  }

  public deleteScopedData(scope: 'history' | 'dictionary' | 'memos'): { scope: string; deletedCount: number } {
    if (scope === 'history') {
      const deletedCount = this.history.clearAll();
      this.diagnostics.record({
        sessionLocalId: 'scope_del',
        eventCategory: 'storage',
        deliveryOutcome: 'deleted_history'
      });
      return { scope, deletedCount };
    }
    if (scope === 'dictionary') {
      const deletedCount = this.dictionary.clearAll();
      this.diagnostics.record({
        sessionLocalId: 'scope_del',
        eventCategory: 'storage',
        deliveryOutcome: 'deleted_dictionary'
      });
      return { scope, deletedCount };
    }
    const deletedCount = this.memos.deleteAllMemos();
    this.diagnostics.record({
      sessionLocalId: 'scope_del',
      eventCategory: 'storage',
      deliveryOutcome: 'deleted_memos'
    });
    return { scope, deletedCount };
  }

  public close(): void {
    this.db.close();
  }
}

async function readJsonBody(req: http.IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return {};
  return JSON.parse(raw) as Record<string, unknown>;
}

function sendJson(res: http.ServerResponse, status: number, body: unknown): void {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(body));
}

export async function startLocalGateway(opts: GatewayOptions): Promise<RunningGateway> {
  const token = opts.sessionToken ?? crypto.randomBytes(24).toString('hex');
  const service = new NomeLocalService(opts);

  const server = http.createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1');
      const method = req.method ?? 'GET';

      // Require per-launch loopback session token on every endpoint (N10)
      const supplied = req.headers['x-nome-session-token'];
      if (supplied !== token) {
        sendJson(res, 401, { error: 'UNAUTHORIZED_LOOPBACK_TOKEN' });
        return;
      }

      if (method === 'GET' && url.pathname === '/api/v1/health') {
        sendJson(res, 200, {
          ok: true,
          buildVersion: service.buildVersion,
          schemaVersion: service.db.getSchemaVersion(),
          workspaceRoot: service.workspaceRoot,
          remoteTelemetryEnabled: false
        });
        return;
      }

      if (method === 'GET' && url.pathname === '/api/v1/profiles') {
        sendJson(res, 200, {
          activeProfileId: service.profileId,
          profiles: service.db.listProfiles()
        });
        return;
      }

      if (method === 'POST' && url.pathname === '/api/v1/profiles') {
        const body = await readJsonBody(req);
        const rawName = String(body.name ?? '').trim();
        if (!rawName) {
          sendJson(res, 400, { error: 'Profile name is required.' });
          return;
        }
        const slug = rawName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-+|-+$/g, '') || `profile-${Date.now()}`;
        const defaultRoot = service.db.listProfiles()[0]?.workspaceRoot ?? service.workspaceRoot;
        const profileRoot = path.join(path.dirname(defaultRoot), `${path.basename(defaultRoot)}-${slug}`);
        service.db.ensureProfile(slug, rawName, profileRoot);
        // Secondary local profiles inherit completed onboarding so switching profiles opens directly into the app
        service.db.db
          .prepare(
            `INSERT OR IGNORE INTO settings (profile_id, key, value_json) VALUES (?, 'onboardingCompleted', 'true')`
          )
          .run(slug);
        sendJson(res, 201, {
          profile: service.db.listProfiles().find((p) => p.id === slug),
          profiles: service.db.listProfiles()
        });
        return;
      }

      if (method === 'POST' && url.pathname === '/api/v1/profiles/switch') {
        const body = await readJsonBody(req);
        const targetId = String(body.profileId ?? '').trim();
        if (!targetId) {
          sendJson(res, 400, { error: 'profileId is required.' });
          return;
        }
        const active = service.switchProfile(targetId);
        sendJson(res, 200, {
          activeProfileId: active.id,
          workspaceRoot: active.workspaceRoot,
          profiles: service.db.listProfiles()
        });
        return;
      }

      if (method === 'GET' && url.pathname === '/api/v1/settings') {
        sendJson(res, 200, service.getSettings());
        return;
      }

      if (method === 'PUT' && url.pathname === '/api/v1/settings') {
        const body = await readJsonBody(req);
        sendJson(res, 200, service.updateSettings(body as Partial<AppSettings>));
        return;
      }

      if (method === 'GET' && url.pathname === '/api/v1/workspaces') {
        sendJson(res, 200, { workspaces: service.memos.listWorkspaces() });
        return;
      }

      if (method === 'POST' && url.pathname === '/api/v1/workspaces') {
        const body = await readJsonBody(req);
        const ws = service.memos.createWorkspace(
          String(body.name ?? ''),
          String(body.description ?? ''),
          String(body.bgHex ?? '#F4F4F3')
        );
        sendJson(res, 201, ws);
        return;
      }

      if (method === 'GET' && url.pathname === '/api/v1/memos') {
        const memos = service.memos.listMemos({
          workspace: url.searchParams.get('workspace') ?? undefined,
          status: url.searchParams.get('status') ?? undefined,
          query: url.searchParams.get('q') ?? undefined
        });
        sendJson(res, 200, { memos });
        return;
      }

      if (method === 'POST' && url.pathname === '/api/v1/memos') {
        const body = await readJsonBody(req);
        const saved = service.memos.saveMemo(body as unknown as SaveMemoInput);
        sendJson(res, saved ? 201 : 200, { memo: saved });
        return;
      }

      const memoMatch = url.pathname.match(/^\/api\/v1\/memos\/([^/]+)$/);
      if (memoMatch) {
        const memoId = decodeURIComponent(memoMatch[1]);
        if (method === 'GET') {
          const memo = service.memos.getMemo(memoId);
          sendJson(res, memo ? 200 : 404, memo ? { memo } : { error: 'NOT_FOUND' });
          return;
        }
        if (method === 'PUT') {
          const body = await readJsonBody(req);
          const saved = service.memos.saveMemo({ ...(body as unknown as SaveMemoInput), id: memoId });
          sendJson(res, 200, { memo: saved });
          return;
        }
        if (method === 'DELETE') {
          const ok = service.memos.deleteMemo(memoId);
          sendJson(res, ok ? 200 : 404, { deleted: ok });
          return;
        }
      }

      const exportMatch = url.pathname.match(/^\/api\/v1\/memos\/([^/]+)\/export$/);
      if (exportMatch && method === 'POST') {
        const memoId = decodeURIComponent(exportMatch[1]);
        const body = await readJsonBody(req);
        const fmt = body.format === 'html' ? 'html' : 'md';
        sendJson(res, 200, service.memos.exportMemo(memoId, fmt));
        return;
      }

      if (method === 'GET' && url.pathname === '/api/v1/dictionary') {
        sendJson(res, 200, { entries: service.dictionary.list(url.searchParams.get('q') ?? undefined) });
        return;
      }

      if (method === 'POST' && url.pathname === '/api/v1/dictionary') {
        const body = await readJsonBody(req);
        const entry = service.dictionary.add(
          String(body.displayTerm ?? ''),
          String(body.locale ?? 'multi'),
          String(body.notes ?? '')
        );
        sendJson(res, 201, { entry });
        return;
      }

      const dictMatch = url.pathname.match(/^\/api\/v1\/dictionary\/([^/]+)$/);
      if (dictMatch && method === 'DELETE') {
        const deleted = service.dictionary.remove(decodeURIComponent(dictMatch[1]));
        sendJson(res, deleted ? 200 : 404, { deleted });
        return;
      }

      if (method === 'GET' && url.pathname === '/api/v1/history') {
        sendJson(res, 200, { items: service.history.list(url.searchParams.get('q') ?? undefined) });
        return;
      }

      const histMatch = url.pathname.match(/^\/api\/v1\/history\/([^/]+)$/);
      if (histMatch && method === 'DELETE') {
        const deleted = service.history.remove(decodeURIComponent(histMatch[1]));
        sendJson(res, deleted ? 200 : 404, { deleted });
        return;
      }

      if (method === 'GET' && url.pathname === '/api/v1/usage/summary') {
        const settings = service.getSettings();
        sendJson(res, 200, service.usage.getSummary(service.profileId, settings.softCapMinutes));
        return;
      }

      if (method === 'POST' && url.pathname === '/api/v1/sessions/preflight') {
        const body = await readJsonBody(req);
        const settings = service.getSettings();
        const provider = (body.provider as SpeechProviderId) ?? settings.provider;
        const isCloud = provider === 'groq' || provider === 'deepgram' || provider === 'openai';
        const clientOffline = Boolean(body.clientOffline ?? false);

        if (isCloud && clientOffline) {
          sendJson(res, 200, {
            ok: false,
            code: 'OFFLINE_CLOUD_PROVIDER',
            message: `Offline while using ${provider.toUpperCase()}. Switch to Local Engine to dictate offline.`
          });
          return;
        }
        if (isCloud && !opts.getProviderApiKey?.(provider)) {
          sendJson(res, 200, {
            ok: false,
            code: 'MISSING_API_KEY',
            message: `No ${provider.toUpperCase()} API key configured. Add your BYO key in Settings or switch to Local Engine.`
          });
          return;
        }
        if (isCloud) {
          const summary = service.usage.getSummary(service.profileId, settings.softCapMinutes);
          if (summary.budgetReached) {
            sendJson(res, 200, {
              ok: false,
              code: 'BUDGET_LIMIT_REACHED',
              message: `Voluntary BYO soft cap (${summary.softCapMinutes} min/week) reached. Raise cap in Settings or switch to Local Engine.`
            });
            return;
          }
        }
        sendJson(res, 200, { ok: true, provider });
        return;
      }

      if (method === 'POST' && url.pathname === '/api/v1/sessions/transcribe') {
        const started = Date.now();
        const body = await readJsonBody(req);
        const settings = service.getSettings();
        const provider = (body.provider as SpeechProviderId) ?? settings.provider;
        const isCloud = provider === 'groq' || provider === 'deepgram' || provider === 'openai';
        if (isCloud) {
          const summary = service.usage.getSummary(service.profileId, settings.softCapMinutes);
          if (summary.budgetReached) {
            sendJson(res, 429, {
              error: `BUDGET_LIMIT_REACHED: Voluntary BYO soft cap (${summary.softCapMinutes} min/week) reached.`
            });
            return;
          }
        }
        const mode = (body.mode as DictationMode) ?? settings.mode;
        const language = (body.language as DictationLanguage) ?? settings.language;
        const sessionId = String(body.sessionId ?? `ses_${crypto.randomBytes(6).toString('hex')}`);
        const pcm16 = typeof body.pcm16Base64 === 'string' ? Buffer.from(body.pcm16Base64, 'base64') : undefined;

        const result = await transcribeAndClean({
          sessionId,
          provider,
          pcm16,
          simulatedTranscript: typeof body.simulatedTranscript === 'string' ? body.simulatedTranscript : undefined,
          durationMs: Number(body.durationMs ?? 1200),
          mode,
          language,
          dictionaryTerms: service.dictionary.getActiveTerms(),
          partial: Boolean(body.partial ?? false),
          apiKey: opts.getProviderApiKey?.(provider) ?? null,
          whisperHttpUrl: settings.whisperHttpUrl
        });

        const words = result.selectedText.split(/\s+/).filter(Boolean).length;
        service.usage.recordCompletedSession({
          sessionId,
          profileId: service.profileId,
          provider,
          durationMs: result.durationMs,
          wordCount: words,
          terminalState: result.deliveryEligibility === 'auto_insert' ? 'delivered' : 'recovery'
        });

        service.history.record({
          sessionId,
          rawText: result.rawText,
          deliveredText: result.selectedText,
          mode,
          language,
          status: result.deliveryEligibility === 'auto_insert' ? 'delivered' : 'review_required',
          deliveryOutcome: String(body.targetApp ?? 'Local Practice'),
          targetApp: String(body.targetApp ?? 'Local Practice'),
          durationMs: result.durationMs,
          saveHistoryEnabled: settings.saveHistory
        });

        // Content-free diagnostic event only (zero transcript content!) (U23)
        service.diagnostics.record({
          sessionLocalId: sessionId,
          eventCategory: 'session',
          providerType: provider,
          onsetMs: 80,
          processingMs: Date.now() - started,
          deliveryOutcome: result.deliveryEligibility,
          errorCode: result.safetyFlags[0] ?? null
        });

        sendJson(res, 200, { result });
        return;
      }

      if (method === 'POST' && url.pathname === '/api/v1/data/export') {
        const body = await readJsonBody(req);
        const scope =
          body.scope === 'history' || body.scope === 'dictionary' || body.scope === 'memos' ? body.scope : 'all';
        sendJson(res, 200, service.exportScopedData(scope));
        return;
      }

      if (method === 'POST' && url.pathname === '/api/v1/data/delete') {
        const body = await readJsonBody(req);
        if (body.scope !== 'history' && body.scope !== 'dictionary' && body.scope !== 'memos') {
          sendJson(res, 400, { error: 'INVALID_SCOPE' });
          return;
        }
        sendJson(res, 200, service.deleteScopedData(body.scope));
        return;
      }

      if (method === 'GET' && url.pathname === '/api/v1/diagnostics') {
        sendJson(res, 200, service.diagnostics.getPreviewBundle());
        return;
      }

      sendJson(res, 404, { error: 'NOT_FOUND' });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'INTERNAL_ERROR';
      const status = msg.startsWith('DUPLICATE_TERM') ? 409 : msg.includes('YYYY-MM-DD') ? 400 : 500;
      service.diagnostics.record({
        sessionLocalId: 'http_err',
        eventCategory: 'provider',
        deliveryOutcome: 'error',
        errorCode: status === 409 ? 'DUPLICATE_TERM' : 'HTTP_ERROR'
      });
      sendJson(res, status, { error: msg });
    }
  });

  await new Promise<void>((resolve) => {
    // Strictly bind ONLY to 127.0.0.1 loopback (N10)
    server.listen(opts.port ?? 0, '127.0.0.1', () => resolve());
  });

  const addr = server.address();
  const port = typeof addr === 'object' && addr ? addr.port : opts.port ?? 0;

  return {
    port,
    url: `http://127.0.0.1:${port}`,
    token,
    service,
    close: async () => {
      await new Promise<void>((resolve) => server.close(() => resolve()));
      service.close();
    }
  };
}

export function getDefaultNomeWorkspaceRoot(): string {
  return process.env.NOME_DATA_DIR?.trim() || path.join(os.homedir(), 'Documents', 'Nome');
}
