# Experience

## First Screen

The first screen is a dark live-session dashboard, not a marketing page. It includes:

- a microphone start or stop control,
- language selection,
- silence threshold control,
- a live silence countdown,
- a microphone volume waveform with horizontal time,
- a chat-style conversation log between the user and AI,
- continuous polite backchannel messages from a fast local or remote LLM,
- queued or active summarization status,
- moment cards in newest-first order.

The layout has no navigation rail and no exposed engine configuration panel. The first screen is the live session itself, with dense operational cards so an AI agent can inspect the whole session state at once.

## Browser Support

The app should work best in Chrome-family browsers because speech recognition support is uneven across engines. Unsupported browsers must show a clear disabled state and keep the rest of the UI stable.

## Speech Flow

1. User starts listening.
2. Browser emits interim and final transcript changes.
3. The app merges overlapping recognition updates so repeated interim or final browser results do not duplicate text.
4. The app records the last speech activity time.
5. A fast OpenAI-compatible LLM may produce short backchannels while the user is speaking or briefly pausing.
6. Released backchannels become assistant chat messages.
7. User speech after an assistant chat message starts a new user chat message.
8. After silence exceeds the threshold, the current unsummarized segment is sealed.
9. If the browser leaves the latest phrase as interim text, the silence seal still includes it.
10. The sealed segment is summarized once by Gemini in the background while microphone listening remains active.
11. The card appears without clearing the session conversation.

## Live Indicators

- The microphone control must show an explicit on or off state.
- The waveform must reflect Web Audio microphone input, not fixed placeholder bars.
- The silence card must count down toward the summary boundary while listening.
- The page background should warm while the user keeps speaking and cool as silence continues.
- Session analysis belongs directly below the conversation log when the grid leaves vertical space there.
- Session analysis must use line graphs.
- Summary cards must show a top-line non-silence score before detailed summary fields.

## Error States

- Microphone permission denied: show a persistent message with no retry loop.
- Speech recognition unavailable: disable listening controls.
- Gemini key missing: keep capture available and show server configuration error on summary.
- Gemini response invalid: show retryable summary error for that segment.
