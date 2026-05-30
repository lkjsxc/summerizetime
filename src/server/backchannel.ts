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
  return singleLine.length > 90 ? singleLine.slice(0, 90).trim() : singleLine;
};

const extractTopic = (input: string): string => {
  const recent = input.replace(/\s+/g, " ").split(/[。！？!?]/).filter(Boolean).at(-1) ?? input;
  if (/返答|相槌/.test(recent)) return "返答の自然さ";
  if (/温かさ/.test(recent)) return "温かさの推移";
  if (/タイムライン|アクティビティ/.test(recent)) return "会話量の見え方";
  return recent
    .replace(/(してください|してほしいです|したいです|なんとか|現状|かなり|イマイチ|ひどい)/g, "")
    .replace(/(という点が気になっているんだよね|という点が気になっているんだね|みたいな)/g, "")
    .replace(/[、,。.\s]+$/g, "")
    .trim()
    .slice(-26);
};

const hashText = (value: string): number =>
  [...value].reduce((sum, char) => sum + char.charCodeAt(0), 0);

const fallbackBackchannel = (input: string): string => {
  const topic = extractTopic(input) || "その話";
  const options = [
    `なるほど、${topic}の違和感はたしかに体験を左右しそう。`,
    `うん、${topic}は今の流れだとかなり大事なところだね。`,
    `そっか、${topic}が自然に見えるかで印象が変わりそう。`,
    `聞いてるよ、${topic}の調整はもう少し詰める価値がありそう。`,
  ];
  return options[hashText(input) % options.length] ?? options[0];
};

const weakBackchannel = (value: string): boolean =>
  /という点が気になって|もう少し聞かせて|^うん$|^なるほど$|^そっか$/.test(value);

const prompt = (language: string): string =>
  [
    `You are a fast ${language} listener.`,
    "Reply with one warm, specific listener response in Japanese.",
    "Use 28 to 70 Japanese characters and vary the wording each time.",
    "React to a concrete topic from the latest speech; do not merely mirror it.",
    "Never use: という点が気になっているんだね, もう少し聞かせて.",
    "Output only the response.",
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
          temperature: 0.45,
          max_tokens: 256,
          stream: false,
        }),
      });

      if (!response.ok) throw new Error(String(response.status));

      const body = (await response.json()) as ChatResponse;
      const choice = body.choices?.[0];
      const text = choice?.message?.content ?? choice?.text ?? "";
      const cleaned = cleanBackchannel(text);
      const safeText = !cleaned || weakBackchannel(cleaned) ? fallbackBackchannel(request.transcript) : cleaned;
      return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
        text: safeText,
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
