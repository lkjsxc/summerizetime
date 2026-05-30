import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { requestBackchannel } from "../dist/server/backchannel.js";

const config = {
  port: 0,
  geminiApiKey: undefined,
  geminiModel: "test-model",
  backchannelBaseUrl: "unused",
  backchannelModel: "unused",
  backchannelApiKey: undefined,
};

const withChatServer = async (handler, run) => {
  const server = createServer(handler);
  await new Promise((resolve) => server.listen(0, resolve));
  const address = server.address();

  try {
    await run(`http://127.0.0.1:${address.port}/v1`);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
};

test("requests one OpenAI-compatible backchannel", async () => {
  await withChatServer((request, response) => {
    assert.equal(request.url, "/v1/chat/completions");
    request.on("data", (chunk) => {
      const body = JSON.parse(String(chunk));
      assert.equal(body.max_tokens, 256);
      assert.equal(body.temperature, 0.45);
    });
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ choices: [{ message: { content: "うん、聞いてるよ" } }] }));
  }, async (baseUrl) => {
    const result = await requestBackchannel(config, {
      sessionId: "s",
      language: "ja-JP",
      transcript: "今日は話しています",
      baseUrl,
      model: "fast-listener",
    });

    assert.equal(result.text, "うん、聞いてるよ");
    assert.equal(result.model, "fast-listener");
  });
});

test("trims long backchannels", async () => {
  await withChatServer((_request, response) => {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ choices: [{ message: { content: "あ".repeat(140) } }] }));
  }, async (baseUrl) => {
    const result = await requestBackchannel(config, {
      sessionId: "s",
      language: "ja-JP",
      transcript: "長い相槌のテスト",
      baseUrl,
      model: "fast-listener",
    });

    assert.equal(result.text.length, 90);
  });
});

test("resolves auto model from OpenAI-compatible models endpoint", async () => {
  await withChatServer((request, response) => {
    response.writeHead(200, { "content-type": "application/json" });
    if (request.url === "/v1/models") {
      response.end(JSON.stringify({ data: [{ id: "loaded-model" }] }));
      return;
    }

    response.end(JSON.stringify({ choices: [{ message: { content: "なるほど" } }] }));
  }, async (baseUrl) => {
    const result = await requestBackchannel(config, {
      sessionId: "s",
      language: "ja-JP",
      transcript: "auto model test",
      baseUrl,
      model: "auto",
    });

    assert.equal(result.model, "loaded-model");
    assert.equal(result.text, "なるほど");
  });
});
