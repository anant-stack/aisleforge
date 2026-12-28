# Setup Guide

## Laptop par chalana
1. Repo folder download/clone karo.
2. `index.html` double-click → Chrome me khulegi.
3. API fail ho toh folder me terminal: `python -m http.server 8000`
   phir `http://localhost:8000` kholo.

## Free API keys (~5 minute, card nahi lagta)
1. **Gemini** (script + Charon voice): https://aistudio.google.com/apikey
2. **Unsplash** (premium stock photos): https://unsplash.com/developers → New Application → Access Key. Internet Archive video clips + Openverse/Wikimedia images bina kisi key ke chalte hain.

App ke Settings me paste karke Save karo. Keys sirf localStorage me rehti hain.

## GitHub par push + launch (apne account se)
```
git remote add origin https://github.com/<tumhara-username>/aisleforge.git
git push -u origin main
```
Phir GitHub repo → Settings → Pages → Branch: main → Save.
Site `https://<username>.github.io/aisleforge/` par live ho jayegi.
