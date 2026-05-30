# Speech Pipeline

## Browser Capture

Use `SpeechRecognition` or `webkitSpeechRecognition` when available. Configure:

- `continuous = true`
- `interimResults = true`
- selected `lang`

The browser may still stop recognition unexpectedly, so the app restarts only when the user is still in listening mode and the stop was not intentional.

## Segment Model

The app stores:

- final transcript already seen,
- current interim transcript,
- current unsummarized segment text,
- last speech activity timestamp,
- segment start timestamp,
- current UI clock timestamp,
- chat messages for user and assistant turns,
- active user chat message id,
- sealed segment queue.

Silence seals only the current unsummarized segment. Previous summarized text is retained for display but not resent.

When the browser has not finalized the latest phrase, silence sealing uses current final segment text plus current interim text. This keeps the summary path alive when speech recognition leaves the last utterance as an interim hypothesis.

Gemini summarization is background work. It must not move the listening state out of `listening`, because the speech adapter uses that state to restart browser recognition after ordinary recognition stops.

## Minimum Segment Gate

Very short speech can be accidental. The segmenter may skip submission when normalized text is below the documented minimum, while keeping the text visible in the transcript.

## Compaction

Before submission, normalize whitespace and cap very long text by preserving:

- the beginning for topic setup,
- the end for recent detail,
- a marker showing characters were omitted.

Compaction is deterministic and testable without browser APIs.
