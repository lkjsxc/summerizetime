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

- Emit only very short Japanese listener responses by default.
- Keep requests small and frequent.
- Do not summarize in this path.
- Stop backchannels after the silence threshold so Gemini can summarize.
- Do not persist user-provided backchannel keys in browser storage.

## Failure Handling

Backchannel failures are non-fatal. The UI should show the latest error but keep speech recognition and Gemini summarization available.
