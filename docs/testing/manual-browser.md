# Manual Browser

## Preconditions

- Docker Compose app is running.
- `.env` contains `GEMINI_API_KEY`.
- Chrome-family browser is available.

## Happy Path

1. Open `http://localhost:4173`.
2. Start listening.
3. Speak naturally for at least 20 seconds.
4. Stop speaking.
5. Wait for the configured silence threshold.
6. Confirm a summary card appears.
7. Speak again.
8. Confirm the next summary covers only the new speech.

## Error Path

- Deny microphone permission and confirm the UI stops retrying.
- Remove `GEMINI_API_KEY` and confirm the server reports configuration failure.
- Use an unsupported browser and confirm controls are disabled.
