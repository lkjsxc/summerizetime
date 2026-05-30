import { summarizeSegment } from "./api.js";
import { isSilenceReady } from "./silence.js";
import { createSpeechController, supportsSpeechRecognition } from "./speech.js";
import {
  applySpeechEvent,
  initialState,
  sealSegment,
  setLanguage,
  setSilenceMs,
  setStatus,
  updateSegment,
} from "./state.js";
import type { AppState } from "./types.js";
import { render } from "./view.js";

let state: AppState = initialState(supportsSpeechRecognition());
let controller: ReturnType<typeof createSpeechController> | undefined;

const commit = (next: AppState): void => {
  state = next;
  render(state);
  bind();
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

commit(state);
