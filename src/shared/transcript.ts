import type { SummaryRequest } from "./types.js";

export type CompactedTranscript = {
  readonly text: string;
  readonly rawCharacterCount: number;
  readonly omittedCharacters: number;
};

export type SegmentDraft = {
  readonly sessionId: string;
  readonly segmentId: string;
  readonly startedAtMs: number;
  readonly endedAtMs: number;
  readonly language: string;
  readonly silenceMs: number;
  readonly transcript: string;
};

export const normalizeTranscript = (value: string): string =>
  value.replace(/\s+/g, " ").trim();

export const compactTranscript = (
  value: string,
  limit = 6000,
): CompactedTranscript => {
  const normalized = normalizeTranscript(value);

  if (normalized.length <= limit) {
    return {
      text: normalized,
      rawCharacterCount: normalized.length,
      omittedCharacters: 0,
    };
  }

  const marker = " [...omitted middle speech...] ";
  const remaining = Math.max(0, limit - marker.length);
  const headLength = Math.floor(remaining * 0.38);
  const tailLength = remaining - headLength;
  const head = normalized.slice(0, headLength).trimEnd();
  const tail = normalized.slice(normalized.length - tailLength).trimStart();
  const text = `${head}${marker}${tail}`;

  return {
    text,
    rawCharacterCount: normalized.length,
    omittedCharacters: normalized.length - text.length,
  };
};

export const toSummaryRequest = (
  draft: SegmentDraft,
  limit?: number,
): SummaryRequest => {
  const compacted = compactTranscript(draft.transcript, limit);

  return {
    sessionId: draft.sessionId,
    segmentId: draft.segmentId,
    startedAtMs: draft.startedAtMs,
    endedAtMs: draft.endedAtMs,
    language: draft.language,
    silenceMs: draft.silenceMs,
    transcript: compacted.text,
    rawCharacterCount: compacted.rawCharacterCount,
  };
};
