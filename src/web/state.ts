import { normalizeTranscript } from "../shared/transcript.js";
import type {
  AppState,
  BackchannelSettings,
  ClientSegment,
  ListeningStatus,
  SpeechEvent,
} from "./types.js";

const createId = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;

export const initialState = (supported: boolean): AppState => ({
  sessionId: createId("session"),
  status: supported ? "idle" : "unsupported",
  language: "ja-JP",
  silenceMs: 10_000,
  finalTranscript: "",
  interimTranscript: "",
  currentSegment: "",
  segmentStartedAtMs: undefined,
  lastSpeechAtMs: undefined,
  segments: [],
  summaries: [],
  backchannel: {
    enabled: true,
    baseUrl: "http://host.docker.internal:1234/v1",
    model: "auto",
    apiKey: "",
    intervalMs: 350,
    maxParallel: 3,
    speakAfterMs: 700,
  },
  backchannels: [],
  backchannelQueue: [],
  backchannelMessage: "Backchannel ready",
  message: supported ? "Ready" : "Speech recognition is unavailable in this browser.",
});

export const setStatus = (
  state: AppState,
  status: ListeningStatus,
  message = state.message,
): AppState => ({ ...state, status, message });

export const setLanguage = (state: AppState, language: string): AppState => ({
  ...state,
  language,
});

export const setSilenceMs = (state: AppState, silenceMs: number): AppState => ({
  ...state,
  silenceMs,
});

export const setBackchannel = (
  state: AppState,
  patch: Partial<BackchannelSettings>,
): AppState => ({
  ...state,
  backchannel: { ...state.backchannel, ...patch },
});

export const applySpeechEvent = (state: AppState, event: SpeechEvent): AppState => {
  if (event.type === "error") return setStatus(state, "error", event.message);

  const text = normalizeTranscript(event.text);
  if (!text) return state;

  const base = {
    ...state,
    segmentStartedAtMs: state.segmentStartedAtMs ?? event.atMs,
    lastSpeechAtMs: event.atMs,
    message: "Listening",
  };

  return event.isFinal
    ? {
        ...base,
        currentSegment: normalizeTranscript(`${state.currentSegment} ${text}`),
        finalTranscript: normalizeTranscript(`${state.finalTranscript} ${text}`),
        interimTranscript: "",
      }
    : { ...base, interimTranscript: text };
};

export const sealSegment = (state: AppState, atMs: number, minimum = 8): AppState => {
  const text = normalizeTranscript(state.currentSegment);
  if (!state.lastSpeechAtMs || text.length < minimum) {
    return { ...state, currentSegment: "", interimTranscript: "", segmentStartedAtMs: undefined };
  }

  const segment: ClientSegment = {
    segmentId: createId("segment"),
    text,
    startedAtMs: state.segmentStartedAtMs ?? state.lastSpeechAtMs,
    endedAtMs: atMs,
    status: "pending",
  };

  return {
    ...state,
    currentSegment: "",
    interimTranscript: "",
    segmentStartedAtMs: undefined,
    lastSpeechAtMs: undefined,
    segments: [...state.segments, segment],
    status: "summarizing",
    message: "Summarizing latest moment",
  };
};

export const updateSegment = (
  state: AppState,
  segmentId: string,
  patch: Partial<ClientSegment>,
): AppState => ({
  ...state,
  segments: state.segments.map((segment) =>
    segment.segmentId === segmentId ? { ...segment, ...patch } : segment,
  ),
});
