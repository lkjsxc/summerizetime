import assert from "node:assert/strict";
import test from "node:test";
import { parseGeminiSummary } from "../dist/server/gemini.js";

const validText = JSON.stringify({
  title: "Parse time!",
  overview: "A valid summary.",
  evidence: ["valid cue"],
  suggestions: ["valid action"],
  scores: {
    nonSilenceScore: 82,
    emotionWarmth: 50,
    energyTemperature: 50,
    communicationClarity: 90,
    naturalness: 80,
    silenceFit: 75,
    confidence: 70,
  },
});

test("parses valid Gemini summary text", () => {
  assert.equal(parseGeminiSummary(validText).title, "Parse time!");
});

test("labels invalid Gemini JSON as invalid summary", () => {
  assert.throws(() => parseGeminiSummary("{"), /invalid_summary/);
});
