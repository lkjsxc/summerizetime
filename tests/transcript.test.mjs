import assert from "node:assert/strict";
import test from "node:test";
import { compactTranscript, normalizeTranscript, toSummaryRequest } from "../dist/shared/transcript.js";

test("normalizes whitespace", () => {
  assert.equal(normalizeTranscript("  hello\n\nworld\t "), "hello world");
});

test("compacts long text deterministically", () => {
  const input = `${"a".repeat(80)} ${"b".repeat(80)} ${"c".repeat(80)}`;
  const compacted = compactTranscript(input, 90);

  assert.ok(compacted.text.length <= 90);
  assert.ok(compacted.text.includes("[...omitted middle speech...]"));
  assert.equal(compacted.rawCharacterCount, input.length);
});

test("builds summary request with compacted text", () => {
  const request = toSummaryRequest(
    {
      sessionId: "s",
      segmentId: "g",
      startedAtMs: 1,
      endedAtMs: 2,
      language: "ja-JP",
      silenceMs: 10000,
      transcript: " hello ",
    },
    100,
  );

  assert.equal(request.transcript, "hello");
  assert.equal(request.rawCharacterCount, 5);
});
