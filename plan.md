# Model Who? — Project Plan

**Track:** Open Initiative  
**Format:** Voice-first AI guessing game  
**Duration:** Five-day hackathon

## 1. Concept

Model Who? is a game where players talk to an unidentified AI model and try to guess which model powers the conversation. Players can ask questions, test reasoning, experiment with humor, switch languages and look for distinguishing response patterns.

The twist: every model speaks through the same synthetic voice, so players must identify the underlying model rather than its voice.

## 2. MVP

- [ ] Select a mystery model randomly from a pool of five available LLMs.
- [ ] Start a 90-second voice conversation using push-to-talk.
- [ ] Convert player speech to text using Sarvam Saaras.
- [ ] Send conversation history to the mystery LLM.
- [ ] Convert its response to speech using Sarvam Bulbul.
- [ ] Display a timer, questions remaining, and optional conversation transcript.
- [ ] Let the player submit a guess from the model list.
- [ ] Reveal the actual model and award points.
- [ ] Allow immediate replay with a fresh session.

Proposed model pool: Sarvam 105B, DeepSeek, Qwen, GLM and Gemma. Use whichever exact model IDs are available through the hackathon account; Kimi is another option.

## 3. Game flow

1. Player opens the game and selects a language.
2. Backend creates a round and secretly chooses an LLM.
3. Player presses and holds the microphone button to speak.
4. Audio is transcribed and passed to the selected LLM.
5. The LLM answers using the conversation history.
6. The answer is synthesized and played to the player.
7. Repeat until the player guesses, uses five questions or runs out of time.
8. Player locks in a guess.
9. Server reveals the result, score and conversation recap.
10. Player starts another round.

### Scoring

- Correct guess: 500 points.
- Unused question bonus: 100 points per remaining question, awarded only for a correct guess.
- Incorrect guess: 0 points.
- Track games played, accuracy and streaks.

Pause the active timer during server processing and audio playback so slower models do not unfairly penalize the player. The server must enforce the turn limit and reject duplicate guesses.

## 4. Sarvam integration

| Product | Role |
| --- | --- |
| Saaras | Speech-to-text for player questions |
| Token Factory | Access multiple available LLMs through a common API |
| Sarvam 105B | Mystery contestant and optional post-game analysis |
| Bulbul | Text-to-speech for all mystery contestants |
| Mayura (optional) | Translation for multilingual modes if needed |
| Prism (optional) | Automated model-guessing experiment |

Use one identical TTS voice, language setting and speaking style across contestants for a given round. Sarvam's role is central to the game, not an add-on.

Verify exact model IDs, audio formats, API endpoints, supported languages, limits and beta access against the current Sarvam documentation before implementing the adapters.

## 5. Architecture

```mermaid
flowchart TD
    A[Browser microphone] --> B[Next.js Route Handlers]
    B --> C[Saaras speech-to-text]
    C --> D[Conversation manager]
    D --> E[Mystery LLM via Token Factory or Sarvam 105B]
    E --> F[Bulbul text-to-speech]
    F --> G[Browser audio playback]
    D --> H[(Server-side round state)]
    B --> I[Scoring and model reveal]
```

### Stack

- Framework: Next.js (App Router), React, TypeScript and Tailwind CSS.
- Backend: Next.js Route Handlers running on the Node.js runtime, with server-only Sarvam API adapters. No separate Python backend.
- Project layout: root-level app/, components/, hooks/ and lib/ directories; no src/ directory.
- Audio: MediaRecorder API and browser audio playback.
- Persistence: a server-side in-memory store for local prototyping; use a shared persistent store (e.g., Supabase or Redis) for deployed rounds so state survives instance changes.
- Transport: HTTP multipart audio uploads for MVP; streaming/WebSockets later.
- Deployment: a single Next.js application on a host supporting Node.js Route Handlers. Keep provider keys in server-only environment variables.

### Proposed internal API (Next.js Route Handlers)

| Endpoint | Purpose |
| --- | --- |
| GET /api/models | List public model names and choices |
| POST /api/rounds | Create a round and return public round ID |
| POST /api/rounds/{id}/turns | Upload audio; return transcript, reply and audio |
| POST /api/rounds/{id}/guess | Validate guess and reveal model |
| GET /api/rounds/{id} | Fetch public round status |

Keep the selected model ID, API keys, provider response metadata and full scoring logic on the backend. Never send the secret model identity to the browser before a guess is locked in.

## 6. UI

### Home
- Model Who? title
- Short explanation of the game
- Start game button
- Model pool and language selection

### Voice game
- Anonymous animated voice visualizer
- Countdown and questions remaining
- Push-to-talk microphone
- States: listening, thinking, speaking, ready
- Optional transcript panel
- Model choices and submit guess button

### Reveal
- Actual model and player's guess
- Correct/incorrect result and points
- Conversation recap
- Play again button

Use a polished, minimal game-show visual style. Do not spend time building a large dashboard.

## 7. Model anonymity and fairness

- Use a shared system prompt asking contestants not to disclose their provider, name, or model ID.
- Apply consistent response length limits and generation settings where supported.
- Use the same synthesized voice across models.
- Strip provider-specific metadata from client responses.
- Detect explicit model-name disclosures and flag affected rounds for replay; system prompts alone cannot guarantee anonymity.
- Randomize model selection and option order; use equal selection probabilities.
- Treat behavioral differences as game clues, not definitive evidence of a model's identity.
- Do not store raw voice recordings by default. Request microphone permission and disclose external speech processing.

## 8. Project structure

```text
model-who/
├── app/
│   ├── api/
│   │   ├── models/route.ts
│   │   └── rounds/
│   │       ├── route.ts
│   │       └── [id]/
│   │           ├── route.ts
│   │           ├── turns/route.ts
│   │           └── guess/route.ts
│   ├── game/page.tsx
│   ├── layout.tsx
│   ├── page.tsx
│   └── globals.css
├── components/
│   ├── VoiceVisualizer.tsx
│   ├── PushToTalk.tsx
│   ├── GameTimer.tsx
│   ├── ModelChoices.tsx
│   └── RevealScreen.tsx
├── hooks/
│   ├── useRecorder.ts
│   └── useGame.ts
├── lib/
│   ├── game/
│   │   ├── models.ts
│   │   ├── rounds.ts
│   │   └── scoring.ts
│   └── sarvam/
│       ├── stt.ts
│       ├── llm.ts
│       └── tts.ts
├── public/
├── tests/
├── .env.example
├── .gitignore
├── next.config.ts
├── package.json
├── tsconfig.json
├── README.md
└── plan.md
```

Browser-only microphone and playback components use client components. The game store, secrets, scoring and model selection remain on the server.

Initialize the project with the Next.js App Router, TypeScript, Tailwind CSS and the src directory option disabled.

## 9. Five-day schedule

| Day | Work | Deliverable |
| --- | --- | --- |
| 1 | Configure APIs, test model access, STT and TTS independently | Working speech-to-speech pipeline |
| 2 | Implement session state, hidden model selection, conversation history and scoring | Functional backend and tested game logic |
| 3 | Build voice UI, microphone capture, playback, timer and reveal | Playable end-to-end MVP |
| 4 | Improve latency, handle failures, test language switching and optionally add a second mode | Reliable polished game |
| 5 | Deploy, run game tests, prepare README, demo video and submission | Shareable hackathon entry |

## 10. Stretch features (in priority order)

Only start these after the MVP works.

1. **The Impostor:** Talk to three anonymous contestants; two use the same model and one uses a different model.
2. **Model Match:** Match several anonymous responses to the corresponding models.
3. **AI versus human:** Ask an independent LLM to guess the mystery model from the same transcript and compare its guess with the player's.
4. **Multilingual challenge:** Encourage code-switching and questions in different Indian languages.
5. **Daily challenge and leaderboard:** Compare scores on a shared model and prompt scenario.
6. **Model fingerprinting report:** Aggregate opt-in, anonymized guesses into a confusion matrix showing which models are frequently mistaken for one another.
7. **Streaming voice:** Replace push-to-talk with interruption-friendly conversation if supported by the available APIs and time budget.

## 11. Testing and success criteria

- [ ] A complete round works without typing.
- [ ] Every configured model can answer through the same voice.
- [ ] Five turns maximum and timer are enforced.
- [ ] Correct and incorrect guesses produce accurate results.
- [ ] Mystery identity is absent from network responses until reveal.
- [ ] A failed transcription or API request can be retried without consuming a turn.
- [ ] Microphone permission denial is handled gracefully.
- [ ] Test at least two supported languages.
- [ ] Measure speech-to-response latency and identify slow components.
- [ ] Play ten consecutive rounds and verify state resets correctly.
- [ ] Deploy the application and test on a different device or browser.

## 12. Demo

A 60–90 second demonstration:

1. Start a blind call.
2. Ask the mystery model a reasoning question.
3. Switch to an Indian language.
4. Listen to the spoken replies.
5. Guess the model.
6. Reveal the answer and score.
7. Show the Sarvam-powered voice pipeline.

**Pitch:** Can you tell which AI you're talking to by its answers alone? Model Who? turns model comparison into an interactive, multilingual voice game.

## 13. Scope decisions

The MVP is single-player, push-to-talk and limited to five available models. Model availability and latency must be tested early. Real-time full-duplex calls, multiplayer, public leaderboards and crowdsourced model analytics are optional rather than launch requirements.
