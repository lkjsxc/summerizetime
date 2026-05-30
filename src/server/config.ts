export type AppConfig = {
  readonly port: number;
  readonly geminiApiKey: string | undefined;
  readonly geminiModel: string;
  readonly backchannelBaseUrl: string;
  readonly backchannelModel: string;
  readonly backchannelApiKey: string | undefined;
};

const parsePort = (value: string | undefined): number => {
  const parsed = Number.parseInt(value ?? "4173", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 4173;
};

export const readConfig = (env = process.env): AppConfig => ({
  port: parsePort(env.PORT),
  geminiApiKey: env.GEMINI_API_KEY,
  geminiModel: env.GEMINI_MODEL || "gemini-2.5-flash",
  backchannelBaseUrl: env.BACKCHANNEL_BASE_URL || "http://host.docker.internal:1234/v1",
  backchannelModel: env.BACKCHANNEL_MODEL || "auto",
  backchannelApiKey: env.BACKCHANNEL_API_KEY,
});

export const publicConfig = (config: AppConfig) => ({
  model: config.geminiModel,
  hasGeminiKey: Boolean(config.geminiApiKey),
  backchannel: {
    baseUrl: config.backchannelBaseUrl,
    model: config.backchannelModel,
    hasKey: Boolean(config.backchannelApiKey),
  },
});
