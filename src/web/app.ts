import { requestBackchannel, summarizeSegment } from "./api.js";
import { backchannelContext, isBackchannelReady, shouldReleaseBackchannel } from "./backchannel.js";
import { isSilenceReady } from "./silence.js";
import { createSpeechController, supportsSpeechRecognition } from "./speech.js";
import {
  applySpeechEvent,
  addAssistantMessage,
  initialState,
  sealSegment,
  setLanguage,
  setBackchannel,
  setSilenceMs,
  setStatus,
  updateSegment,
} from "./state.js";
import type { AppState } from "./types.js";
import { render } from "./view.js";

let state: AppState = initialState(supportsSpeechRecognition());
let controller: ReturnType<typeof createSpeechController> | undefined;
let backchannelInFlight = 0;
let lastBackchannelAtMs = 0;

const scrollConversationToLatest = (): void => {
  requestAnimationFrame(() => {
    const feed = document.querySelector<HTMLElement>(".conversation-feed");
    if (feed) feed.scrollTop = feed.scrollHeight;
  });
};

const commit = (next: AppState): void => {
  state = next;
  render(state);
  bind();
  scrollConversationToLatest();
};

const submitPending = async (): Promise<void> => {
  const segment = state.segments.find((item) => item.status === "pending");
  if (!segment) return;

  commit(updateSegment(state, segment.segmentId, { status: "sent" }));

  try {
    const summary = await summarizeSegment(state, segment);
    commit({
      ...state,
      summaries: [summary, ...state.summaries],
      status: controller ? "listening" : "idle",
      message: controller ? "Listening" : "Ready",
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Summary failed";
    commit(updateSegment(setStatus(state, "error", message), segment.segmentId, { status: "failed", error: message }));
  }
};

const retry = (segmentId: string): void => {
  commit(updateSegment(setStatus(state, "summarizing", "Retrying summary"), segmentId, {
    status: "pending",
    error: undefined,
  }));
  void submitPending();
};

const loadPublicConfig = async (): Promise<void> => {
  const response = await fetch("/api/config");
  const config = await response.json() as {
    backchannel?: { baseUrl?: string; model?: string };
  };

  if (!config.backchannel) return;
  commit(setBackchannel(state, {
    baseUrl: config.backchannel.baseUrl ?? state.backchannel.baseUrl,
    model: config.backchannel.model ?? state.backchannel.model,
  }));
};

const submitBackchannel = async (): Promise<void> => {
  if (backchannelInFlight >= state.backchannel.maxParallel) return;
  const context = backchannelContext(state);
  if (!context) return;
  backchannelInFlight += 1;

  try {
    const reply = await requestBackchannel({ ...state, currentSegment: context });
    commit({
      ...state,
      backchannelQueue: [...state.backchannelQueue, reply].slice(-8),
      backchannelMessage: `${state.backchannelQueue.length + 1} ready`,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Backchannel failed";
    commit({ ...state, backchannelMessage: message });
  } finally {
    backchannelInFlight -= 1;
  }
};

const releaseBackchannel = (): void => {
  const [next, ...rest] = state.backchannelQueue;
  if (!next) return;
  const withAssistant = addAssistantMessage(state, next);

  commit({
    ...withAssistant,
    backchannels: [next, ...withAssistant.backchannels].slice(0, 24),
    backchannelQueue: rest,
    backchannelMessage: `${rest.length} ready`,
  });
};

const start = (): void => {
  controller = createSpeechController(
    state.language,
    (event) => commit(applySpeechEvent(state, event)),
    () => state.status === "listening",
  );
  controller?.start();
  commit(setStatus(state, "listening", "Listening"));
};

const stop = (): void => {
  controller?.stop();
  controller = undefined;
  commit(setStatus(state, "idle", "Ready"));
};

const bind = (): void => {
  document.querySelector("#toggle")?.addEventListener("click", () => {
    state.status === "listening" ? stop() : start();
  });

  document.querySelector("#language")?.addEventListener("change", (event) => {
    commit(setLanguage(state, (event.target as HTMLSelectElement).value));
  });

  document.querySelector("#silence")?.addEventListener("input", (event) => {
    commit(setSilenceMs(state, Number((event.target as HTMLInputElement).value)));
  });

  document.querySelector("#backchannel-enabled")?.addEventListener("change", (event) => {
    commit(setBackchannel(state, { enabled: (event.target as HTMLInputElement).checked }));
  });

  document.querySelector("#backchannel-base")?.addEventListener("change", (event) => {
    commit(setBackchannel(state, { baseUrl: (event.target as HTMLInputElement).value }));
  });

  document.querySelector("#backchannel-model")?.addEventListener("change", (event) => {
    commit(setBackchannel(state, { model: (event.target as HTMLInputElement).value }));
  });

  document.querySelector("#backchannel-key")?.addEventListener("change", (event) => {
    commit(setBackchannel(state, { apiKey: (event.target as HTMLInputElement).value }));
  });

  document.querySelector("#backchannel-parallel")?.addEventListener("change", (event) => {
    commit(setBackchannel(state, { maxParallel: Number((event.target as HTMLInputElement).value) }));
  });

  document.querySelector("#backchannel-gap")?.addEventListener("change", (event) => {
    commit(setBackchannel(state, { speakAfterMs: Number((event.target as HTMLInputElement).value) }));
  });

  document.querySelectorAll<HTMLButtonElement>("[data-retry]").forEach((button) => {
    button.addEventListener("click", () => retry(button.dataset.retry ?? ""));
  });
};

setInterval(() => {
  const now = Date.now();
  if (!isSilenceReady(state, now)) return;
  commit(sealSegment(state, now));
  void submitPending();
}, 500);

setInterval(() => {
  const now = Date.now();
  if (!isBackchannelReady(state, now)) return;
  if (now - lastBackchannelAtMs < state.backchannel.intervalMs) return;
  lastBackchannelAtMs = now;
  void submitBackchannel();
}, 200);

setInterval(() => {
  if (shouldReleaseBackchannel(state, Date.now())) releaseBackchannel();
}, 120);

commit(state);
void loadPublicConfig();
