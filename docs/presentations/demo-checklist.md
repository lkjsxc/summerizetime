# Demo Checklist

## Before Presenting

- Open `http://localhost:4173`.
- Confirm the microphone button is visible.
- Confirm LM Studio or the chosen OpenAI-compatible listener endpoint is running.
- Confirm `GEMINI_API_KEY` is configured for summary cards.
- Keep the silence threshold at the default 15 seconds unless the demo needs a faster turn.

## Demo Lines

Use a short Japanese speech sample:

```text
今回のハッカソンのテーマに沈黙がありました。
雑談枠のボイスチャットも長らく沈黙に包まれていました。
そこで今回作ったのが、このnon-silence-summerizerです。
LLMが相槌を打ってくれるので、そのまま話し続けられます。
最後にしばらく黙ると、話した内容が分析されてサマリーになります。
```

Then pause briefly for a listener response.

Pause for 15 seconds to show Gemini summarization.

## Failure Recovery

- If microphone permission fails, reload and allow microphone access.
- If listener response fails, continue to the Gemini summary part.
- If Gemini summary fails, show the retryable error card and explain the gateway boundary.
