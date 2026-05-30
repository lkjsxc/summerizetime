import { err, ok, type Result } from "./result.js";
import type { BackchannelRequest, BackchannelTurn, MomentSummary, Scores, SummaryRequest } from "./types.js";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNonEmptyString = (value: unknown): value is string => {
  if (typeof value !== "string") return false;
  return value.trim().length > 0;
};

const isNumberInRange = (value: unknown): value is number => {
  if (typeof value !== "number") return false;
  return Number.isInteger(value) && value >= 0 && value <= 100;
};

const isStringArray = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every(isNonEmptyString);

export const validateScores = (value: unknown): Result<Scores, string> => {
  if (!isRecord(value)) return err("scores must be an object");

  const score = {
    nonSilenceScore: value.nonSilenceScore,
    emotionWarmth: value.emotionWarmth,
    energyTemperature: value.energyTemperature,
    communicationClarity: value.communicationClarity,
    naturalness: value.naturalness,
    silenceFit: value.silenceFit,
    confidence: value.confidence,
  };

  const invalid = Object.entries(score).find(([, v]) => !isNumberInRange(v));
  return invalid ? err(`${invalid[0]} must be an integer from 0 to 100`) : ok(score as Scores);
};

export const validateMomentSummary = (
  value: unknown,
): Result<MomentSummary, string> => {
  if (!isRecord(value)) return err("summary must be an object");

  if (!isNonEmptyString(value.title)) return err("title is required");
  if (!value.title.endsWith("time!")) return err("title must end with time!");
  if (!isNonEmptyString(value.overview)) return err("overview is required");
  if (!isStringArray(value.evidence)) return err("evidence must be strings");
  if (!isStringArray(value.suggestions)) return err("suggestions must be strings");

  const scores = validateScores(value.scores);
  if (!scores.ok) return scores;

  return ok({
    title: value.title,
    overview: value.overview,
    evidence: value.evidence,
    suggestions: value.suggestions,
    scores: scores.value,
  });
};

export const validateSummaryRequest = (
  value: unknown,
): Result<SummaryRequest, string> => {
  if (!isRecord(value)) return err("request must be an object");

  const sessionId = value.sessionId;
  const segmentId = value.segmentId;
  const language = value.language;
  const transcript = value.transcript;
  const startedAtMs = value.startedAtMs;
  const endedAtMs = value.endedAtMs;
  const silenceMs = value.silenceMs;
  const rawCharacterCount = value.rawCharacterCount;

  if (!isNonEmptyString(sessionId)) return err("sessionId is required");
  if (!isNonEmptyString(segmentId)) return err("segmentId is required");
  if (!isNonEmptyString(language)) return err("language is required");
  if (!isNonEmptyString(transcript)) return err("transcript is required");
  if (typeof startedAtMs !== "number") return err("startedAtMs must be a number");
  if (typeof endedAtMs !== "number") return err("endedAtMs must be a number");
  if (endedAtMs < startedAtMs) return err("endedAtMs must be after startedAtMs");
  if (typeof silenceMs !== "number" || silenceMs < 500) return err("silenceMs is too low");
  if (typeof rawCharacterCount !== "number" || rawCharacterCount < 1) {
    return err("rawCharacterCount must be positive");
  }

  return ok({
    sessionId,
    segmentId,
    startedAtMs,
    endedAtMs,
    language,
    silenceMs,
    transcript,
    rawCharacterCount,
  });
};

const isHttpUrl = (value: string): boolean => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

export const validateBackchannelRequest = (
  value: unknown,
): Result<BackchannelRequest, string> => {
  if (!isRecord(value)) return err("request must be an object");

  const sessionId = value.sessionId;
  const language = value.language;
  const transcript = value.transcript;
  const baseUrl = value.baseUrl;
  const model = value.model;
  const apiKey = value.apiKey;
  const recentMessages = value.recentMessages;

  if (!isNonEmptyString(sessionId)) return err("sessionId is required");
  if (!isNonEmptyString(language)) return err("language is required");
  if (!isNonEmptyString(transcript)) return err("transcript is required");
  if (!isNonEmptyString(baseUrl) || !isHttpUrl(baseUrl)) return err("baseUrl must be http or https");
  if (!isNonEmptyString(model)) return err("model is required");
  if (apiKey !== undefined && typeof apiKey !== "string") return err("apiKey must be a string");
  if (recentMessages !== undefined && !Array.isArray(recentMessages)) {
    return err("recentMessages must be an array");
  }

  return ok({
    sessionId,
    language,
    transcript,
    recentMessages: recentMessages?.filter(isBackchannelTurn).slice(-10),
    baseUrl,
    model,
    apiKey: apiKey || undefined,
  });
};

const isBackchannelTurn = (value: unknown): value is BackchannelTurn =>
  isRecord(value) &&
  (value.role === "user" || value.role === "assistant") &&
  isNonEmptyString(value.text);
