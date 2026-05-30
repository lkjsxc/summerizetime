# External APIs

## Web Speech API

MDN documents `SpeechRecognition` as the interface for browser speech recognition. `continuous` controls whether recognition continues after a single result, and `interimResults` controls whether non-final hypotheses are returned.

Browser support is uneven, so the app detects availability at runtime.

Sources:

- <https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API>
- <https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/continuous>
- <https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/interimResults>

## Gemini Structured Output

Google documents structured output through `@google/genai` by setting `responseMimeType: "application/json"` and `responseJsonSchema`.

The supported JSON Schema subset is intentionally limited, so the project keeps the summary schema flat and validates output server-side.

Sources:

- <https://ai.google.dev/gemini-api/docs/structured-output>
- <https://ai.google.dev/gemini-api/docs/models>

## LM Studio OpenAI Compatibility

LM Studio documents OpenAI-compatible endpoints, including Chat Completions. The app uses this compatibility surface for fast backchannels so the same gateway can target LM Studio or other compatible servers.

Sources:

- <https://lmstudio.ai/docs/app/api/endpoints/openai>
- <https://lmstudio.ai/docs/developer/rest>
