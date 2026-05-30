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

const topScore = (score: number): string => `
  <div class="top-score">
    <strong>${score}</strong>
    <span>非沈黙スコア</span>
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

const waveBars = (state: AppState): string =>
  state.audioHistory.map((value) => {
    const height = Math.max(3, value);
    return `<i style="--h:${height}%"></i>`;
  }).join("");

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
    ${topScore(summary.summary.scores.nonSilenceScore)}
    <h2>${escapeHtml(summary.summary.title)}</h2>
    <p>${escapeHtml(summary.summary.overview)}</p>
    <ul class="summary-list">
      ${summary.summary.evidence.map((item) => `<li>♥ ${escapeHtml(item)}</li>`).join("")}
      ${summary.summary.suggestions.map((item) => `<li>★ ${escapeHtml(item)}</li>`).join("")}
    </ul>
    <div class="scores">
      ${scoreRow("雰囲気", summary.summary.scores.emotionWarmth)}
      ${scoreRow("話の勢い", summary.summary.scores.energyTemperature)}
      ${scoreRow("伝わりやすさ", summary.summary.scores.communicationClarity)}
      ${scoreRow("自然さ", summary.summary.scores.naturalness)}
      ${scoreRow("区切りの良さ", summary.summary.scores.silenceFit)}
      ${scoreRow("確信度", summary.summary.scores.confidence)}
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
            <small>${row.role === "user" ? "ユーザー" : "AI"} · ${escapeHtml(row.time)}</small>
            <span>${escapeHtml(row.text)}</span>
          </p>`).join("") : "<p class=\"bubble empty\"><span>話し始めると、ユーザーとAIの会話がここに流れます。</span></p>"}
      </div>
    </article>`;
};

const micLabel = (listening: boolean): string => listening ? "マイク ON" : "マイク OFF";

const lineChart = (
  points: AppState["activityHistory"],
  title: string,
): string => {
  const safePoints = points.length ? points : [{ atMs: Date.now(), userVolume: 0, aiVolume: 0 }];
  return `<div class="activity-chart" aria-label="${escapeHtml(title)}">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none">
      <polyline class="user-line" points="${linePoints(safePoints, "userVolume")}"></polyline>
      <polyline class="ai-line" points="${linePoints(safePoints, "aiVolume")}"></polyline>
    </svg>
  </div>`;
};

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

  root.innerHTML = `
    <main class="shell">
      <section class="workspace">
        <header class="topbar">
          <h1>non-silence-summerizer</h1>
          <div class="session-pill ${listening ? "on" : "off"}">● ${micLabel(listening)} <strong>${formatDuration(state.nowMs - state.sessionStartedAtMs)}</strong></div>
        </header>
        <section class="dashboard">
          <article class="card mic-card">
            <header><span>ライブマイク</span><small>${micLabel(listening)}</small></header>
            <div class="mic-row">
              <button id="toggle" class="mic-button ${listening ? "active" : ""}" ${disabled ? "disabled" : ""}>${micLabel(listening)}</button>
              <div class="wave ${state.audioLevel > 8 ? "speaking" : ""}">${waveBars(state)}</div>
            </div>
            <div class="controls">
              <select id="language"><option value="ja-JP" ${state.language === "ja-JP" ? "selected" : ""}>日本語</option><option value="en-US" ${state.language === "en-US" ? "selected" : ""}>英語</option></select>
              <label>沈黙秒数 <input id="silence" type="range" min="2000" max="20000" step="1000" value="${state.silenceMs}"></label>
            </div>
          </article>
          <article class="card silence-card"><header><span>沈黙検知</span><small>${state.lastSpeechAtMs ? "カウント中" : "発話待ち"}</small></header><div class="ring" style="--p:${progress}"><strong>${(remaining / 1000).toFixed(1)}s</strong><span>沈黙まで</span></div></article>
          ${chatPanel(state)}
          ${latestSummary ? summaryCard(latestSummary) : fallbackSummary()}
          <article class="card stats"><header><span>セッション分析</span><small>ユーザー / AI</small></header>${lineChart(state.activityHistory, "セッション分析")}<div><b>${formatDuration(state.speechMs)}</b><span>発話量</span></div><div><b>${state.backchannels.length}</b><span>相槌</span></div></article>
          <article class="card timeline"><header><span>会話アクティビティタイムライン</span><small>ユーザー / AI</small></header><div class="activity-chart">${activityChart(state)}</div></article>
        </section>
        <section class="status ${state.status}">${escapeHtml(state.message)}</section>
        ${failedSegments(state)}
      </section>
    </main>`;
};
