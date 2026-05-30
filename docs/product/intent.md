# Intent

## Target Result

The user speaks naturally in a browser, pauses, and receives a concise card that captures the emotional and practical meaning of the most recent spoken moment.

## User

The primary user is an AI-assisted human who wants quick reflection on live speech without managing files, exports, or complex settings.

## Core Behavior

- Capture speech in the browser with continuous recognition when supported.
- Show interim transcript while speech is still changing.
- Treat silence as the boundary of a moment.
- Send only the unsummarized moment text to the server.
- Return a structured card with title, overview, evidence, suggestions, and scores.

## Success Criteria

- A spoken segment produces one summary after the configured silence threshold.
- Short or unclear speech produces conservative confidence.
- The Gemini API key is never sent to the browser.
- Long speech is compacted before the LLM call while preserving recent detail.
- The user can understand errors and continue without refreshing.
