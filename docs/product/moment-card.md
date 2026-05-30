# Moment Card

## Required Fields

Each summary card contains:

- `title`: short label ending with `time!`
- `overview`: one to three sentence summary
- `evidence`: short quoted or paraphrased cues from the segment
- `suggestions`: practical next actions or reflection prompts
- `scores`: seven Gemini-provided numeric values from 0 to 100

## Scores

- `nonSilenceScore`: Gemini score shown first, rating how continuously the user spoke before the silence boundary
- `emotionWarmth`: emotional warmth and positivity
- `energyTemperature`: intensity, urgency, or liveliness
- `communicationClarity`: how understandable the speaker sounds
- `naturalness`: how natural the spoken flow feels
- `silenceFit`: how well the silence boundary fits the segment
- `confidence`: model confidence in the card

## Constraints

- Scores are descriptive, not medical or diagnostic.
- Evidence must come from the submitted segment.
- Suggestions should be concrete and kind.
- The card should be useful even for short speech.
