import assert from "node:assert/strict";
import test from "node:test";
import { isBackchannelReady } from "../dist/web/backchannel.js";
import { isSilenceReady } from "../dist/web/silence.js";
import {
  addAssistantMessage,
  applySpeechEvent,
  initialState,
  sealSegment,
  setAudio,
  setStatus,
} from "../dist/web/state.js";

const listeningState = () => setStatus(initialState(true), "listening");

test("starts a new user message after an assistant backchannel", () => {
  const first = applySpeechEvent(listeningState(), {
    type: "speech",
    text: "今日はいい天気ですね",
    isFinal: true,
    atMs: 1000,
  });
  const withAssistant = addAssistantMessage(first, {
    id: "backchannel-1",
    text: "うん",
    model: "local",
    receivedAt: new Date(1500).toISOString(),
  });
  const second = applySpeechEvent(withAssistant, {
    type: "speech",
    text: "散歩に行きたいです",
    isFinal: true,
    atMs: 2000,
  });

  assert.deepEqual(second.chatMessages.map((item) => item.role), ["user", "assistant", "user"]);
  assert.equal(second.chatMessages[0].text, "今日はいい天気ですね");
  assert.equal(second.chatMessages[2].text, "散歩に行きたいです");
});

test("seals interim speech after silence", () => {
  const state = applySpeechEvent(listeningState(), {
    type: "speech",
    text: "まだ確定していない発話です",
    isFinal: false,
    atMs: 1000,
  });

  assert.equal(isSilenceReady(state, 11_000), true);

  const sealed = sealSegment(state, 11_000);
  assert.equal(sealed.segments.length, 1);
  assert.equal(sealed.segments[0].text, "まだ確定していない発話です");
});

test("keeps listening while sealing a segment for summary", () => {
  const state = applySpeechEvent(listeningState(), {
    type: "speech",
    text: "要約中もマイクを止めない",
    isFinal: true,
    atMs: 1000,
  });
  const sealed = sealSegment(state, 11_000);

  assert.equal(sealed.status, "listening");
  assert.equal(sealed.segments.length, 1);
});

test("uses a one second default backchannel request interval", () => {
  const state = applySpeechEvent(listeningState(), {
    type: "speech",
    text: "短い間隔で相槌を準備する",
    isFinal: true,
    atMs: 1000,
  });

  assert.equal(state.backchannel.intervalMs, 1000);
  assert.equal(isBackchannelReady(state, 1200), true);
});

test("keeps listening on recoverable speech recognition errors", () => {
  const state = applySpeechEvent(listeningState(), {
    type: "error",
    message: "Speech recognition error: no-speech",
    recoverable: true,
  });

  assert.equal(state.status, "listening");
  assert.equal(state.message, "Speech recognition error: no-speech");
});

test("stores live microphone bands for the waveform", () => {
  const state = setAudio(listeningState(), 22, [4, 12, 44]);

  assert.equal(state.audioLevel, 22);
  assert.deepEqual(state.audioBands, [4, 12, 44]);
});
