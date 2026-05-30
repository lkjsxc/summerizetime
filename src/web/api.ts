import { toSummaryRequest } from "../shared/transcript.js";
import type { BackchannelResponse, SummaryResponse } from "../shared/types.js";
import type { AppState, ClientSegment } from "./types.js";

const messageText = (message: AppState["chatMessages"][number]): string =>
  [message.text, message.draftText].filter(Boolean).join(" ").trim();

export const summarizeSegment = async (
  state: AppState,
  segment: ClientSegment,
): Promise<SummaryResponse> => {
  const request = toSummaryRequest({
    sessionId: state.sessionId,
    segmentId: segment.segmentId,
    startedAtMs: segment.startedAtMs,
    endedAtMs: segment.endedAtMs,
    language: state.language,
    silenceMs: state.silenceMs,
    transcript: segment.text,
  });

  const response = await fetch("/api/summarize", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(request),
  });

  const body = (await response.json()) as SummaryResponse | { error: { message: string } };
  if (!response.ok) {
    const message = "error" in body ? body.error.message : "Summary request failed";
    throw new Error(message);
  }

  return body as SummaryResponse;
};

export const requestBackchannel = async (
  state: AppState,
): Promise<BackchannelResponse> => {
  const response = await fetch("/api/backchannel", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      sessionId: state.sessionId,
      language: state.language,
      transcript: state.currentSegment || state.interimTranscript || state.finalTranscript,
      recentMessages: state.chatMessages.slice(-8).map((message) => ({
        role: message.role,
        text: messageText(message),
      })).filter((message) => message.text.length > 0),
      baseUrl: state.backchannel.baseUrl,
      model: state.backchannel.model,
      apiKey: state.backchannel.apiKey || undefined,
    }),
  });

  const body = (await response.json()) as BackchannelResponse | { error: { message: string } };
  if (!response.ok) {
    const message = "error" in body ? body.error.message : "Backchannel request failed";
    throw new Error(message);
  }

  return body as BackchannelResponse;
};
