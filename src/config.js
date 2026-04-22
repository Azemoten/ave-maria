import 'dotenv/config'

export const config = {
  // Baileys
  waSessionDir: process.env.WA_SESSION_DIR ?? './auth',

  // AI
  aiProvider: process.env.AI_PROVIDER ?? 'deepseek',
  deepseek: {
    apiKey: process.env.DEEPSEEK_API_KEY ?? '',
    model: process.env.DEEPSEEK_MODEL ?? 'deepseek-chat',
    baseUrl: process.env.DEEPSEEK_BASE_URL ?? 'https://api.deepseek.com',
  },
  ollama: {
    baseUrl: process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434',
    model: process.env.OLLAMA_MODEL ?? 'llama3',
  },

  // Database
  databaseUrl: process.env.DATABASE_URL ?? '',

  // Bot
  defaultLanguage: process.env.DEFAULT_LANGUAGE ?? 'ru',
  sessionTimeoutMin: Number(process.env.SESSION_TIMEOUT_MIN ?? 30),
  adminPhone: process.env.ADMIN_PHONE ?? '',

  // Feature flags
  enableAi: process.env.ENABLE_AI !== 'false',
  enableReminders: process.env.ENABLE_REMINDERS !== 'false',
  botEnabled: process.env.BOT_ENABLED !== 'false',
}
