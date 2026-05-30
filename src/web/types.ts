import type { BackchannelResponse, SummaryResponse } from "../shared/types.js";

export type ListeningStatus =
  | "unsupported"
  | "idle"
  | "listening"
  | "summarizing"
  | "error";

export type ClientSegment = {
  readonly segmentId: string;
  readonly text: string;
  readonly startedAtMs: number;
  readonly endedAtMs: number;
  readonly status: "pending" | "sent" | "failed";
  readonly error?: string;
};

export type ChatMessage = {
  readonly messageId: string;
  readonly role: "user" | "assistant";
  readonly text: string;
  readonly draftText?: string;
  readonly atMs: number;
};

export type ActivityPoint = {
  readonly atMs: number;
  readonly userVolume: number;
  readonly aiVolume: number;
};

export type AppState = {
  readonly sessionId: string;
  readonly sessionStartedAtMs: number;
  readonly nowMs: number;
  readonly audioLevel: number;
  readonly audioBands: readonly number[];
  readonly speechMs: number;
  readonly lastAudioAtMs: number;
  readonly warmthHistory: readonly number[];
  readonly lastWarmthAtMs: number;
  readonly activityHistory: readonly ActivityPoint[];
  readonly lastActivityAtMs: number;
  readonly status: ListeningStatus;
  readonly language: string;
  readonly silenceMs: number;
  readonly finalTranscript: string;
  readonly interimTranscript: string;
  readonly currentSegment: string;
  readonly segmentStartedAtMs: number | undefined;
  readonly lastSpeechAtMs: number | undefined;
  readonly activeUserMessageId: string | undefined;
  readonly chatMessages: readonly ChatMessage[];
  readonly segments: readonly ClientSegment[];
  readonly summaries: readonly SummaryResponse[];
  readonly backchannel: BackchannelSettings;
  readonly backchannels: readonly BackchannelResponse[];
  readonly backchannelQueue: readonly BackchannelResponse[];
  readonly backchannelMessage: string;
  readonly message: string;
};

export type BackchannelSettings = {
  readonly enabled: boolean;
  readonly baseUrl: string;
  readonly model: string;
  readonly apiKey: string;
  readonly intervalMs: number;
  readonly maxParallel: number;
  readonly speakAfterMs: number;
};

export type SpeechEvent =
  | { readonly type: "speech"; readonly text: string; readonly isFinal: boolean; readonly atMs: number }
  | { readonly type: "error"; readonly message: string; readonly recoverable: boolean };
