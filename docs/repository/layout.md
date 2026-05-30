# Layout

## Root

- `README.md`: project entrypoint.
- `docs/`: source of truth for product, architecture, operations, and repository rules.
- `src/`: TypeScript implementation.
- `tests/`: Node test runner tests.
- `scripts/`: repository guards.
- `public/`: browser shell assets.

## Source

- `src/shared/`: pure contracts, transcript functions, validation, and result helpers.
- `src/server/`: HTTP server, configuration, Gemini gateway, route handling.
- `src/web/`: browser state, speech adapter, silence detection, rendering, and HTTP client.

## Generated Output

- `dist/` is build output and must not be committed.
- `node_modules/` is dependency output and must not be committed.
