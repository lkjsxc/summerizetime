# Setup

## Requirements

- Node.js 24 or newer
- npm 11 or newer
- Docker with Compose support
- Chrome-family browser for microphone testing
- Gemini API key for live summarization

## Install

```bash
npm install
```

## Configure

```bash
cp .env.example .env
```

Set:

```bash
GEMINI_API_KEY=...
```

Optional settings:

```bash
GEMINI_MODEL=gemini-2.5-flash
BACKCHANNEL_BASE_URL=http://host.docker.internal:1234/v1
BACKCHANNEL_MODEL=auto
BACKCHANNEL_API_KEY=
PORT=4173
```

## Run

```bash
npm run dev
```

or:

```bash
docker compose up --build
```
