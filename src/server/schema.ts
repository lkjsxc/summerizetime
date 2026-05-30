export const momentSummaryJsonSchema = {
  type: "object",
  properties: {
    title: { type: "string" },
    overview: { type: "string" },
    evidence: { type: "array", items: { type: "string" } },
    suggestions: { type: "array", items: { type: "string" } },
    scores: {
      type: "object",
      properties: {
        nonSilenceScore: { type: "integer" },
        emotionWarmth: { type: "integer" },
        energyTemperature: { type: "integer" },
        communicationClarity: { type: "integer" },
        naturalness: { type: "integer" },
        silenceFit: { type: "integer" },
        confidence: { type: "integer" },
      },
      required: [
        "nonSilenceScore",
        "emotionWarmth",
        "energyTemperature",
        "communicationClarity",
        "naturalness",
        "silenceFit",
        "confidence",
      ],
    },
  },
  required: ["title", "overview", "evidence", "suggestions", "scores"],
} as const;
