import assert from "node:assert/strict";
import test from "node:test";
import { validateMomentSummary, validateSummaryRequest } from "../dist/shared/validation.js";

const validSummary = {
  title: "Reflection time!",
  overview: "A short overview.",
  evidence: ["one cue"],
  suggestions: ["one action"],
  scores: {
    nonSilenceScore: 82,
    emotionWarmth: 50,
    energyTemperature: 45,
    communicationClarity: 70,
    naturalness: 80,
    silenceFit: 75,
    confidence: 60,
  },
};

test("validates summary shape", () => {
  assert.equal(validateMomentSummary(validSummary).ok, true);
});

test("rejects bad summary title", () => {
  assert.equal(validateMomentSummary({ ...validSummary, title: "Reflection" }).ok, false);
});

test("validates summary request", () => {
  const result = validateSummaryRequest({
    sessionId: "session",
    segmentId: "segment",
    startedAtMs: 10,
    endedAtMs: 20,
    language: "ja-JP",
    silenceMs: 10000,
    transcript: "hello",
    rawCharacterCount: 5,
  });

  assert.equal(result.ok, true);
});
