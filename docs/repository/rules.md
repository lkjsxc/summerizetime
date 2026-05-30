# Rules

## File Limits

- Markdown files stay at or below 300 lines, except third-party legal text.
- Source code files stay at or below 200 lines.
- Split modules before exceeding limits.

## Documentation Tree

- Every directory under `docs` has exactly one `README.md`.
- Every directory under `docs` has multiple child entries so the tree remains navigable.
- Documentation changes come before implementation changes when behavior changes.

## Language

- Use clear present-tense prose.
- Avoid naming schemes based on generations or release labels.
- Prefer concrete nouns over slogans.

## Code Style

- Functional core, effectful shell.
- Runtime validation for external input.
- No mock implementation for production paths.
- No browser-exposed secrets.
- No compatibility layer unless a document requires it.
