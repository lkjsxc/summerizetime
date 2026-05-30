import assert from "node:assert/strict";
import test from "node:test";
import { canReleaseBackchannelNow, isBackchannelReady } from "../dist/web/backchannel.js";
import { isSilenceReady } from "../dist/web/silence.js";
import {
  addAssistantMessage,
  applySpeechEvent,
  initialState,
  sealSegment,
  setAudio,
  setNow,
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

test("does not duplicate repeated recognition text after a short pause", () => {
  const first = applySpeechEvent(listeningState(), {
    type: "speech",
    text: "今日は会議の話をしています",
    isFinal: true,
    atMs: 1000,
  });
  const repeated = applySpeechEvent(first, {
    type: "speech",
    text: "今日は会議の話をしています",
    isFinal: true,
    atMs: 2400,
  });
  const continued = applySpeechEvent(repeated, {
    type: "speech",
    text: "会議の話をしています 次に進みます",
    isFinal: true,
    atMs: 3100,
  });

  assert.equal(continued.currentSegment, "今日は会議の話をしています 次に進みます");
  assert.equal(continued.chatMessages[0].text, "今日は会議の話をしています 次に進みます");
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

test("uses a two second default backchannel request interval", () => {
  const state = applySpeechEvent(listeningState(), {
    type: "speech",
    text: "短い間隔で相槌を準備する",
    isFinal: true,
    atMs: 1000,
  });

  assert.equal(state.backchannel.intervalMs, 2000);
  assert.equal(isBackchannelReady(state, 1200), true);
});

test("releases visible backchannels no faster than every two seconds", () => {
  const state = {
    ...applySpeechEvent(listeningState(), {
      type: "speech",
      text: "相槌の間隔を確認する",
      isFinal: true,
      atMs: 1000,
    }),
    backchannelQueue: [{ id: "b", text: "うん、その話の流れはわかるよ。", model: "m", receivedAt: new Date().toISOString() }],
  };

  assert.equal(canReleaseBackchannelNow(state, 1800, 0), false);
  assert.equal(canReleaseBackchannelNow(state, 3000, 800), true);
  assert.equal(canReleaseBackchannelNow(state, 3600, 3000), false);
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

test("stores live microphone history for the waveform", () => {
  const state = setAudio(listeningState(), 22, 1250);

  assert.equal(state.audioLevel, 22);
  assert.equal(state.audioHistory.at(-1), 22);
});

test("active speech time rises from microphone audio", () => {
  const base = { ...listeningState(), lastAudioAtMs: 1000 };
  const first = setAudio(base, 20, 1250);
  const second = setAudio(first, 3, 1500);

  assert.equal(first.speechMs, 250);
  assert.equal(second.speechMs, 250);
});

test("samples user and assistant activity for line charts", () => {
  const withUser = applySpeechEvent(listeningState(), {
    type: "speech",
    text: "分析用の発話です",
    isFinal: true,
    atMs: 1000,
  });
  const withAssistant = addAssistantMessage(withUser, {
    id: "backchannel-1",
    text: "その観点は大事ですね。",
    model: "local",
    receivedAt: new Date(1500).toISOString(),
  });
  const state = setNow({ ...withAssistant, lastActivityAtMs: 0 }, 3100);

  assert.equal(state.activityHistory.length, 1);
  assert.equal(state.activityHistory[0].userVolume > 0, true);
  assert.equal(state.activityHistory[0].aiVolume > 0, true);
});
