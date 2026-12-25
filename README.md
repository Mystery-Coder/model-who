# Model Who?

Five AI models share one synthetic voice. Talk to a randomly selected contestant and guess which model is answering. You have five questions and 90 active seconds; the clock pauses while the server processes a turn and while the reply plays. A correct guess earns 500 points plus 100 per unused question.

## Run locally

Requires Node.js 20.9 or newer, a browser with microphone support, and a Sarvam key with **Bulbul v4 Pro** and Token Factory access.

1. Run `npm ci`.
2. Copy `.env.example` to `.env.local` and set `SARVAM_API_KEY`.
3. Run `npm run dev` and open `http://localhost:3000`.

The server uses `saaras:v4` for transcription, Token Factory V2 for chat, and `bulbul:v4-pro` with a single bilingual speaker for playback. English and Hindi are selectable. Chat can follow the latest spoken language within a round while the round’s TTS settings stay fixed.

| Contestant | Token Factory ID |
| --- | --- |
| Sarvam 105B | `sarvam-105b-conversations` |
| DeepSeek | `deepseekv4.1-flash-1017-interactive` |
| Qwen | `qwen38-27b` |
| GLM | `glm5.3-flash` |
| Gemma | `gemma4` |

`npm test` checks round state and scoring. `npm run typecheck` checks TypeScript and `npm run build` builds the production app.

## Deploy

Deploy as one Next.js application on a Node.js host with HTTPS and support for a 120-second route timeout. Set `SARVAM_API_KEY` and a shared `REDIS_URL` on the server. `REDIS_URL` is optional locally; without it, round state is held in process memory and is lost on restart.

Round records in Redis expire after two hours of inactivity. They include the conversation text and the latest synthesized reply for retry recovery. The app does not retain raw microphone audio after a request; Sarvam processes it for transcription. Games played, accuracy, and streak are stored in the player’s current browser.
