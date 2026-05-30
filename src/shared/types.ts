export type Scores = {
  readonly nonSilenceScore: number;
  readonly emotionWarmth: number;
  readonly energyTemperature: number;
  readonly communicationClarity: number;
  readonly naturalness: number;
  readonly silenceFit: number;
  readonly confidence: number;
};

export type MomentSummary = {
  readonly title: string;
  readonly overview: string;
  readonly evidence: readonly string[];
  readonly suggestions: readonly string[];
  readonly scores: Scores;
};

export type SummaryRequest = {
  readonly sessionId: string;
  readonly segmentId: string;
  readonly startedAtMs: number;
  readonly endedAtMs: number;
  readonly language: string;
  readonly silenceMs: number;
  readonly transcript: string;
  readonly rawCharacterCount: number;
};

export type SummaryResponse = {
  readonly sessionId: string;
  readonly segmentId: string;
  readonly receivedAt: string;
  readonly model: string;
  readonly inputCharacters: number;
  readonly summary: MomentSummary;
};

export type BackchannelRequest = {
  readonly sessionId: string;
  readonly language: string;
  readonly transcript: string;
  readonly recentMessages?: readonly BackchannelTurn[];
  readonly baseUrl: string;
  readonly model: string;
  readonly apiKey?: string;
};

export type BackchannelTurn = {
  readonly role: "user" | "assistant";
  readonly text: string;
};

export type BackchannelResponse = {
  readonly id: string;
  readonly text: string;
  readonly model: string;
  readonly receivedAt: string;
};

export type ApiErrorCode =
  | "bad_request"
  | "missing_config"
  | "gateway_error"
  | "invalid_summary"
  | "not_found";

export type ApiError = {
  readonly code: ApiErrorCode;
  readonly message: string;
};
