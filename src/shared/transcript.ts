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

const overlapLength = (left: string, right: string): number => {
  const max = Math.min(left.length, right.length);
  for (let length = max; length >= 4; length -= 1) {
    if (left.endsWith(right.slice(0, length))) return length;
  }
  return 0;
};

export const mergeTranscript = (base: string, incoming: string): string => {
  const left = normalizeTranscript(base);
  const right = normalizeTranscript(incoming);
  if (!left) return right;
  if (!right) return left;
  if (left === right) return left;
  if (right.startsWith(left)) return right;
  if (right.length >= 8 && left.endsWith(right)) return left;

  const overlap = overlapLength(left, right);
  const suffix = overlap > 0 ? right.slice(overlap) : right;
  return normalizeTranscript(`${left} ${suffix}`);
};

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
