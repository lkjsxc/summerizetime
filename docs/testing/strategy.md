# Strategy

## Automated Checks

`npm test` runs:

- TypeScript compile,
- repository guard scripts,
- unit tests for shared logic,
- route tests with a fake summarizer.

## Unit Targets

- transcript normalization,
- transcript compaction,
- silence-ready segment construction,
- request validation,
- Gemini output validation,
- route error mapping.
- OpenAI-compatible backchannel request validation and response parsing.

## Integration Targets

Server route tests should cover:

- successful summary response,
- invalid request payload,
- missing API key configuration,
- summarizer failure,
- schema-invalid summarizer output.

## Not Automated Yet

Native microphone permission and browser speech engine behavior are manual checks.
