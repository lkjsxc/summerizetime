# Experience

## First Screen

The first screen is a dark live-session dashboard, not a marketing page. It includes:

- a microphone start or stop control,
- language selection,
- silence threshold control,
- live transcript,
- continuous backchannel text from a fast local or remote LLM,
- queued or active summarization status,
- moment cards in newest-first order.

The layout uses a left navigation rail, a top session status bar, and dense operational cards so an AI agent can inspect the whole session state at once.

## Browser Support

The app should work best in Chrome-family browsers because speech recognition support is uneven across engines. Unsupported browsers must show a clear disabled state and keep the rest of the UI stable.

## Speech Flow

1. User starts listening.
2. Browser emits interim and final transcript changes.
3. The app records the last speech activity time.
4. A fast OpenAI-compatible LLM may produce short backchannels while the user is speaking or briefly pausing.
5. After silence exceeds the threshold, the current unsummarized segment is sealed.
6. The sealed segment is summarized once by Gemini.
7. The card appears without clearing the session transcript.

## Error States

- Microphone permission denied: show a persistent message with no retry loop.
- Speech recognition unavailable: disable listening controls.
- Gemini key missing: keep capture available and show server configuration error on summary.
- Gemini response invalid: show retryable summary error for that segment.
