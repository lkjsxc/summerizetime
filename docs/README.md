# Documentation Map

This directory is the source of truth for the project. Agents should read documentation before changing implementation.

## Contents

- [Product](product/README.md): user outcome, interaction model, and summary card behavior.
- [Architecture](architecture/README.md): module boundaries, contracts, and risk controls.
- [Operations](operations/README.md): setup, verification, runtime, and troubleshooting.
- [Repository](repository/README.md): file layout, style rules, and agent workflow.
- [Testing](testing/README.md): automated and manual verification.
- [Reference](reference/README.md): external API notes and terminology.
- [Decisions](decisions/README.md): decision records for future agents.
- [Presentations](presentations/README.md): hackathon pitch and demo scripts.

## Reading Order

1. Read [product intent](product/intent.md) to understand the target user result.
2. Read [architecture contracts](architecture/contracts.md) before touching data shapes.
3. Read [operations quality](operations/quality.md) before claiming completion.
4. Read [repository rules](repository/rules.md) before adding files.

## Documentation Rules

- Every directory under `docs` has exactly one `README.md` as its table of contents.
- Documentation is split into small Markdown files for LLM scanning.
- Each Markdown file stays at or below 300 lines.
- Source code follows the documented contracts rather than undocumented behavior.
- Avoid compatibility layers unless a current document names the need.
