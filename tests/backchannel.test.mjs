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
      assert.equal(body.temperature, 0.7);
      assert.equal(body.presence_penalty, 0.35);
      assert.equal(body.messages[0].content.includes("zero-shot"), true);
      assert.equal(body.messages[0].content.includes("polite"), true);
      assert.equal(body.messages[0].content.includes("丁寧語"), true);
      assert.equal(body.messages[0].content.includes("such as"), false);
      assert.equal(body.messages[1].content.includes("Recent turns:"), true);
      assert.equal(body.messages[1].content.includes("USER: 前の話"), true);
    });
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ choices: [{ message: { content: "はい、その流れは自然に続けやすいですね。" } }] }));
  }, async (baseUrl) => {
    const result = await requestBackchannel(config, {
      sessionId: "s",
      language: "ja-JP",
      transcript: "今日は話しています",
      recentMessages: [{ role: "user", text: "前の話" }],
      baseUrl,
      model: "fast-listener",
    });

    assert.equal(result.text, "はい、その流れは自然に続けやすいですね。");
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

    response.end(JSON.stringify({ choices: [{ message: { content: "なるほど、その流れは自然に進んでいますね。" } }] }));
  }, async (baseUrl) => {
    const result = await requestBackchannel(config, {
      sessionId: "s",
      language: "ja-JP",
      transcript: "auto model test",
      baseUrl,
      model: "auto",
    });

    assert.equal(result.model, "loaded-model");
    assert.equal(result.text, "なるほど、その流れは自然に進んでいますね。");
  });
});

test("replaces casual listener wording with polite wording", async () => {
  await withChatServer((_request, response) => {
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

    assert.equal(result.text.includes("聞いてるよ"), false);
    assert.ok(/です|ます|ですね|ください/.test(result.text));
  });
});

test("replaces repetitive local-model fallback phrases", async () => {
  await withChatServer((_request, response) => {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ choices: [{ message: { content: "という点が気になっているんだね。" } }] }));
  }, async (baseUrl) => {
    const result = await requestBackchannel(config, {
      sessionId: "s",
      language: "ja-JP",
      transcript: "温かさの推移グラフをもっと自然にしたいです",
      baseUrl,
      model: "fast-listener",
    });

    assert.equal(result.text.includes("という点が気になって"), false);
    assert.ok(result.text.length > 20);
  });
});

test("uses topic names instead of copying complaint wording", async () => {
  await withChatServer((_request, response) => {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ choices: [{ message: { content: "" } }] }));
  }, async (baseUrl) => {
    const result = await requestBackchannel(config, {
      sessionId: "s",
      language: "ja-JP",
      transcript: "という点が気になっているんだよねみたいな返答はやめたいです",
      baseUrl,
      model: "fast-listener",
    });

    assert.equal(result.text.includes("という点"), false);
    assert.ok(result.text.includes("返答の自然さ"));
  });
});

test("does not use old discomfort fallback wording", async () => {
  await withChatServer((_request, response) => {
    response.writeHead(200, { "content-type": "application/json" });
    response.end(JSON.stringify({ choices: [{ message: { content: "" } }] }));
  }, async (baseUrl) => {
    const result = await requestBackchannel(config, {
      sessionId: "s",
      language: "ja-JP",
      transcript: "話の流れをまともに認識せず定型文なのでzero-shotにしたいです",
      baseUrl,
      model: "fast-listener",
    });

    assert.equal(result.text.includes("違和感"), false);
    assert.ok(result.text.includes("直前の意図"));
    assert.ok(result.text.endsWith("ですね。"));
  });
});
