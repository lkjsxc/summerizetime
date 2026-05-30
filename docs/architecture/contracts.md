# Contracts

## Summary Request

The browser sends:

- `sessionId`: stable client id for the browser session
- `segmentId`: stable client id for the sealed segment
- `startedAtMs`: client timestamp when the segment began
- `endedAtMs`: client timestamp when the segment ended
- `language`: BCP 47 language tag
- `silenceMs`: silence threshold used for this segment
- `transcript`: compacted text submitted for summarization
- `rawCharacterCount`: character count before compaction

## Summary Response

The server returns:

- `sessionId`
- `segmentId`
- `receivedAt`
- `model`
- `inputCharacters`
- `summary`

`summary` contains the moment card fields documented in [moment card](../product/moment-card.md).

## Numeric Bounds

All score values are integers from 0 to 100. The server validates Gemini output before sending it to the browser.

## Privacy Boundary

The server may read `GEMINI_API_KEY`. Browser-delivered code must never contain the key or any derived credential.

## Backchannel Request

The browser sends:

- `sessionId`
- `language`
- `transcript`: current unsummarized speech context
- `baseUrl`: OpenAI-compatible API base URL or chat completions URL
- `model`: model id loaded by that endpoint
- `apiKey`: optional user-provided key for non-local endpoints

The server returns:

- `text`: one short listener response
- `model`
- `receivedAt`

## Idempotency

`sessionId` plus `segmentId` identify a submitted segment. The server may deduplicate in memory, and the browser should not create a new `segmentId` for a retry of the same text.
