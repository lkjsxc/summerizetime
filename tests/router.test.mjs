import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { createHandler } from "../dist/server/router.js";

const config = {
  port: 0,
  geminiApiKey: undefined,
  geminiModel: "test-model",
  backchannelBaseUrl: "http://127.0.0.1:1234/v1",
  backchannelModel: "auto",
  backchannelApiKey: undefined,
};

const validSummary = {
  title: "Check time!",
  overview: "The speaker is checking the system.",
  evidence: ["checking"],
  suggestions: ["Keep testing."],
  scores: {
    nonSilenceScore: 82,
    emotionWarmth: 50,
    energyTemperature: 50,
    communicationClarity: 90,
    naturalness: 80,
    silenceFit: 85,
    confidence: 75,
  },
};

const withServer = async (summarizer, run) => {
  const handler = createHandler(config, summarizer);
  const server = createServer((request, response) => {
    void handler(request, response);
  });

  await new Promise((resolve) => server.listen(0, resolve));
  const address = server.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    await run(baseUrl);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
};

test("returns sanitized public config", async () => {
  await withServer(async () => validSummary, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/config`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body, {
      model: "test-model",
      hasGeminiKey: false,
      backchannel: {
        baseUrl: "http://127.0.0.1:1234/v1",
        model: "auto",
        hasKey: false,
      },
    });
  });
});

test("serves browser assets and compiled shared modules", async () => {
  await withServer(async () => validSummary, async (baseUrl) => {
    const style = await fetch(`${baseUrl}/styles.css`);
    const shared = await fetch(`${baseUrl}/shared/transcript.js`);

    assert.equal(style.status, 200);
    assert.equal(style.headers.get("content-type"), "text/css; charset=utf-8");
    assert.equal(shared.status, 200);
    assert.equal(shared.headers.get("content-type"), "text/javascript; charset=utf-8");
  });
});

test("summarizes valid request", async () => {
  await withServer(async () => validSummary, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/summarize`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        sessionId: "s",
        segmentId: "g",
        startedAtMs: 1,
        endedAtMs: 2,
        language: "ja-JP",
        silenceMs: 10000,
        transcript: "hello",
        rawCharacterCount: 5,
      }),
    });
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.summary.title, "Check time!");
    assert.equal(body.segmentId, "g");
  });
});

test("deduplicates repeated segment ids", async () => {
  let calls = 0;
  await withServer(
    async () => {
      calls += 1;
      return validSummary;
    },
    async (baseUrl) => {
      const body = JSON.stringify({
        sessionId: "s",
        segmentId: "same",
        startedAtMs: 1,
        endedAtMs: 2,
        language: "ja-JP",
        silenceMs: 10000,
        transcript: "hello",
        rawCharacterCount: 5,
      });
      const options = { method: "POST", headers: { "content-type": "application/json" }, body };

      await fetch(`${baseUrl}/api/summarize`, options);
      await fetch(`${baseUrl}/api/summarize`, options);

      assert.equal(calls, 1);
    },
  );
});

test("rejects invalid request", async () => {
  await withServer(async () => validSummary, async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/summarize`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ transcript: "" }),
    });

    assert.equal(response.status, 400);
  });
});

test("rejects invalid summarizer output", async () => {
  await withServer(async () => ({ ...validSummary, title: "Bad" }), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/summarize`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        sessionId: "s",
        segmentId: "invalid",
        startedAtMs: 1,
        endedAtMs: 2,
        language: "ja-JP",
        silenceMs: 10000,
        transcript: "hello",
        rawCharacterCount: 5,
      }),
    });

    assert.equal(response.status, 502);
  });
});
