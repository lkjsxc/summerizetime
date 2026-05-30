import type { AppState } from "./types.js";

export const isSilenceReady = (state: AppState, nowMs: number): boolean =>
  state.status === "listening" &&
  state.lastSpeechAtMs !== undefined &&
  nowMs - state.lastSpeechAtMs >= state.silenceMs &&
  `${state.currentSegment} ${state.interimTranscript}`.trim().length > 0;
