# Architecture

Architecture docs define how the product behavior is implemented.

## Contents

- [Contracts](contracts.md): shared data shapes and invariants.
- [Speech Pipeline](speech-pipeline.md): browser capture and silence segmentation.
- [Gemini Gateway](gemini-gateway.md): server-side LLM integration.
- [Backchannel Gateway](backchannel-gateway.md): low-latency listener responses.
- [Functional Style](functional-style.md): implementation rules for state and effects.

## Architecture Rule

Keep pure transcript, validation, and scoring logic separate from browser and server effects.
