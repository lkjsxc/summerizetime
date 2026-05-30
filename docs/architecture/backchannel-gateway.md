# Backchannel Gateway

## Role

The backchannel gateway produces quick listener responses while the user is speaking or briefly pausing. It never replaces the Gemini summary pipeline.

## API Shape

Use OpenAI-compatible Chat Completions:

```text
POST /v1/chat/completions
```

LM Studio documents this compatibility path, and other local or hosted inference servers commonly expose the same route.

## Default Endpoint

When running the app through Docker Compose, host services are reached through:

```text
http://host.docker.internal:1234/v1
```

The UI must let the user change the base URL and model because the endpoint may be LM Studio, another local server, or a remote compatible provider.

Use `auto` as the model value to ask the endpoint for `/models` and use the first returned model id.

## Behavior

- Emit one content-aware Japanese listener response in a short sentence, not only a single filler word.
- Use a zero-shot instruction: do not provide example replies or template phrases in the prompt.
- Send recent user and assistant turns with the current speech so the model can respond to the flow.
- Avoid formulaic mirroring such as `という点が気になっているんだね`.
- Use polite Japanese listener responses. Avoid casual endings such as `だね`, `だよ`, and bare `うん`.
- If the local model returns empty or repetitive text, use a varied deterministic fallback based on the latest speech topic.
- Send backchannel requests serially. Do not run multiple listener requests in parallel.
- Keep requests small and release at most one visible response every two seconds.
- Release queued responses only after a short speech gap, so the app sounds like it is filling silence rather than interrupting.
- Continue releasing responses until the silence threshold ends the moment.
- Treat each released response as an assistant chat turn.
- Clear the active user chat turn after a released response so the next user speech starts a new message.
- Do not summarize in this path.
- Stop releasing backchannels after the silence threshold so Gemini can summarize.
- Do not persist user-provided backchannel keys in browser storage.
- Allow enough output tokens for reasoning-style local models to reach a short final `content` value.
- If a local model spends all tokens on reasoning and returns empty content, return a short fallback backchannel so the UI does not go silent.

## Failure Handling

Backchannel failures are non-fatal. The UI should show the latest error but keep speech recognition and Gemini summarization available.
