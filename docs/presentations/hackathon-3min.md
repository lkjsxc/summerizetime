# non-silence-summerizer Hackathon Pitch

## Timing

- Target length: 3 minutes
- Style: spoken demo script plus Markdown slides
- Demo target: `http://localhost:4173`

---

## 1. Greeting

# non-silence-summerizer

沈黙を、会話の終わりではなく  
AIが支える「次のひとこと」に変えるアプリです。

![Live session screenshot](live-session-screenshot.png)

Speaker note:
さて、よろしくお願いします。わたくし、スクと申します。今回のハッカソンのテーマに「沈黙」がありました。

---

## 2. Origin

## 雑談枠の沈黙

- テーマは「沈黙」
- 雑談枠のボイスチャットも長らく沈黙
- そこで作ったのが `non-silence-summerizer`

Speaker note:
テーマとしての沈黙だけではなく、実際に雑談枠のボイスチャットのチャンネルも長らく沈黙に包まれていました。そこで、沈黙そのものを扱うアプリを作りました。

---

## 3. Two Features

## メイン機能は2つ

1. ローカルLLMが相槌を打つ
2. 15秒の沈黙でGeminiが要約する

Speaker note:
メインの機能は2つあります。まず、人が相槌を打たなくても、ローカルLLMが丁寧語で相槌を打ってくれます。もう一つは、ユーザーが15秒沈黙を貫くと、これまでの話が分析され、スコアとまとめが生成されることです。

---

## 4. Demo: Backchannel

## 沈黙を短くする相槌

- マイクをオン
- 少し話す
- 短く黙る
- AIが会話の流れに沿って相槌

Speaker note:
ここで少し話して止まると、右側のチャットにAIの相槌が出ます。相槌はLM StudioなどのOpenAI互換エンドポイントに投げています。いまは `liquidai/lfm2.5-8b-a1b` を想定しています。

---

## 5. Demo: Summary

## 沈黙を貫くと分析される

- 標準の沈黙しきい値は15秒
- 直近の未要約セグメントだけを送信
- Geminiが構造化JSONで要約とスコアを返す

Speaker note:
短い沈黙は相槌で埋めますが、15秒沈黙が続いた場合は、会話が一段落したと判断します。このとき、全部の履歴ではなく、まだ要約していない区間だけをGeminiに送ります。

---

## 6. Scores

## 生成されるスコア

- 非沈黙
- 雰囲気
- 話の勢い
- 伝わりやすさ
- 自然さ
- 区切りの良さ
- 確信度

Speaker note:
要約カードには、非沈黙スコアを含む複数の指標が出ます。これはUI側で適当に計算しているのではなく、Geminiの構造化出力として受け取っています。

---

## 7. Technical Design

## 技術的な分担

- Browser: Web Speech APIで文字起こし
- Browser: Web Audioで声量の波形
- Local LLM: 低遅延の相槌
- Server: Gemini APIキーを隠すゲートウェイ
- Gemini: JSON Schema付き構造化要約

Speaker note:
技術的には、ブラウザが音声認識と音声波形を担当します。相槌はローカルLLMまたはOpenAI互換サーバーに投げます。GeminiのAPIキーはブラウザに出さず、Nodeサーバー側で隠しています。

---

## 8. Hard Parts

## 音声UIで詰めたところ

- 音声認識の重複テキストをマージ
- 相槌後の発話を新しいメッセージとして扱う
- 相槌リクエストは直列化して暴発を防ぐ
- 話し続けると背景が暖かく、沈黙で寒くなる

Speaker note:
Web Speech APIは、少し黙ってから話すと前の文字起こしがもう一度来ることがあります。そこは重なりを見てマージしています。また、相槌を並列に投げすぎると会話が崩れるので、今は直列にしています。

---

## 9. Why It Matters

## 沈黙をUXの入力にする

- 短い沈黙: 会話を続ける
- 長い沈黙: 話をまとめる
- 沈黙そのものが状態遷移になる

Speaker note:
このアプリでやりたかったのは、沈黙を単なる失敗状態にしないことです。短い沈黙なら会話を支え、長い沈黙なら区切りとして扱います。

---

## 10. Closing

## 会話は、黙っている時間も含めて会話です

`non-silence-summerizer` は、  
考える沈黙を壊さず、会話を止めません。

Speaker note:
以上です。沈黙をなくすというより、沈黙を意味のある入力として扱うアプリとして作りました。ありがとうございました。
