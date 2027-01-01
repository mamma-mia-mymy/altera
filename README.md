# ALTERA

A private companion for one person's year: narrated reality sessions, affirmations, goals, habits, a journal and a real astrology section. It installs on an iPhone from Safari, works in airplane mode and has no account or tracking.

## Put it online with GitHub Pages

1. Create a new, empty repository on GitHub, for example `altera`. On a free GitHub plan, Pages only works with **public** repositories, so anyone could see the code and the recordings. Nothing you write in the app is in there.
2. From this folder, run these one at a time. Use your own address in the third one.

   ```powershell
   git init -b main
   ```
   ```powershell
   git add .; git commit -m "ALTERA"
   ```
   ```powershell
   git remote add origin https://github.com/mamma-mia-mymy/altera.git
   ```
   ```powershell
   git push -u origin main
   ```
3. On GitHub, open **Settings**, then **Pages**, and set **Source** to **GitHub Actions**.
4. Open **Actions**, choose **Publish ALTERA**, then **Run workflow**. When it turns green, the address is `https://mamma-mia-mymy.github.io/altera/`.

After that, every push to `main` publishes a new version. Phones pick it up the next time ALTERA opens with a connection.

`personal/` holds birth details used by one test. Git ignores it, so it's never uploaded. Type your details into the app instead. They stay on the phone.

## Install it on an iPhone

1. Open the address in **Safari**, on Wi‑Fi.
2. Tap **Share**, then **Add to Home Screen**, then **Add**.
3. Open ALTERA from its new icon and set it up **there**. Safari and the Home Screen app don't share storage.
4. Leave it open for about a minute the first time, so it can save itself and your first two sessions.
5. For a trip, go to **Profile, Downloads** and choose the categories you want. The full library is about 60 MB for each narrator.

## Check that it works offline

1. In **Profile, What works offline**, "App saved on this phone" should say **Yes**.
2. Download one category in **Profile, Downloads**.
3. Close ALTERA completely by swiping it away. Turn on airplane mode, and turn off Wi‑Fi as well.
4. Open it from the Home Screen. Every screen should open.
5. Play a session marked **On this phone** and lock the phone. The sound should carry on.
6. Write a journal entry, tick a habit, close the app and open it again. Both should still be there.

## What needs a connection

| Always works offline | Works once downloaded | Needs a connection |
|---|---|---|
| All screens, goals, habits, journal, vision board | Narrated sessions and affirmations | Sessions marked Streams online |
| New library sessions and affirmations as text | Giving your own text a voice, after a 92 MB download | AI-written scenes, lines and chat |
| Chart, transits and moon phases | | App updates |
| Soundscapes, Posy's Notebook and simple companion replies | | |

## Plans for the hard part

Setting a goal, or finishing a session, leads to two questions: "What might stop you?" and "If that happens, what will you do?" The answers become one sentence, such as "If I'm too tired, I'll do five minutes and stop there." It shows on the goal, under that step in today's priorities, and in Posy's reply when you say you're stuck. Both questions can be skipped. The suggested answers are in `src/content/plans.ts`. Naming an obstacle and making an if-then plan are among the better-studied ways to follow through, and the Methods page says how strong that evidence is.

Plans are stored with the goal or the day on the phone, and they're included in backups. They aren't sent to an AI service.

## Posy's Notebook

Posy asks five questions to begin with, then at most one a day: the dream life, the person you want beside you, money, compliments, hard days, and what should never come up. Every answer is a note you can change or remove.

- **Tapped answers** have a passage recorded in every narrator's voice, and sessions include the ones that are yours.
- **Your own words** can't be recorded ahead of time, so they appear in writing: affirmations, journal questions and Posy's messages.
- **Compliments** follow the kind and tone you like, and skip the ones that feel fake.
- **Off limits** topics are kept out of everything the app chooses for you.

Notes stay on the phone and in the backups you make. They aren't part of this repository, and they're never sent to the optional AI service. Posy learns only from these questions, not from free chat.

The questions, answers and recorded lines are in `src/content/notebook.ts`. After changing a line, record it again with `scripts/render-voice.mjs --only you-`.

## The tour and Help

The first time someone finishes setting up, Posy offers a one-minute tour. It opens the real screens and lights up one thing on each. It can be skipped at any point, and played again from Help. People who already use ALTERA aren't interrupted by it.

Help is the **?** at the top of Home, and a row in Profile. It can be searched, works offline, and its **Show me** buttons take you to the real control. Posy also answers questions about the app in the chat, such as "How do I change the narrator?"

The tour's words are in `src/content/tour.ts` and the Help pages are in `src/content/help.ts`. To point at something new, give it a `tip` where it's drawn. `npm run check:content` fails if a page names a button that isn't in the app, or points at something that isn't there.

## Optional AI

ALTERA doesn't need AI to work. To get newly written scenes, fresh lines and real conversation, set up the small private service in [`server/`](server/README.md). Your key stays on that service and never reaches the app.

## Working on it

```powershell
npm install --ignore-scripts
```
```powershell
npm run dev
```

| Command | What it does |
|---|---|
| `npm run build` | Checks types, builds `dist/` and writes the offline file list |
| `npm run preview` | Serves the build. Offline mode only exists in a build, not in `npm run dev` |
| `npm run check:content` | Checks every scene and affirmation against the writing rules |
| `npm run test:chart` | Compares the astrology engine with Swiss Ephemeris. Needs `personal/birth.json` |
| `npm run test:service` | Tests the AI service with a stand-in, so it costs nothing. Run `npm install --ignore-scripts` in `server/` first |
| `npm run render:voice` | Re-records narration after you edit the writing. Options are at the top of `scripts/render-voice.mjs` |

| Where | What's there |
|---|---|
| `src/content/` | Scenes, affirmations, notebook questions, guided practices, methods and daily themes, in plain text |
| `src/lib/engine/` | Builds sessions, days, affirmation sets and companion replies, and avoids repeats |
| `src/lib/audio/` | Player, mixer, soundscapes, downloads and the on-device narrator |
| `src/lib/astro.ts` | Chart, transits and sky events |
| `src/lib/store.ts` | On-device storage, backup and restore |
| `src/sw.js` | Offline support |

## Credits

Narration is made with [Kokoro‑82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0). Jack and Luca are blends of its voices, lowered a little, and Luca has Italian pronunciation rules on top. The recipes are in `src/lib/audio/recipes.ts`. Planet positions come from [Astronomy Engine](https://github.com/cosinekitty/astronomy) (MIT). Icons are from [Lucide](https://lucide.dev) (ISC).
