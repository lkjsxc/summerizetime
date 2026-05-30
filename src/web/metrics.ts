import type { AppState } from "./types.js";

export const warmthScore = (state: AppState): number =>
  Math.min(95, Math.max(
    state.summaries[0]?.summary.scores.emotionWarmth ?? 0,
    35 + state.speechMs / 500 + state.backchannels.length * 1.5,
  ));

export const activityPoint = (state: AppState, nowMs: number) => {
  const recent = state.chatMessages.filter((item) => nowMs - item.atMs < 6000);
  const volume = (role: "user" | "assistant") =>
    recent.filter((item) => item.role === role).reduce((sum, item) => sum + item.text.length, 0);
  return { atMs: nowMs, userVolume: volume("user"), aiVolume: volume("assistant") };
};
