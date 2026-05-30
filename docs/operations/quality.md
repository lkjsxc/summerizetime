# Quality

## Required Checks

Run before claiming completion:

```bash
npm test
docker compose run --rm app npm test
```

The Compose test command must not require `.env` because build and tests do not call Gemini.

`npm test` includes:

- TypeScript compile,
- source file line-limit check,
- documentation line-limit and structure check,
- unit tests.

## Manual Browser Check

With a configured key:

1. Open the app.
2. Start listening.
3. Speak for at least 20 seconds.
4. Stop speaking and wait for the silence threshold.
5. Confirm a moment card appears.
6. Speak again and confirm only the new segment is summarized.

## Completion Evidence

Final reports should name:

- changed areas,
- commands run,
- pass or fail result,
- any unavailable check,
- remaining product risk.
