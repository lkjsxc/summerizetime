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

const backchannelPanel = (state: AppState): string => {
  const messages = state.backchannels
    .map(
      (item) => `
        <p class="chat assistant">
          <span>${escapeHtml(item.text)}</span>
          <small>${new Date(item.receivedAt).toLocaleTimeString()}</small>
        </p>`,
    )
    .join("");

  return `
    <section class="card backchannel">
      <header><span>リアルタイム相槌</span><small>${escapeHtml(state.backchannelMessage)}</small></header>
      <div class="chat-log">${messages || "<p class=\"chat empty\">相槌がここに流れます。</p>"}</div>
      <div class="settings-grid">
        <label><input id="backchannel-enabled" type="checkbox" ${state.backchannel.enabled ? "checked" : ""}> Backchannel</label>
        <label>Endpoint <input id="backchannel-base" value="${escapeHtml(state.backchannel.baseUrl)}"></label>
        <label>Model <input id="backchannel-model" value="${escapeHtml(state.backchannel.model)}"></label>
        <label>Key <input id="backchannel-key" type="password" value="${escapeHtml(state.backchannel.apiKey)}"></label>
        <label>Parallel <input id="backchannel-parallel" type="number" min="1" max="6" value="${state.backchannel.maxParallel}"></label>
        <label>Speak gap <input id="backchannel-gap" type="number" min="200" max="3000" step="100" value="${state.backchannel.speakAfterMs}"></label>
      </div>
    </section>`;
};

const transcriptRows = (text: string): string => {
  const parts = text ? text.match(/.{1,42}/g) ?? [] : ["文字起こしがここに流れます。"];
  return parts.slice(-7).map((part, index) => `
    <p><time>00:${String(index * 7 + 18).padStart(2, "0")}</time><span>${escapeHtml(part)}</span></p>
  `).join("");
};

export const render = (state: AppState): void => {
  const root = document.querySelector<HTMLDivElement>("#app");
  if (!root) return;
  const listening = state.status === "listening";
  const disabled = state.status === "unsupported";
  const transcript = [state.finalTranscript, state.interimTranscript].filter(Boolean).join(" ");
  const latestSummary = state.summaries[0];

  root.innerHTML = `
    <main class="shell">
      <aside class="sidebar">
        <strong class="brand">⌁ non-silence-summerizer</strong>
        <nav><a class="active">⌂ ホーム</a><a>⌁ ライブセッション</a><a>◷ 履歴</a><a>▥ インサイト</a><a>⚙ 設定</a></nav>
        <figure><div class="scene"></div><figcaption>沈黙は、思考の時間。<br>対話は、つながりの時間。</figcaption></figure>
      </aside>
      <section class="workspace">
        <header class="topbar">
          <h1>non-silence-summerizer</h1>
          <div class="session-pill">● セッション中 <strong>00:18:42</strong></div>
          <span>♨ ややあたたかい</span><span>♚ 2人で会話中</span>
        </header>
        <section class="dashboard">
          <article class="card mic-card">
            <header><span>ライブマイク</span><small>${listening ? "マイク ON" : "待機中"}</small></header>
            <div class="mic-row">
              <button id="toggle" class="mic-button" ${disabled ? "disabled" : ""}>${listening ? "⏸" : "🎙"}</button>
              <div class="wave">${Array.from({ length: 34 }, (_, i) => `<i style="--h:${20 + (i * 17) % 72}%"></i>`).join("")}</div>
            </div>
            <div class="controls">
              <select id="language"><option value="ja-JP" ${state.language === "ja-JP" ? "selected" : ""}>Japanese</option><option value="en-US" ${state.language === "en-US" ? "selected" : ""}>English</option></select>
              <label>Silence <input id="silence" type="range" min="2000" max="20000" step="1000" value="${state.silenceMs}"></label>
            </div>
          </article>
          <article class="card silence-card"><header><span>沈黙検知</span><small>約10秒で要約</small></header><div class="ring"><strong>${Math.round(state.silenceMs / 1000)}s</strong><span>沈黙まで</span></div></article>
          <article class="card transcript-card"><header><span>リアルタイム文字起こし</span><small>ライブ</small></header><div class="transcript-feed">${transcriptRows(transcript)}</div></article>
          ${backchannelPanel(state)}
          ${latestSummary ? summaryCard(latestSummary) : fallbackSummary()}
          <article class="card meter-card"><header><span>感情・温度メーター</span><small>推移</small></header><div class="mood"><strong>☺</strong><span>ややあたたかい</span><b>72/100</b></div><div class="line-chart"></div></article>
          <article class="card stats"><header><span>セッション分析</span></header><div><b>08:32</b><span>発話時間</span></div><div><b>10:10</b><span>沈黙時間</span></div><div><b>↗</b><span>上昇中</span></div><div><b>18:42</b><span>進行中</span></div></article>
          <article class="card timeline"><header><span>会話アクティビティタイムライン</span><small>話している / 沈黙</small></header><div>${Array.from({ length: 14 }, (_, i) => `<i class="${i % 3 === 0 ? "talk" : "quiet"}"></i>`).join("")}</div></article>
        </section>
        <section class="status ${state.status}">${escapeHtml(state.message)}</section>
        ${failedSegments(state)}
      </section>
    </main>`;
};
