import { getDefaultNomeWorkspaceRoot, startLocalGateway } from './gateway';
import type { SpeechProviderId } from '../../shared/types';

async function main() {
  const workspaceRoot = getDefaultNomeWorkspaceRoot();
  const gw = await startLocalGateway({
    workspaceRoot,
    port: Number(process.env.NOME_PORT ?? 47821),
    getProviderApiKey: (provider: SpeechProviderId) => {
      if (provider === 'groq') return process.env.GROQ_API_KEY ?? null;
      if (provider === 'deepgram') return process.env.DEEPGRAM_API_KEY ?? null;
      if (provider === 'openai') return process.env.OPENAI_API_KEY ?? null;
      return null;
    }
  });
  gw.service.memos.seedStarterMemoIfEmpty();
  console.log(`Nome. local loopback gateway listening on ${gw.url} (workspace: ${workspaceRoot})`);
}

main().catch((err) => {
  console.error('Failed to start Nome local gateway:', err);
  process.exit(1);
});
