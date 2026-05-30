# Current Decisions

## Browser Speech Capture

Decision: use the Web Speech API instead of recording audio files.

Reason: the app needs live text segmentation, not audio archival or offline transcription.

## Server-Side Gemini Gateway

Decision: all Gemini calls go through the Node server.

Reason: browser code must not expose API keys.

## Structured Summary Output

Decision: request structured JSON and validate it again on the server.

Reason: UI cards need stable fields, and external model output remains untrusted input.

## Configurable Model

Decision: default to `gemini-2.5-flash` and allow `GEMINI_MODEL` override.

Reason: the project wants a low-cost Flash-class model while avoiding hard-coded model churn.
