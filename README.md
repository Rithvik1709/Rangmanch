# रंगमंच Rangmanch

**A shadow-puppet theatre for the books you grew up hearing but can't read.**

Photograph a page of a story in any of ten Indian languages (Hindi, Bengali, Gujarati, Kannada, Malayalam, Marathi, Odia, Punjabi, Tamil or Telugu) and it is staged as a shadow-puppet play, in the tradition of Karnataka's Togalu Gombeyaata. Every character becomes a dyed-leather puppet on a lamp-lit screen with its own voice, and the Sutradhar, the storyteller of Indian theatre, narrates. The speaking puppet presses up against the screen while the others drift back into soft shadow, and the paragraph being spoken lights up on your photo. Under each line the caption also shows it in Roman letters, and each word lights up as it's spoken, so over a few stories you start to read the script yourself.

Stop the show to ask any character something, and they step forward and answer in their own voice, knowing only the part of the story you've heard. Characters only walk on stage once they've spoken, so even the stage keeps the no-spoiler rule. The next day, a character asks you to retell the story, on screen or on a live voice call, and every moment you remember lights an oil lamp.

It is for people who speak their mother tongue but can't comfortably read its script.

The ten languages are the ones every Sarvam step covers: reading the page, voices, listening and Roman letters. Each one has its own voice cast, its own lines for the retelling, a sample story and a free romaniser for its script. Bengali, Gujarati and Punjabi have only a few Bulbul voices each, so when a story needs more, their casts borrow the Hindi voices Sarvam recommends for those languages. Assamese, Urdu and the other scheduled languages aren't included yet, because Bulbul doesn't voice them.

Built for the Sarvam Year-End Hackathon 2026, **Read More Books** track.

## How it works

| Step | What happens | Sarvam product |
| --- | --- | --- |
| **Snap** | Each page photo becomes text blocks in reading order, with positions | Document AI Parse (`sarvam-vision-v1`) |
| **Cast** | Each page is split into narrator and character lines with emotions, and character facts and key story moments are pulled out and tied to the paragraph where they happen | `sarvam-105b` with JSON schema output |
| **Perform** | Every line is voiced, three lines ahead, with voices chosen by gender and age (children get kids' voices) | Text to speech `bulbul:v4-flash` |
| | Each line is also shown in Roman letters, and each word lights up in time with the voice | Transliteration (Mayura) |
| **Interrupt** | Tap to talk, mixed Hindi-English is fine | Speech to text `saaras:v4` (codemix) |
| | The character answers in character and in their voice | `sarvam-105b-conversations` + `bulbul:v4-flash` |
| **Remember** | The next day you retell the story aloud. Each key moment is checked | Speech to text `saaras:v4` + `sarvam-prism` |
| | For anything missed, the character gives a hint and you try again. Every hint is checked first, and rewritten if it gives the answer away | `sarvam-105b-conversations` + `sarvam-prism` + `bulbul:v4-flash` |
| | Or the character calls you, and you retell the story on a live voice call in the browser | Sarvam Voice Agents |

Every page feeds one story store, saved in your browser: lines, cast, character facts, key moments, progress, and recall attempts.

### The no-spoiler rule is enforced in code

Characters can't spoil what's ahead because the server never sends the model anything you haven't heard. `src/lib/gate.ts` cuts the story at the last line you finished, drops every fact tied to a later paragraph, and only lets you ask characters who have already spoken. The prompt also says not to guess the future, but the gate doesn't rely on it. `tests/gate.test.ts` checks that page two never reaches a question asked during page one.

## Run it

Requirements: Node.js 20 or newer.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000 and pick a sample story. The example config runs in **free test mode**, so no API key is needed and nothing is spent.

For live Sarvam calls, get a key from [indus.sarvam.ai](https://indus.sarvam.ai/key-management), put it in `.env.local`, and clear `SARVAM_MOCK`.

```
SARVAM_API_KEY=your-key
SARVAM_MOCK=
SARVAM_BUDGET_INR=20
```

```bash
npm test          # 43 tests, no network
npm run typecheck
npm run build
```

## Free test mode and credit protection

Sarvam gives ₹100 of signup credit. Rangmanch protects it three ways.

**1. Free stand-ins for every service.** `SARVAM_MOCK=all` replaces all eight. A comma list replaces only some, for example `SARVAM_MOCK=tts,stt`.

| Service | Live | Free stand-in |
| --- | --- | --- |
| `parse` | Document AI | Returns the sample story's next page |
| `script` | sarvam-105b | Splits quoted speech from narration |
| `tts` | bulbul:v4-flash | Your browser's built-in speech, a different pitch per character |
| `stt` | saaras:v4 | Your browser's speech recognition where available, or typing |
| `chat` | sarvam-105b-conversations | Template answers and hints built only from what you've heard |
| `score` | sarvam-prism | Keyword matching against each moment, and for hints |
| `translit` | Transliteration (Mayura) | A built-in romaniser for all nine scripts |
| `call` | Voice Agents | None. The call button only appears with live calls and an agent set up (see below) |

**2. Record once, replay free.** Every live result is saved under `.cache`: page readings by image hash, scripts by page text, and audio by voice and line. Cached results are used even in test mode.

**3. Budget cap.** Each live call is estimated and checked against `SARVAM_BUDGET_INR` before it is sent. The bar at the bottom of every page shows the running total. It is an estimate, so check the Sarvam dashboard for your real balance.

Rough costs: about ₹3.60 to add and perform a page (₹0.50 reading, ₹0.10 script, about ₹3 voices), about ₹3 more for its Roman letters, and a few paise per question, retelling or hint check. A call sets aside ₹10.50 (3 minutes at ₹3.50).

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `SARVAM_API_KEY` | none | Sarvam API key, used only on the server |
| `SARVAM_MOCK` | empty | `all`, `none`, or a comma list of `parse`, `script`, `tts`, `stt`, `chat`, `score` |
| `SARVAM_BUDGET_INR` | `20` | Stop live calls once estimated spend reaches this |
| `CACHE_DIR` | `.cache` | Where results, audio and the spend ledger are kept. Use `/tmp/rangmanch` on read-only hosts |
| `SAMVAAD_ORG_ID`, `SAMVAAD_WORKSPACE_ID`, `SAMVAAD_APP_ID` | none | The Voice Agents agent that makes the next-day call |
| `SAMVAAD_API_KEY` | `SARVAM_API_KEY` | Only if Voice Agents uses a different key |
| `SAMVAAD_APP_VERSION` | latest committed | Pin one committed version of the agent |

## Turning on the next-day call

The call uses Sarvam Voice Agents, so the agent itself is set up once in the [Voice Agents dashboard](https://indus.sarvam.ai/samvaad).

1. Create an agent with the ten languages above as its languages.
2. On the **Variables** tab, add these input variables: `character`, `about_character`, `story_title`, `story_language`, `story`, `moments`. Rangmanch fills them in when the call starts.
3. Give it an instruction like this one, inserting each variable with `@`:
   > You are @character from the story "@story_title". @about_character Yesterday the listener heard this story: @story. Its key moments are: @moments. Ask the listener to retell the story in their own words, in @story_language or mixed with English, and listen without interrupting. When they finish, tell them warmly which moments they remembered. For one moment they missed, give a short hint that asks where, when or how someone felt, without naming it, and let them try again. Keep every reply under 25 words, and say goodbye after about three minutes.
4. Commit a version, then copy the org, workspace and app IDs from **Deploy with code** into `.env.local`.

The browser never sees your key. It asks `/api/call/…` for a one-time call link, and the server adds the key and sets aside 3 minutes of the budget in one step, so two calls can't slip past the cap together. The server only answers requests from the app's own pages, and gives out at most one link every 30 seconds. The app hangs up after 3 minutes, and the agent's instruction says goodbye then too. Voice Agents has no server-side limit on call length, so someone holding a link could keep a call open longer; keep the budget low on a public deployment. When the call ends, everything you said is checked with Prism and the lamps light up, the same as an on-screen retelling.

## Preloading a story for judges

1. Run with live calls and add the story's pages, for example Premchand's *Idgah* from a public-domain original.
2. Press **Perform** once so every line is voiced and cached.
3. Press **Export** and save the file as `public/stories/idgah.json`.
4. Add it to `public/stories/index.json`:
   ```json
   [{ "id": "idgah", "title": "ईदगाह", "language": "hi-IN", "file": "idgah.json", "note": "Premchand · Hindi" }]
   ```
5. Run `npm run bake-demo` to copy the cached readings, scripts, audio and Roman lines into `demo-cache/`, and commit it. The deployed app replays those for free.

## Deploy

The app is a standard Next.js project and deploys to Vercel as is. Set `SARVAM_API_KEY`, `SARVAM_BUDGET_INR`, and `CACHE_DIR=/tmp/rangmanch`, and leave `SARVAM_MOCK` empty for live calls. `demo-cache/` is bundled with the server functions. On serverless hosts the `/tmp` cache and the spend ledger reset when an instance restarts, so treat the budget cap as a safety net, not an exact limit.

## Project layout

```
src/
  app/
    page.tsx                      Library: new story, samples, import
    story/[id]/page.tsx           Story workspace
    story/[id]/recall/page.tsx    Next-day retelling
    api/parse/…                   Document AI job start and polling
    api/script/route.ts           Page to performance script, facts and moments
    api/tts/route.ts              One line to speech, cached
    api/transliterate/route.ts    Lines to Roman letters, cached
    api/listen/route.ts           Speech to text for clips up to 30 seconds
    api/ask/route.ts              In-character answer behind the spoiler gate
    api/recall/score/route.ts     Which moments a retelling covered
    api/recall/hint/route.ts      A hint for a missed moment, checked before it's spoken
    api/call/[...path]/route.ts   A one-time Voice Agents call link, with the key added on the server
    api/usage/route.ts            Test mode and estimated spend
  components/
    Stage.tsx, Puppet.tsx         The shadow-puppet stage and the puppets, drawn in SVG from each character's gender and age
    StoryWorkspace.tsx            Stage, console, page, script and troupe
    AskPanel.tsx                  Interrupting the show
    RecallSession.tsx             The next-day retelling with oil lamps
    CallPanel.tsx                 The next-day call
  hooks/                          Playback, recording, saved stories, usage
  lib/
    gate.ts                       The no-spoiler gate
    story.ts                      Story store: pages, progress, recall
    script.ts, scriptShape.ts     Prompt, schema, and cleanup for scripts
    ask.ts, recall.ts, stt.ts     Character answers, scoring, hint checks, listening
    transliterate.ts, romanise.ts Roman letters from Sarvam, and the free romaniser
    wordTiming.ts                 Which word to light as the voice plays
    call.ts, callAgent.ts         Call links on the server, and what the agent is told
    parse.ts, tts.ts, chat.ts     Sarvam calls
    mock.ts, fixtures.ts          Free stand-ins and sample stories
    retellings.ts                 The sample story in eight more languages
    phrases.ts                    Each language's lines for greetings, hints and praise
    budget.ts, cache.ts           Spend cap and record-once cache
    voices.ts                     Voice pools and casting, per language
    db.ts, storyFile.ts           Browser storage, import and export
tests/                            Gate, story store, stand-ins, scripts, Roman letters, calls, languages
```
