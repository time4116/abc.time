# ABC Time

A multilingual kids' educational app — letters, phonics, and numeracy in English, Spanish, and French. Built with React Native / Expo.

---

## Tech Stack & Architecture

| Layer | Choice |
|-------|--------|
| Framework | React Native + Expo (managed workflow) |
| Language | TypeScript (strict) |
| State | React Context — one context per domain (`ProgressContext`, `ProfileContext`, `SettingsContext`, `StreakContext`) |
| Audio | OpenAI TTS (`tts-1-hd` for English; `gpt-4o-mini-tts` with native-speaker prompts for French & Spanish) |
| Storage | AsyncStorage, keyed per profile |
| Testing | Jest + ts-jest |

### Confidence scoring

Two scoring strategies are used depending on what each metric needs to convey:

- **Letter recognition** — raw accuracy (`correct / attempts`). Parents see honest ratios that don't decay just because time has passed.
- **Numeracy (counting + multiplication)** — exponential moving average (EMA, α = 0.3). Recent performance outweighs old mistakes so the game adjusts quickly when a child improves.

Distractor selection in the recognition game is weighted toward the child's lowest-confidence letters so practice targets gaps rather than strengths.

---

## Test Coverage

![Coverage](https://img.shields.io/badge/coverage-100%25-brightgreen)

94 tests across all contexts, utilities, and game logic. Run locally with:

```bash
docker compose run --rm -T app npx jest --coverage
```

Coverage summary: **100% statements / 100% branches / 100% functions / 100% lines**

---

## Local Development

Requires Docker — no local Node or Expo install needed.

```bash
# Start Expo dev server (tunnelled via ngrok)
docker compose up

# Run tests
docker compose run --rm -T app npx jest

# Type check
docker compose run --rm -T app npx tsc --noEmit
```

---

## Screenshots

*Add screenshots here once the first TestFlight build is live.*
