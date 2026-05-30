# Gemini Gateway

## Role

The gateway accepts validated segment text and returns a validated moment card.

## Official API Basis

Google's Gemini structured output documentation shows JavaScript usage through `@google/genai` with `responseMimeType: "application/json"` and `responseJsonSchema`. The project follows that shape and keeps the model configurable.

Default model:

```text
gemini-2.5-flash
```

## Prompt Rules

- Ask for JSON only through the structured response config.
- Keep temperature low for stable scoring.
- Bound output tokens.
- Include the silence threshold and language.
- Tell the model that scores are descriptive only.

## Failure Handling

- Missing API key returns a configuration error.
- Network or model errors return a gateway error.
- Invalid JSON or schema mismatch returns a validation error.
- The browser keeps the failed segment visible and retryable.
