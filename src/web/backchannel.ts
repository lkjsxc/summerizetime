import type { AppState } from "./types.js";

export const isBackchannelReady = (state: AppState, nowMs: number): boolean => {
  const hasSpeech = Boolean(state.currentSegment || state.interimTranscript || state.finalTranscript);
  const insideSilenceWindow =
    state.lastSpeechAtMs !== undefined && nowMs - state.lastSpeechAtMs < state.silenceMs;

  return state.status === "listening" && state.backchannel.enabled && hasSpeech && insideSilenceWindow;
};

export const backchannelContext = (state: AppState): string =>
  [state.currentSegment, state.interimTranscript, state.finalTranscript]
    .filter(Boolean)
    .join(" ")
    .slice(-900);

export const shouldReleaseBackchannel = (state: AppState, nowMs: number): boolean =>
  isBackchannelReady(state, nowMs) &&
  state.backchannelQueue.length > 0 &&
  state.lastSpeechAtMs !== undefined &&
  nowMs - state.lastSpeechAtMs >= state.backchannel.speakAfterMs;

export const canReleaseBackchannelNow = (
  state: AppState,
  nowMs: number,
  lastReleasedAtMs: number,
): boolean =>
  shouldReleaseBackchannel(state, nowMs) &&
  nowMs - lastReleasedAtMs >= state.backchannel.intervalMs;
