# Testing

Testing docs define how behavior is proven.

## Contents

- [Strategy](strategy.md): automated test scope.
- [Manual Browser](manual-browser.md): microphone and Gemini acceptance checks.
- [Fixtures](fixtures.md): deterministic examples for agents.

## Testing Rule

Prefer pure unit tests for transcript and validation logic, then use route tests for server behavior. Browser microphone behavior needs manual verification unless a browser harness is added.
