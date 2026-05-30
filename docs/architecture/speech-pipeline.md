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
- sealed segment queue.

Silence seals only the current unsummarized segment. Previous summarized text is retained for display but not resent.

## Minimum Segment Gate

Very short speech can be accidental. The segmenter may skip submission when normalized text is below the documented minimum, while keeping the text visible in the transcript.

## Compaction

Before submission, normalize whitespace and cap very long text by preserving:

- the beginning for topic setup,
- the end for recent detail,
- a marker showing characters were omitted.

Compaction is deterministic and testable without browser APIs.
