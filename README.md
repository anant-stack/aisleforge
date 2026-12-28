# AisleForge

One-click video factory for the **Empty Aisle** YouTube channel (famous business collapses, simple English, USA audience).

Enter a topic, click **Generate Video**, and AisleForge does everything: writes a premium dark-stage collapse documentary script (real-research style, recent data, no invented numbers) (Cold Open peak number, Rise, Peak, Crack, Fall, Where It Is Now), fetches stock media, generates the narrator voice (Orus by default; Fenrir, Algenib, Rasalgethi, Charon selectable), and renders the final video for download. No server, no cost, no manual steps.

**Live:** https://anant-stack.github.io/aisleforge/

## How to use

1. Open the app (the live link above, or double-click `index.html` in Chrome).
2. In **Settings**, paste your free **Gemini API key** (required) and, optionally, an **Unsplash Access Key** for premium stock photos. Click **Save keys**. Keys stay in your browser's localStorage only.
3. Enter a topic, pick **Long 16:9 (4–6 min)** or **Short 9:16 (~55 sec)**.
4. Click **🚀 Generate Video** and keep the tab open. The four steps run automatically:
   - **Script** — Gemini writes hook-first beats with section and year markers, a title in the "WTF Happened to [Brand]?" / "[Brand] + fatal number" formula, and a 2–3 word thumbnail verdict (logged after the script step) (model fallback: `gemini-3.5-flash-lite` → `gemini-2.5-flash-lite` → `gemini-flash-latest`).
   - **Stock** — your uploaded clips/images first (optional, one file per beat in file-name order — name them 01, 02, 03...), then Internet Archive video clips → Unsplash photos → Openverse images → Wikimedia images → gradient scene for any remaining beats. Archive, Openverse and Wikimedia need no key.
   - **Voice** — Gemini TTS, Orus voice by default (selector: Orus, Fenrir, Algenib, Rasalgethi, Charon), one request per beat with an 8-second gap, automatic 65-second wait and retry on quota limits (429), plus caching and resume.
   - **Render** — Canvas + MediaRecorder at 1920×1080 or 1080×1920, dark stage with red/black accents, fast cuts every 2–3 seconds with changing zoom/pan, big bold counting numbers, pill labels, year markers, word-highlight captions in the safe zone, sound effects, background music, progress bar.
5. Click **Download video** (MP4 when the browser supports it, otherwise WebM — YouTube and Instagram accept both).

Rendering is real time: a 5 minute video takes about 5 minutes. Keep the tab open and do not let the laptop sleep.

## Free API keys (about 5 minutes, no card)

1. **Gemini** (script + Charon voice): https://aistudio.google.com/apikey
2. **Unsplash** (optional, premium stock photos): https://unsplash.com/developers → New Application → copy the Access Key.

## Honest limits

- **Free AI video generation without a watermark does not exist.** AisleForge uses real stock clips/photos plus motion graphics, like large faceless channels.
- **Free quotas:** Gemini's free tier has daily limits. One long video is about 16–20 voice requests plus 1 script request. If the quota runs out, try again tomorrow or create a new Gemini key — finished beats are kept and the run resumes. Unsplash free apps allow 50 requests per hour.
- **Check the facts:** verify AI-written numbers before publishing.
- **Stock relevance:** not every clip matches the topic exactly; Archive clips can be old or mixed quality.

## Project structure

```
index.html      the whole interface (one screen, one button)
css/styles.css  dark-stage red/black premium styling
js/app.js       the full pipeline: script, stock, voice, render
docs/setup.md   setup and launch guide
```

## Launching your own copy

This is a static site. Push it to GitHub and enable **Settings → Pages → Deploy from a branch → main / root**, or drop the folder on Netlify / Vercel. Every visitor uses their own free API keys, stored only in their browser.

## License

MIT — see [LICENSE](LICENSE).
