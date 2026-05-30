import { normalizeTranscript } from "../shared/transcript.js";
import type { BackchannelResponse } from "../shared/types.js";
import { activityPoint, warmthScore } from "./metrics.js";
import type { AppState, BackchannelSettings, ClientSegment, ListeningStatus, SpeechEvent } from "./types.js";

const createId = (prefix: string): string =>
  `${prefix}-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;

export const initialState = (supported: boolean): AppState => ({
  sessionId: createId("session"),
  sessionStartedAtMs: Date.now(),
  nowMs: Date.now(),
  audioLevel: 0,
  audioBands: Array.from({ length: 24 }, () => 0),
  speechMs: 0,
  lastAudioAtMs: Date.now(),
  warmthHistory: [35],
  lastWarmthAtMs: Date.now(),
  activityHistory: [],
  lastActivityAtMs: Date.now(),
  status: supported ? "idle" : "unsupported",
  language: "ja-JP",
  silenceMs: 10_000,
  finalTranscript: "",
  interimTranscript: "",
  currentSegment: "",
  segmentStartedAtMs: undefined,
  lastSpeechAtMs: undefined,
  activeUserMessageId: undefined,
  chatMessages: [],
  segments: [],
  summaries: [],
  backchannel: {
    enabled: true,
    baseUrl: "http://host.docker.internal:1234/v1",
    model: "auto",
    apiKey: "",
    intervalMs: 2000,
    maxParallel: 2,
    speakAfterMs: 700,
  },
  backchannels: [],
  backchannelQueue: [],
  backchannelMessage: "Backchannel ready",
  message: supported ? "Ready" : "Speech recognition is unavailable in this browser.",
});

export const setStatus = (state: AppState, status: ListeningStatus, message = state.message): AppState =>
  ({ ...state, status, message });

export const setNow = (state: AppState, nowMs: number): AppState => {
  if (nowMs - state.lastWarmthAtMs < 1000) return { ...state, nowMs };
  return {
    ...state,
    nowMs,
    warmthHistory: [...state.warmthHistory, warmthScore(state)].slice(-24),
    lastWarmthAtMs: nowMs,
    activityHistory: [...state.activityHistory, activityPoint(state, nowMs)].slice(-48),
    lastActivityAtMs: nowMs,
  };
};

export const setAudio = (
  state: AppState,
  audioLevel: number,
  audioBands: readonly number[],
  nowMs = Date.now(),
): AppState => ({
  ...state,
  audioLevel,
  audioBands,
  speechMs: audioLevel > 8 ? state.speechMs + Math.min(250, Math.max(0, nowMs - state.lastAudioAtMs)) : state.speechMs,
  lastAudioAtMs: nowMs,
  nowMs,
});

export const setLanguage = (state: AppState, language: string): AppState => ({ ...state, language });

export const setSilenceMs = (state: AppState, silenceMs: number): AppState => ({ ...state, silenceMs });

export const setBackchannel = (state: AppState, patch: Partial<BackchannelSettings>): AppState =>
  ({ ...state, backchannel: { ...state.backchannel, ...patch } });

export const addAssistantMessage = (
  state: AppState,
  reply: BackchannelResponse,
): AppState => ({
  ...state,
  activeUserMessageId: undefined,
  chatMessages: [...state.chatMessages, {
    messageId: reply.id,
    role: "assistant" as const,
    text: reply.text,
    atMs: Date.parse(reply.receivedAt),
  }].slice(-60),
});

const updateUserMessage = (
  state: AppState,
  messageId: string,
  text: string,
  atMs: number,
  isFinal: boolean,
): AppState["chatMessages"] => {
  const exists = state.chatMessages.some((item) => item.messageId === messageId);
  if (!exists) {
    return [...state.chatMessages, {
      messageId,
      role: "user",
      text: isFinal ? text : "",
      draftText: isFinal ? undefined : text,
      atMs,
    }];
  }

  return state.chatMessages.map((item) => {
    if (item.messageId !== messageId || item.role !== "user") return item;
    return isFinal
      ? { ...item, text: normalizeTranscript(`${item.text} ${text}`), draftText: undefined, atMs }
      : { ...item, draftText: text, atMs };
  });
};

export const applySpeechEvent = (state: AppState, event: SpeechEvent): AppState => {
  if (event.type === "error") {
    return event.recoverable ? { ...state, message: event.message } : setStatus(state, "error", event.message);
  }

  const text = normalizeTranscript(event.text);
  if (!text) return state;
  const messageId = state.activeUserMessageId ?? createId("user");

  const base = {
    ...state,
    nowMs: event.atMs,
    activeUserMessageId: messageId,
    chatMessages: updateUserMessage(state, messageId, text, event.atMs, event.isFinal),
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
  const text = normalizeTranscript(`${state.currentSegment} ${state.interimTranscript}`);
  if (!state.lastSpeechAtMs || text.length < minimum) {
    return {
      ...state,
      activeUserMessageId: undefined,
      currentSegment: "",
      interimTranscript: "",
      segmentStartedAtMs: undefined,
    };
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
    activeUserMessageId: undefined,
    segments: [...state.segments, segment],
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
