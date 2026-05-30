import type { AppConfig } from "./config.js";
import type { BackchannelRequest, BackchannelResponse } from "../shared/types.js";

type ChatChoice = {
  readonly message?: { readonly content?: string; readonly reasoning_content?: string };
  readonly text?: string;
};

type ChatResponse = {
  readonly choices?: readonly ChatChoice[];
};

type ModelsResponse = {
  readonly data?: readonly { readonly id?: string }[];
};

const endpointFor = (baseUrl: string): string => {
  const trimmed = baseUrl.replace(/\/+$/, "");
  return trimmed.endsWith("/chat/completions") ? trimmed : `${trimmed}/chat/completions`;
};

const hostDockerUrl = (baseUrl: string): string | undefined => {
  const url = new URL(baseUrl);
  if (url.hostname !== "localhost" && url.hostname !== "127.0.0.1") return undefined;
  url.hostname = "host.docker.internal";
  return url.toString().replace(/\/$/, "");
};

const candidateBaseUrls = (baseUrl: string): readonly string[] => {
  const fallback = hostDockerUrl(baseUrl);
  return fallback && fallback !== baseUrl ? [baseUrl, fallback] : [baseUrl];
};

const modelsEndpointFor = (baseUrl: string): string => {
  const trimmed = baseUrl.replace(/\/+$/, "").replace(/\/chat\/completions$/, "");
  return `${trimmed}/models`;
};

const cleanBackchannel = (value: string): string => {
  const singleLine = value.replace(/\s+/g, " ").trim();
  return singleLine.length > 36 ? singleLine.slice(0, 36).trim() : singleLine;
};

const fallbackBackchannel = (input: string): string => {
  const options = ["うん", "なるほど", "そっか", "聞いてるよ", "いいね"];
  const index = input.length % options.length;
  return options[index] ?? "うん";
};

const prompt = (language: string): string =>
  [
    `You are a fast ${language} listener.`,
    "Reply with exactly one brief backchannel such as うん, なるほど, そっか.",
    "Output only the backchannel.",
  ].join(" ");

const resolveModel = async (
  baseUrl: string,
  requestedModel: string,
  key: string | undefined,
): Promise<string> => {
  if (requestedModel !== "auto") return requestedModel;

  const response = await fetch(modelsEndpointFor(baseUrl), {
    headers: key ? { authorization: `Bearer ${key}` } : {},
  }).catch((error: unknown) => {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(`backchannel:${message}`);
  });
  if (!response.ok) throw new Error(`backchannel:${response.status}`);

  const body = (await response.json()) as ModelsResponse;
  const model = body.data?.find((item) => item.id)?.id;
  if (!model) throw new Error("backchannel:no models available");
  return model;
};

export const requestBackchannel = async (
  config: AppConfig,
  request: BackchannelRequest,
): Promise<BackchannelResponse> => {
  const key = request.apiKey || config.backchannelApiKey;
  let lastError = "unknown failure";

  for (const baseUrl of candidateBaseUrls(request.baseUrl)) {
    try {
      const model = await resolveModel(baseUrl, request.model, key);
      const response = await fetch(endpointFor(baseUrl), {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(key ? { authorization: `Bearer ${key}` } : {}),
        },
        body: JSON.stringify({
          model,
          messages: [
            { role: "system", content: prompt(request.language) },
            { role: "user", content: request.transcript.slice(-800) },
          ],
          temperature: 0.2,
          max_tokens: 256,
          stream: false,
        }),
      });

      if (!response.ok) throw new Error(String(response.status));

      const body = (await response.json()) as ChatResponse;
      const choice = body.choices?.[0];
      const text = choice?.message?.content ?? choice?.text ?? "";
      const cleaned = cleanBackchannel(text) || fallbackBackchannel(request.transcript);
      return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        text: cleaned,
        model,
        receivedAt: new Date().toISOString(),
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      lastError = message.startsWith("backchannel:") ? message.slice(12) : message;
    }
  }

  throw new Error(`backchannel:${lastError}`);
};
