import { GoogleGenAI } from "@google/genai";
import { validateMomentSummary } from "../shared/validation.js";
import type { AppConfig } from "./config.js";
import { momentSummaryJsonSchema } from "./schema.js";
import type { MomentSummary, SummaryRequest } from "../shared/types.js";

export type Summarizer = (request: SummaryRequest) => Promise<MomentSummary>;

export const parseGeminiSummary = (text: string | undefined): MomentSummary => {
  try {
    const parsed: unknown = JSON.parse(text ?? "{}");
    const validated = validateMomentSummary(parsed);
    if (!validated.ok) throw new Error(validated.error);
    return validated.value;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid JSON";
    throw new Error(`invalid_summary:${message}`);
  }
};

const buildPrompt = (request: SummaryRequest): string => `
Summarize this spoken moment in ${request.language}.

Rules:
- Return the structured JSON object requested by the schema.
- The title must be short and end exactly with "time!".
- Evidence must come only from this segment.
- Scores are descriptive, not medical or diagnostic.
- Use integer scores from 0 to 100.
- scores.nonSilenceScore rates how continuously the speaker talked before the silence boundary.
- A high nonSilenceScore means the speaker sustained speech without long pauses until the boundary.
- Silence threshold used: ${request.silenceMs}ms.
- Segment duration: ${Math.max(0, request.endedAtMs - request.startedAtMs)}ms.

Transcript:
${request.transcript}
`;

export const createGeminiSummarizer = (config: AppConfig): Summarizer => {
  if (!config.geminiApiKey) {
    return async () => {
      throw new Error("missing_config:GEMINI_API_KEY is required");
    };
  }

  const ai = new GoogleGenAI({ apiKey: config.geminiApiKey });

  return async (request) => {
    const response = await ai.models.generateContent({
      model: config.geminiModel,
      contents: buildPrompt(request),
      config: {
        responseMimeType: "application/json",
        responseJsonSchema: momentSummaryJsonSchema,
        temperature: 0.2,
        maxOutputTokens: 1600,
      },
    });

    return parseGeminiSummary(response.text);
  };
};
