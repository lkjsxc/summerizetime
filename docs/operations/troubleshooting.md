# Troubleshooting

## Speech Recognition Missing

Use a Chrome-family browser. If recognition is unavailable, the UI should disable listening and explain that the browser lacks speech recognition support.

## Permission Denied

The user must grant microphone permission. The app should not loop retries after denial.

## No Summary Appears

Check:

- silence threshold is not too high,
- transcript text changed after listening started,
- server is reachable,
- `GEMINI_API_KEY` is set.

## Gemini Errors

The server returns structured error codes. Inspect the response and server log. Common causes are missing key, invalid model setting, network failure, or schema mismatch.

## Backchannel Errors

When running through Docker Compose, a host LM Studio server should be reachable at:

```text
http://host.docker.internal:1234/v1
```

If that fails, make sure the LM Studio server allows connections beyond only `127.0.0.1`, or run the Node app outside Docker and use `http://localhost:1234/v1`.

## Docker Failure

Run `docker compose build --no-cache` after dependency changes. If Docker itself is unavailable, run `npm test` locally and document that Compose could not run.
