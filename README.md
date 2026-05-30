# non-silence-summerizer

`non-silence-summerizer` is a local-first browser app that lets a user keep talking while an LLM gives polite listener responses, then analyzes the accumulated speech and turns it into a structured summary.

The product flow is simple: the user speaks, the listener LLM keeps the conversation warm with backchannels, the user talks more, and 15 seconds of silence triggers Gemini analysis. The server owns Gemini calls so the API key never reaches browser code, and only the current unsummarized speech segment is sent for summarization.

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
