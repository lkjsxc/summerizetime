import type { AppState } from "./types.js";

export const isBackchannelReady = (state: AppState, nowMs: number): boolean => {
  const hasSpeech = Boolean(state.currentSegment || state.interimTranscript || state.finalTranscript);
  const insideSilenceWindow =
    state.lastSpeechAtMs !== undefined && nowMs - state.lastSpeechAtMs < state.silenceMs;

  return state.status === "listening" && state.backchannel.enabled && hasSpeech && insideSilenceWindow;
};
