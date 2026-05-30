# non-silence-summerizer

`non-silence-summerizer` is a local-first browser app for filling short speech gaps with fast LLM backchannels, then summarizing longer silence-delimited moments.

The browser owns microphone capture through the Web Speech API. The server owns Gemini calls so the API key never reaches browser code. Silence ends the current speech segment, and only that unsummarized segment is sent for summarization.

## Screenshot

![Live session screenshot](docs/presentations/live-session-screenshot.png)

## Start Here

- [Documentation map](docs/README.md)
- [Product intent](docs/product/intent.md)
- [Architecture contracts](docs/architecture/contracts.md)
- [Quality gates](docs/operations/quality.md)
- [Repository rules](docs/repository/rules.md)

## Runtime Shape

- Browser: vanilla TypeScript, Web Speech API, functional state transitions.
- Server: Node.js HTTP gateway, static file serving, Gemini structured output.
- Verification: TypeScript compile, unit tests, documentation guards, line-limit guards, Docker Compose.

## Local Commands

```bash
npm install
npm test
npm run dev
```

## Docker Commands

```bash
docker compose run --rm app npm test
docker compose up --build
```

## Required Secret

Create `.env` from `.env.example` and set:

```bash
GEMINI_API_KEY=...
```

The app must still build and pass tests without that key. Runtime summarization requires it.
