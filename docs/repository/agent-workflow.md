# Agent Workflow

## Edit Order

1. Read the relevant documentation.
2. Update documentation for changed behavior.
3. Implement the smallest coherent code change.
4. Run targeted tests.
5. Run full local checks.
6. Run Docker Compose checks.
7. Commit with a lore-style decision message.

## Commit Rhythm

Commit after each coherent milestone:

- documentation baseline,
- implementation slice,
- validation or hardening slice,
- final polish when needed.

## Review Focus

Before final response, verify:

- documentation and implementation agree,
- file line limits pass,
- source secrets are not exposed,
- the app builds,
- tests pass,
- Docker evidence is collected or the blocker is named.
