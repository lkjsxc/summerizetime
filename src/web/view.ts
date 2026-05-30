import type { AppState } from "./types.js";

const escapeHtml = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");

const scoreRow = (name: string, value: number): string => `
  <div class="score">
    <span>${name}</span>
    <meter min="0" max="100" value="${value}">${value}</meter>
    <strong>${value}</strong>
  </div>
`;

const summaryCard = (summary: AppState["summaries"][number]): string => `
  <article class="card">
    <header>
      <h2>${escapeHtml(summary.summary.title)}</h2>
      <small>${new Date(summary.receivedAt).toLocaleTimeString()} · ${escapeHtml(summary.model)}</small>
    </header>
    <p>${escapeHtml(summary.summary.overview)}</p>
    <h3>Evidence</h3>
    <ul>${summary.summary.evidence.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
    <h3>Suggestions</h3>
    <ul>${summary.summary.suggestions.map((item) => `<li>${escapeHtml(item)}</li>`).join("")}</ul>
    <div class="scores">
      ${scoreRow("Warmth", summary.summary.scores.emotionWarmth)}
      ${scoreRow("Energy", summary.summary.scores.energyTemperature)}
      ${scoreRow("Clarity", summary.summary.scores.communicationClarity)}
      ${scoreRow("Natural", summary.summary.scores.naturalness)}
      ${scoreRow("Silence", summary.summary.scores.silenceFit)}
      ${scoreRow("Confidence", summary.summary.scores.confidence)}
    </div>
  </article>
`;

const failedSegments = (state: AppState): string => {
  const failed = state.segments.filter((segment) => segment.status === "failed");
  if (!failed.length) return "";

  return `
    <section class="failed">
      ${failed
        .map(
          (segment) => `
            <article>
              <p>${escapeHtml(segment.error ?? "Summary failed")}</p>
              <small>${escapeHtml(segment.text)}</small>
              <button data-retry="${escapeHtml(segment.segmentId)}">Retry</button>
            </article>
          `,
        )
        .join("")}
    </section>
  `;
};

const backchannelPanel = (state: AppState): string => {
  const messages = state.backchannels
    .map(
      (item) => `
        <p class="chat assistant">
          <span>${escapeHtml(item.text)}</span>
          <small>${new Date(item.receivedAt).toLocaleTimeString()}</small>
        </p>
      `,
    )
    .join("");

  return `
    <section class="backchannel">
      <div class="chat-log">
        ${messages || "<p class=\"chat empty\">相槌がここに流れます。</p>"}
      </div>
      <small>${escapeHtml(state.backchannelMessage)}</small>
      <label>
        <input id="backchannel-enabled" type="checkbox" ${state.backchannel.enabled ? "checked" : ""}>
        Backchannel
      </label>
      <label>Endpoint
        <input id="backchannel-base" value="${escapeHtml(state.backchannel.baseUrl)}">
      </label>
      <label>Model
        <input id="backchannel-model" value="${escapeHtml(state.backchannel.model)}">
      </label>
      <label>Key
        <input id="backchannel-key" type="password" value="${escapeHtml(state.backchannel.apiKey)}">
      </label>
      <label>Parallel
        <input id="backchannel-parallel" type="number" min="1" max="6" value="${state.backchannel.maxParallel}">
      </label>
      <label>Speak gap
        <input id="backchannel-gap" type="number" min="200" max="3000" step="100" value="${state.backchannel.speakAfterMs}">
      </label>
    </section>
  `;
};

export const render = (state: AppState): void => {
  const root = document.querySelector<HTMLDivElement>("#app");
  if (!root) return;

  const listening = state.status === "listening";
  const disabled = state.status === "unsupported";
  const transcript = [state.finalTranscript, state.interimTranscript].filter(Boolean).join(" ");

  root.innerHTML = `
    <main>
      <section class="toolbar">
        <button id="toggle" ${disabled ? "disabled" : ""}>${listening ? "Stop" : "Start"}</button>
        <select id="language">
          <option value="ja-JP" ${state.language === "ja-JP" ? "selected" : ""}>Japanese</option>
          <option value="en-US" ${state.language === "en-US" ? "selected" : ""}>English</option>
        </select>
        <label>Silence
          <input id="silence" type="range" min="2000" max="20000" step="1000" value="${state.silenceMs}">
          <span>${Math.round(state.silenceMs / 1000)}s</span>
        </label>
      </section>
      <section class="status ${state.status}">${state.message}</section>
      <section class="transcript">
        <h1>non-silence-summerizer</h1>
        <p>${escapeHtml(transcript || "Transcript will appear here while listening.")}</p>
      </section>
      ${backchannelPanel(state)}
      ${failedSegments(state)}
      <section class="cards">
        ${state.summaries.length ? state.summaries.map(summaryCard).join("") : "<p>No moment cards yet.</p>"}
      </section>
    </main>
  `;
};
