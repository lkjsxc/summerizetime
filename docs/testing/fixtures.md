# Fixtures

## Short Segment

```text
今日は少し眠いけど、午後の会議までに資料を整えたいです。
```

Expected behavior:

- summary may be brief,
- confidence should be moderate or conservative,
- suggestions should be practical.

## Longer Segment

```text
今朝は散歩をしながら昨日の会話を思い返していました。少し急ぎすぎて相手の話を遮った気がします。次は相手が言い終えるまで待ってから、自分の考えを短く返したいです。
```

Expected behavior:

- title ends with `time!`,
- evidence references reflection and next action,
- clarity and naturalness should be reasonably high.
