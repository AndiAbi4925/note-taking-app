export interface WorkspacePreset {
  slug: string;
  name: string;
  description: string;
  bgHex: string;
  mascotFile: string;
}

export const NOME_BRAND = {
  mark: 'Nome.',
  proseName: 'Nome',
  appTitle: 'Nome. Desktop',
  subtitle: 'Voice & Local Memos',
  license: 'MIT',
  logoPath: 'brand/nome-logo.png',
  colors: {
    // Verified Core Brand Tokens (from nome-front-end.vercel.app)
    bgCanvas: '#F8F7F3',
    surfaceCard: '#FFFFFF',
    surfaceSubtle: '#FAFAFA',
    borderMuted: '#D9D9D9',
    textMain: '#000000',
    textSecondary: '#666666',
    textMuted: '#737373',
    primaryAccent: '#FF5347',
    primaryHover: '#E0453A',
    highlightYellow: '#FFD027',
    mascotInk: '#262625',
    badgeVoiceBg: '#F0EEFF',
    badgeVoiceText: '#5B45D9',
    badgeAiBg: '#E5F7FF',
    badgeAiText: '#0072B2',
    badgeDoneBg: '#E8F8EE',
    badgeDoneText: '#1B7A42',
    // Labeled Accessibility & Desktop Dictation Extensions (D-005)
    primaryCtaAa: '#D4382D',
    primaryTextAa: '#C93227',
    borderInteractive: '#8A8A87',
    surfaceOverlayDark: '#161615',
    statusWarnBg: '#FEF3C7',
    statusWarnText: '#92400E',
    statusErrorBg: '#FEE2E2',
    statusErrorText: '#991B1B'
  }
} as const;

export const STARTER_WORKSPACES: readonly WorkspacePreset[] = [
  {
    slug: 'weekly-team-sync',
    name: 'Weekly Team Sync',
    description: 'Progress updates and team alignment',
    bgHex: '#F0EEFF',
    mascotFile: 'brand/mascots/note_bot.svg'
  },
  {
    slug: 'product-plans-design',
    name: 'Product Plans & Design',
    description: 'Roadmaps, specs, and user research',
    bgHex: '#EAF4FE',
    mascotFile: 'brand/mascots/ai-bubble.svg'
  },
  {
    slug: 'reviews-reports',
    name: 'Reviews & Reports',
    description: 'Quality audits and Official Letterhead',
    bgHex: '#FEF6EC',
    mascotFile: 'brand/mascots/snake_bot.svg'
  },
  {
    slug: 'idea-exploration',
    name: 'Idea Exploration',
    description: 'Quick notes and voice drafts',
    bgHex: '#F4F4F3',
    mascotFile: 'brand/mascots/soundwave_blob.svg'
  }
] as const;

export const OFFICIAL_MASCOT_FILES = [
  'ai-bubble.svg',
  'equalizer_bot.svg',
  'note_bot.svg',
  'recording_bot.svg',
  'snake_bot.svg',
  'sonic-orb.svg',
  'soundwave_blob.svg',
  'soundwave_bot.svg',
  'spirit_wave.svg',
  'whisper_bot.svg'
] as const;
