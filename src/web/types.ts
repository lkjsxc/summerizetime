import type { SummaryResponse } from "../shared/types.js";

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

export type AppState = {
  readonly sessionId: string;
  readonly status: ListeningStatus;
  readonly language: string;
  readonly silenceMs: number;
  readonly finalTranscript: string;
  readonly interimTranscript: string;
  readonly currentSegment: string;
  readonly segmentStartedAtMs: number | undefined;
  readonly lastSpeechAtMs: number | undefined;
  readonly segments: readonly ClientSegment[];
  readonly summaries: readonly SummaryResponse[];
  readonly message: string;
};

export type SpeechEvent =
  | { readonly type: "speech"; readonly text: string; readonly isFinal: boolean; readonly atMs: number }
  | { readonly type: "error"; readonly message: string };
