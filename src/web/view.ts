import { warmthScore as liveWarmthScore } from "./metrics.js";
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

const formatDuration = (ms: number): string => {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
};

const silenceRemainingMs = (state: AppState): number =>
  state.lastSpeechAtMs === undefined
    ? state.silenceMs
    : Math.max(0, state.silenceMs - (state.nowMs - state.lastSpeechAtMs));

const waveBars = (state: AppState): string => {
  return state.audioBands.map((value) => {
    const height = Math.max(6, Math.min(100, value * 1.7 + state.audioLevel * .45));
    return `<i style="--h:${height}%"></i>`;
  }).join("");
};

const warmthGraph = (state: AppState): string =>
  state.warmthHistory.map((value) => `<i style="--h:${Math.max(8, value)}%"></i>`).join("");

const linePoints = (
  points: AppState["activityHistory"],
  key: "userVolume" | "aiVolume",
): string => {
  const max = Math.max(12, ...points.flatMap((point) => [point.userVolume, point.aiVolume]));
  return points.map((point, index) => {
    const x = points.length < 2 ? 98 : index / (points.length - 1) * 100;
    const y = 92 - Math.min(88, point[key] / max * 88);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
};

const summaryCard = (summary: AppState["summaries"][number]): string => `
  <article class="card summary">
    <header>
      <span>要約</span>
      <small>${new Date(summary.receivedAt).toLocaleTimeString()} · ${escapeHtml(summary.model)}</small>
    </header>
    <h2>${escapeHtml(summary.summary.title)}</h2>
    <p>${escapeHtml(summary.summary.overview)}</p>
    <ul class="summary-list">
      ${summary.summary.evidence.map((item) => `<li>♥ ${escapeHtml(item)}</li>`).join("")}
      ${summary.summary.suggestions.map((item) => `<li>★ ${escapeHtml(item)}</li>`).join("")}
    </ul>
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

const fallbackSummary = (): string => `
  <article class="card summary empty-summary">
    <header><span>要約</span><small>沈黙を検知して生成</small></header>
    <h2>まだ要約はありません。</h2>
    <p>10秒の沈黙後、AI Studio 側で会話の意味を整理します。</p>
  </article>
`;

const failedSegments = (state: AppState): string => {
  const failed = state.segments.filter((segment) => segment.status === "failed");
  if (!failed.length) return "";
  return `<section class="failed">${failed
    .map(
      (segment) => `
        <article>
          <p>${escapeHtml(segment.error ?? "Summary failed")}</p>
          <small>${escapeHtml(segment.text)}</small>
          <button data-retry="${escapeHtml(segment.segmentId)}">Retry</button>
        </article>`,
    )
    .join("")}</section>`;
};

const chatText = (message: AppState["chatMessages"][number]): string =>
  [message.text, message.draftText].filter(Boolean).join(" ");

const chatPanel = (state: AppState): string => {
  const rows = state.chatMessages
    .map((message) => ({
      ...message,
      text: chatText(message),
      time: new Date(message.atMs).toLocaleTimeString(),
    }))
    .filter((message) => message.text.trim().length > 0)
    .slice(-18);

  return `
    <article class="card transcript-card conversation-card">
      <header><span>沈黙のない会話</span><small>${escapeHtml(state.backchannelMessage)}</small></header>
      <div class="conversation-feed" aria-live="polite">
        ${rows.length ? rows.map((row, index) => `
          <p class="bubble ${row.role}" ${index === rows.length - 1 ? "data-latest=\"true\"" : ""}>
            <small>${row.role === "user" ? "You" : "AI"} · ${escapeHtml(row.time)}</small>
            <span>${escapeHtml(row.text)}</span>
          </p>`).join("") : "<p class=\"bubble empty\"><span>話し始めると、ユーザーとAIの会話がここに流れます。</span></p>"}
      </div>
    </article>`;
};

const micLabel = (listening: boolean): string => listening ? "マイク ON" : "マイク OFF";

const activityChart = (state: AppState): string => {
  const points = state.activityHistory.length ? state.activityHistory : [{ atMs: state.nowMs, userVolume: 0, aiVolume: 0 }];
  return `
    <svg viewBox="0 0 100 100" preserveAspectRatio="none">
      <polyline class="user-line" points="${linePoints(points, "userVolume")}"></polyline>
      <polyline class="ai-line" points="${linePoints(points, "aiVolume")}"></polyline>
    </svg>`;
};

export const render = (state: AppState): void => {
  const root = document.querySelector<HTMLDivElement>("#app");
  if (!root) return;
  const listening = state.status === "listening";
  const disabled = state.status === "unsupported";
  const latestSummary = state.summaries[0];
  const remaining = silenceRemainingMs(state);
  const progress = 1 - remaining / state.silenceMs;
  const warmth = Math.round(liveWarmthScore(state));

  root.innerHTML = `
    <main class="shell">
      <section class="workspace">
        <header class="topbar">
          <h1>non-silence-summerizer</h1>
          <div class="session-pill ${listening ? "on" : "off"}">● ${micLabel(listening)} <strong>${formatDuration(state.nowMs - state.sessionStartedAtMs)}</strong></div>
          <span>♨ ${warmth}/100</span>
        </header>
        <section class="dashboard">
          <article class="card mic-card">
            <header><span>ライブマイク</span><small>${micLabel(listening)}</small></header>
            <div class="mic-row">
              <button id="toggle" class="mic-button ${listening ? "active" : ""}" ${disabled ? "disabled" : ""}>${micLabel(listening)}</button>
              <div class="wave ${state.audioLevel > 8 ? "speaking" : ""}">${waveBars(state)}</div>
            </div>
            <div class="controls">
              <select id="language"><option value="ja-JP" ${state.language === "ja-JP" ? "selected" : ""}>Japanese</option><option value="en-US" ${state.language === "en-US" ? "selected" : ""}>English</option></select>
              <label>Silence <input id="silence" type="range" min="2000" max="20000" step="1000" value="${state.silenceMs}"></label>
            </div>
          </article>
          <article class="card silence-card"><header><span>沈黙検知</span><small>${state.lastSpeechAtMs ? "カウント中" : "発話待ち"}</small></header><div class="ring" style="--p:${progress}"><strong>${(remaining / 1000).toFixed(1)}s</strong><span>沈黙まで</span></div></article>
          ${chatPanel(state)}
          ${latestSummary ? summaryCard(latestSummary) : fallbackSummary()}
          <article class="card meter-card"><header><span>温かさ</span><small>${latestSummary ? "最新要約" : "会話量"}</small></header><div class="mood"><strong>${warmth}</strong><span>${warmth >= 70 ? "あたたかい" : warmth >= 45 ? "自然" : "立ち上がり中"}</span><b>/100</b></div><div class="warmth-chart">${warmthGraph(state)}</div></article>
          <article class="card stats"><header><span>セッション分析</span></header><div><b>${formatDuration(state.nowMs - state.sessionStartedAtMs)}</b><span>経過</span></div><div><b>${formatDuration(state.speechMs)}</b><span>発話量</span></div><div><b>${state.backchannels.length}</b><span>相槌</span></div><div><b>${state.summaries.length}</b><span>要約</span></div></article>
          <article class="card timeline"><header><span>会話アクティビティタイムライン</span><small>You / AI</small></header><div class="activity-chart">${activityChart(state)}</div></article>
        </section>
        <section class="status ${state.status}">${escapeHtml(state.message)}</section>
        ${failedSegments(state)}
      </section>
    </main>`;
};
