# Experience

## First Screen

The first screen is a dark live-session dashboard, not a marketing page. It includes:

- a microphone start or stop control,
- language selection,
- silence threshold control,
- a live silence countdown,
- a real microphone audio visualization,
- a chat-style conversation log between the user and AI,
- continuous backchannel messages from a fast local or remote LLM,
- queued or active summarization status,
- moment cards in newest-first order.

The layout has no navigation rail and no exposed engine configuration panel. The first screen is the live session itself, with dense operational cards so an AI agent can inspect the whole session state at once.

## Browser Support

The app should work best in Chrome-family browsers because speech recognition support is uneven across engines. Unsupported browsers must show a clear disabled state and keep the rest of the UI stable.

## Speech Flow

1. User starts listening.
2. Browser emits interim and final transcript changes.
3. The app records the last speech activity time.
4. A fast OpenAI-compatible LLM may produce short backchannels while the user is speaking or briefly pausing.
5. Released backchannels become assistant chat messages.
6. User speech after an assistant chat message starts a new user chat message.
7. After silence exceeds the threshold, the current unsummarized segment is sealed.
8. If the browser leaves the latest phrase as interim text, the silence seal still includes it.
9. The sealed segment is summarized once by Gemini in the background while microphone listening remains active.
10. The card appears without clearing the session conversation.

## Live Indicators

- The microphone control must show an explicit on or off state.
- The waveform must reflect Web Audio microphone input, not fixed placeholder bars.
- The silence card must count down toward the summary boundary while listening.
- Warmth and session indicators must derive from the latest summary or live conversation state.
- Warmth should rise quickly with sustained speaking and be around 95 after about 30 seconds of active speech.
- Session analysis belongs directly below the conversation log when the grid leaves vertical space there.
- Warmth must show a small trend graph, not a static decorative line.
- The activity timeline must be dense enough to show user and AI volume trends as lines from left to right.

## Error States

- Microphone permission denied: show a persistent message with no retry loop.
- Speech recognition unavailable: disable listening controls.
- Gemini key missing: keep capture available and show server configuration error on summary.
- Gemini response invalid: show retryable summary error for that segment.
