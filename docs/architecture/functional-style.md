# Functional Style

## Principles

- Pure functions transform values.
- Effects live at the edges: DOM, browser speech API, HTTP, environment, and Gemini.
- Data contracts are explicit TypeScript types plus runtime validators.
- State updates return new state objects rather than mutating shared state.

## Preferred Shapes

- Use small modules with one reason to change.
- Export named functions.
- Use discriminated result objects for recoverable failures.
- Keep arrays immutable with `map`, `filter`, and spreads where readable.

## Avoid

- Hidden globals beyond controlled browser wiring.
- Cross-module mutation.
- Stringly typed scores or unchecked API output.
- New dependencies when the platform or current utility functions are enough.
