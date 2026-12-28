# Empty Aisle — Video Factory

Tumhari apni free video pipeline. Topic dalo → script → Charon voice → stock clips → render → download.
Koi server nahi, koi cost nahi, Muse ki usage zero (app ek baar ban gayi, ab tum khud chalao).

## Chalana kaise hai (laptop par)

Sabse easy: `index.html` par double-click karo, Chrome me khul jayegi.

Agar API calls fail hon (browser file:// par kabhi rokta hai), toh folder me terminal kholo:

```
python -m http.server 8000
```

Phir browser me `http://localhost:8000` kholo. (Python na ho toh VS Code ka "Live Server" extension bhi chalega.)

## Free API keys (ek baar, ~5 minute)

Teeno keys free hain, card nahi lagta:

1. **Gemini** (script + Charon voice) — https://aistudio.google.com/apikey → "Create API key"
2. **Pexels** (stock video/photo) — https://www.pexels.com/api/ → account banao → "Your API Key"
3. **Pixabay** (backup stock) — https://pixabay.com/api/docs/ → login ke baad key wahi dikhti hai

App ke Settings me teeno paste karke **Save keys** dabao.
Keys sirf tumhare browser ke localStorage me rehti hain — code me nahi, kahin upload nahi.
Ye file kisi ko bhejni ho toh pehle app me **Clear** dabana.

## Video banana

1. Topic likho (e.g. `Joann — 800 stores closed in one year`), format chuno: Long 16:9 (4–6 min) ya Short 9:16 (~55 sec).
2. **Generate script** — yt-script/yt-retention ke rules prompt me embedded hain: pehle 15 sec hook, beech me re-hooks, end me payoff, ek hi CTA. Shorts me CTA platform-neutral hai (follow + comment, subscribe nahi, naam nahi).
3. Beats check/edit karo — narration, stock search words, bada number, sound (ting/notification/impact).
4. **Charon voice** — har beat alag generate hota hai taaki captions exact sync hon.
5. **Fetch stock** — Pexels video → Pixabay video → Openverse image → Wikimedia image → gradient scene. Pexels/Pixabay key na ho toh bhi chalega (Openverse/Wikimedia free, no key).
6. **Render** — real-time hota hai (5 min video ≈ 5 min render). Tab khula rakho, laptop sleep off rakho.
7. **Download** — MP4 supported browser me MP4, warna WebM (YouTube/Instagram dono lete hain).

Bina keys ke dekhna ho toh **Demo** button dabao — Party City Short ka ready script load ho jayega.
Apni script hai toh paste kar do, har paragraph ek beat banega.

## Honest limits

- **Free AI video generation bina watermark ke exist nahi karta** (na OpenRouter par, na kahin aur — ye pehle research me confirm ho chuka hai). Isliye app stock clips + motion graphics use karti hai, bilkul bade faceless channels ki tarah. Baad me paise lagao toh yahi app me paid video model jod sakte hain.
- **Free quotas:** Gemini free tier ki daily limit hai. Ek long video ≈ 16–20 voice requests + 1 script. Limit khatm ho toh agle din ya kuch ghante baad. Pexels/Pixabay free keys ki bhi hourly limit hai, normal use me khatm nahi hoti.
- **Facts:** AI script ke numbers publish se pehle khud verify karo. Prompt me "number invent mat karo" likha hai, phir bhi check tumhari zimmedari hai.
- **Stock match:** Har clip exact topic ka nahi hoga. Beat ka stock search badal kar dobara fetch karo jab tak sahi na lage.
- **Render quality:** 1920×1080 (long) / 1080×1920 (short), 30fps, 12 Mbps. Source clips 1080p hain isliye 1440p ka fayda nahi.

## Repo structure

```
aisleforge/
├── index.html        # App entry (premium glass UI)
├── css/styles.css    # Glassmorphism + animations
├── js/app.js         # Pipeline: script → voice → stock → render
├── docs/setup.md     # Keys + laptop setup guide
├── README.md
├── LICENSE           # MIT
└── .gitignore
```

## Launch karna ho toh

Ye static site hai — GitHub Pages / Netlify / Vercel par free launch ho jayegi
(repo push karke Pages on karna hoga, apne GitHub account se).
Dhyaan rahe: launch par har user apni khud ki free API keys dalega,
keys browser ke localStorage me hi rehti hain.
