# Setup Guide

## Run it on your laptop

1. Download or clone this repository.
2. Double-click `index.html` — it opens in Chrome.
3. If API calls fail from a `file://` page, run this in the folder and open `http://localhost:8000`:

```
python -m http.server 8000
```

## Free API keys (about 5 minutes, no card)

1. **Gemini** (required — script + Charon voice): https://aistudio.google.com/apikey
2. **Unsplash** (optional — premium stock photos): https://unsplash.com/developers → New Application → copy the Access Key.

Internet Archive video clips and Openverse / Wikimedia images work with no key at all, so the app renders even before you add an Unsplash key.

Paste the keys into **Settings** in the app and click **Save keys**. Keys are stored only in your browser's localStorage — never uploaded, never in the code.

## Make a video

1. Enter a topic, for example `Saks Global — bankrupt 12 months after a $2.7 billion merger`.
2. Pick **Long 16:9** or **Short 9:16**.
3. Optionally upload your own stock clips/images (used first, in file-name order). Click **🚀 Generate Video** once. Script (Cold Open, Rise, Peak, Crack, Fall, Now), stock, voice and the dark-stage fast-cut render run automatically. The log shows the title and a 2–3 word thumbnail verdict suggestion.
4. Keep the tab open until the render finishes, then click **Download video**.

If a quota limit stops the voice step, click **Generate Video** again later — finished beats are kept and it resumes where it stopped.

## Publish on GitHub Pages

Push this repository to GitHub, then open **Settings → Pages → Build and deployment → Deploy from a branch → `main` / `(root)` → Save**.

The site goes live at `https://<your-username>.github.io/aisleforge/`.
