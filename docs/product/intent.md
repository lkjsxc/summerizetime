# Intent

## Target Result

The user speaks naturally in a browser, receives polite LLM backchannels that make it easier to keep talking, then gets an analysis card after a longer silence.

## User

The primary user is an AI-assisted human who wants to talk through an idea without needing another person to keep the conversation moving.

## Core Behavior

- Capture speech in the browser with continuous recognition when supported.
- Show interim transcript while speech is still changing.
- Use a fast local or remote listener LLM to add polite backchannels.
- Let the user keep talking and accumulate a richer speech segment.
- Treat 15 seconds of silence as the boundary of a moment.
- Send only the unsummarized moment text to the server.
- Return a structured Gemini analysis card with title, overview, evidence, suggestions, and scores.

## Success Criteria

- A spoken segment produces one summary after the configured silence threshold.
- Listener responses help the user continue speaking without taking over the conversation.
- Short or unclear speech produces conservative confidence.
- The Gemini API key is never sent to the browser.
- Long speech is compacted before the LLM call while preserving recent detail.
- The user can understand errors and continue without refreshing.
