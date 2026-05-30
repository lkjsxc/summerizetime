import type { IncomingMessage, ServerResponse } from "node:http";
import { publicConfig, type AppConfig } from "./config.js";
import { serveStatic } from "./static.js";
import type { Summarizer } from "./gemini.js";
import { requestBackchannel } from "./backchannel.js";
import {
  validateBackchannelRequest,
  validateMomentSummary,
  validateSummaryRequest,
} from "../shared/validation.js";
import type { ApiError, SummaryResponse } from "../shared/types.js";

const sendJson = (
  response: ServerResponse,
  status: number,
  body: unknown,
): void => {
  response.writeHead(status, { "content-type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(body));
};

const readBody = async (request: IncomingMessage): Promise<unknown> => {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(Buffer.from(chunk));
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
  } catch {
    throw new Error("bad_request:Invalid JSON");
  }
};

const errorBody = (code: ApiError["code"], message: string): { error: ApiError } => ({
  error: { code, message },
});

const mapError = (error: unknown): { status: number; body: { error: ApiError } } => {
  const message = error instanceof Error ? error.message : String(error);

  if (message.startsWith("missing_config:")) {
    return { status: 503, body: errorBody("missing_config", message.split(":")[1] ?? message) };
  }

  if (message.startsWith("bad_request:")) {
    return { status: 400, body: errorBody("bad_request", message.split(":")[1] ?? message) };
  }

  if (message.startsWith("invalid_summary:")) {
    return { status: 502, body: errorBody("invalid_summary", message.split(":")[1] ?? message) };
  }

  if (message.startsWith("backchannel:")) {
    return { status: 502, body: errorBody("gateway_error", `Backchannel failed: ${message.slice(12)}`) };
  }

  console.error("gateway failed", message);
  return { status: 502, body: errorBody("gateway_error", "Upstream request failed") };
};

export const createHandler =
  (config: AppConfig, summarize: Summarizer) => {
    const cache = new Map<string, SummaryResponse>();

    return async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
      const path = new URL(request.url ?? "/", "http://localhost").pathname;

      if (request.method === "GET" && path === "/api/config") {
        sendJson(response, 200, publicConfig(config));
        return;
      }

      if (request.method === "POST" && path === "/api/summarize") {
        try {
          const body = await readBody(request);
          const validated = validateSummaryRequest(body);
          if (!validated.ok) {
            sendJson(response, 400, errorBody("bad_request", validated.error));
            return;
          }

          const cacheKey = `${validated.value.sessionId}:${validated.value.segmentId}`;
          const cached = cache.get(cacheKey);
          if (cached) {
            sendJson(response, 200, cached);
            return;
          }

          const summary = await summarize(validated.value);
          const checked = validateMomentSummary(summary);
          if (!checked.ok) throw new Error(`invalid_summary:${checked.error}`);

          const reply: SummaryResponse = {
            sessionId: validated.value.sessionId,
            segmentId: validated.value.segmentId,
            receivedAt: new Date().toISOString(),
            model: config.geminiModel,
            inputCharacters: validated.value.transcript.length,
            summary: checked.value,
          };
          cache.set(cacheKey, reply);
          sendJson(response, 200, reply);
        } catch (error) {
          const mapped = mapError(error);
          sendJson(response, mapped.status, mapped.body);
        }
        return;
      }

      if (request.method === "POST" && path === "/api/backchannel") {
        try {
          const body = await readBody(request);
          const validated = validateBackchannelRequest(body);
          if (!validated.ok) {
            sendJson(response, 400, errorBody("bad_request", validated.error));
            return;
          }

          sendJson(response, 200, await requestBackchannel(config, validated.value));
        } catch (error) {
          const mapped = mapError(error);
          sendJson(response, mapped.status, mapped.body);
        }
        return;
      }

      if (serveStatic(request, response)) return;
      sendJson(response, 404, errorBody("not_found", "Route not found"));
    };
  };
