# UPA · Rent a property in Daet

A rental website for Daet, Camarines Norte: rooms, bed spaces, apartments,
houses and commercial spaces, with a street map, owner messaging, viewing
bookings, a landlord dashboard, **3D tours with AR**, and **UPA AI**, an assistant
powered by free AI models through Groq (GPT-OSS and Qwen), Google Gemini or OpenRouter.

Open `index.html` in Chrome, Edge or Firefox. No install or server is needed.

## Pages

| File | Page |
| --- | --- |
| `index.html` | Home: search, categories, newest listings, areas, owner section |
| `rent.html` | Rent a property: filters, AI search, results with a live map |
| `map.html` | Map of every rental in Daet, grouped by area |
| `how-it-works.html` | Renting steps, where AI helps, safety checklist |
| `owners.html` | For owners: why list, listing steps |
| `help.html` | FAQ search and contact form |
| `assistant.html` | UPA AI chat |

The listing page, sign-in, account settings and the landlord dashboard open
on top of whichever page you are on. A listing can be linked directly, for
example `rent.html#room-10`.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Landlord | demo@upa.com | demo1234 |
| Renter | student1@gmail.com | password123 |

Both are also one-click buttons in the sign-in window. New accounts get a
6-digit email code; without email set up, the code is shown on screen
(see `config/email-config.js` to send real emails).

Data (accounts, saved places, messages, viewings, new listings) is kept in
the browser's local storage. To start fresh, clear site data for the page.

## UPA AI

Where AI is used:

1. **AI search** on Rent a property and on the home search box: type a sentence
   like "malapit sa UCN, may aircon, below 5k" and it sets the filters. If
   nothing matches, it loosens the search one step at a time and says what it changed.
2. **Assistant** (`assistant.html` and the "Ask UPA AI" button on every page):
   finds listings, compares areas and answers renting questions in English or Taglish.
3. **Price check** on every listing: compares the rent with the median of similar
   places in Daet (Good deal / Fair price / Above typical).
4. **Listing writer** in the landlord dashboard: "Write with UPA AI" drafts the description.

UPA AI can use three free AI services. One key is enough; with more than one, UPA AI
moves to the next service whenever a model is busy or a key stops working:

| Service | Free key | Models UPA AI uses | Free limits (Dec 2026) |
|---|---|---|---|
| **Groq** | https://console.groq.com → API Keys (`gsk_…`) | GPT-OSS 120B, Qwen, GPT-OSS 20B | about 1,000 requests a day and 8,000 tokens a minute per model |
| **Google Gemini** | https://aistudio.google.com → Get API key (`AIza…`) | Gemini 3.1 Flash-Lite, Gemini Flash | a small daily allowance; Google may use free-tier prompts to improve its products |
| **OpenRouter** | https://openrouter.ai/keys (`sk-or-…`) | `openrouter/free` (picks one of its free models) | 20 a minute, 50 a day (1,000 a day after a one-time $10 credit) |

One question uses about 2,000 tokens. When a model reaches its limit, UPA AI switches to the
next one at once (Groq's models first, then Gemini, then OpenRouter) and goes back to the main
model when it has room. Only if all of them are busy does it answer from **offline mode**, a
built-in engine (also used when there is no key).

To try it on your own laptop without the server (opening `index.html` from the files):

1. Go to https://console.groq.com, sign in, open **API Keys**, create a key (starts with `gsk_`).
2. Paste it as `apiKey` in `config/ai-config.js` (for Gemini or OpenRouter, also change
   `provider` and `model`; the comments in the file show how).
3. Reload the page. The assistant header shows "GPT-OSS 120B · online".

A key in this file can be read by anyone who has the files, which is fine for a
class demo on your own laptop. Delete or regenerate the key when the demo is over.

## Putting it online (Render) with the key kept secret

The repository has a small server, `server.js` (no packages to install, Node 18+). It serves
this website and passes UPA AI questions to Groq, Gemini or OpenRouter, so the keys stay on
the server: leave `apiKey` empty in `config/ai-config.js` and the page uses the server automatically.

- **Run it on your computer:** `GROQ_API_KEY=gsk_... node server.js`, then open http://localhost:3000
  (Windows PowerShell: `$env:GROQ_API_KEY="gsk_..."; node server.js`).
- **Render:** New → Blueprint → pick the repository. Render reads `render.yaml` and asks for
  the keys; paste at least one. You get an `https://….onrender.com` link (AR works on phones).
- **Adding or changing a key later:** open the service in Render → **Environment** → add or edit
  `GROQ_API_KEY`, `GEMINI_API_KEY` or `OPENROUTER_API_KEY` → **Save, rebuild and deploy**.
- **Checking it:** open `https://<your-site>.onrender.com/api/ai/status` (or `/api/status`).
  `"ok": true` with a list of models means UPA AI is online; `"ok": false` means no key is set.
  If that page says "Page not found", the site is running as a Render *Static Site* instead of
  the Node web service from `render.yaml`, so UPA AI can't reach the server; create it with
  New → Blueprint.
- **Updating:** push to the branch named in `render.yaml` and Render redeploys by itself.
  Nothing needs to be deleted.
- Optional settings on the server: `GROQ_MODELS`, `GEMINI_MODELS`, `OPENROUTER_MODELS`
  (comma-separated, main model first), `AI_RATE_PER_MIN` (default 20 per visitor).
- On Render's free plan the server sleeps after about 15 minutes without visitors; the first
  visit after that takes up to a minute to load.

## 3D tours, 360° photos and AR

Listings with a **3D** or **360°** badge have a virtual tour (filter: Filters → "Has 3D or 360° tour").
Open the listing and choose **Walk inside in 3D** or **View in 360°**.

- **Walk inside** (listings 1, 8 and 9): a furnished, life-size 3D interior. You start inside
  the unit at eye height. On a phone, move with the joystick at the bottom left and drag
  anywhere to look around; pinch to zoom. Tap **Motion** to look around by turning the phone
  (the phone asks for permission the first time). The room chips at the bottom jump to each
  room, and **Dollhouse** shows the whole unit from above (tap a room to walk into it).
  On a computer, use WASD or the arrow keys and drag with the mouse.
- **360° photos**: owners can add a 360° photo (a 2:1 "equirectangular" JPG, such as the
  panorama mode of Google Street View, Insta360 or a Ricoh Theta) under "360° photo" in the
  listing form. It is kept in this browser (IndexedDB) and opens in the same viewer.
- **3D scans**: owners can still upload a **.glb** scan (for example from Polycam, Scaniverse
  or RealityScan). Browsers cannot use a phone's LiDAR sensor directly, so the scan is made
  in one of those apps and the exported .glb is uploaded here. It is kept in this browser
  (IndexedDB) and opens in the walk-inside viewer.
- **AR ("View in AR")** places the model at real size in the camera view. It needs a phone
  (Chrome on Android with Google Play Services for AR, or Safari on iPhone/iPad) and an
  `https://` address. On a laptop the button is hidden and a note explains this.
- The viewer is `js/tour3d.js`, built on three.js (`js/vendor/three.bundle.min.js`, MIT).
  It is loaded only when a tour is opened. The demo interiors are `images/models/*.glb`,
  generated by `tools/3d` (see `tools/3d/README.md`). When the site is opened from the files
  instead of a web address, the same models load from the `*.glb.js` copies next to them,
  so the tours work there too (AR still needs a phone and an `https://` link). Google's `<model-viewer>`
  (`js/vendor/model-viewer.min.js`, Apache 2.0) is only used for AR.

## Folders

- `css/styles.css`: all styles (light and dark themes, animations)
- `js/data.js`: listings, property types, amenities, FAQ
- `js/app.js`: accounts, listings, filters, messages, viewings, dashboard
- `js/ai.js`: UPA AI (Groq, Gemini and OpenRouter + offline engine)
- `js/tour3d.js`, `js/vendor/three.bundle.min.js`: the 3D and 360° tour viewer
- `js/vendor/model-viewer.min.js`: AR on phones
- `images/models/`: the demo 3D interiors (built by `../tools/3d`)
- `js/map.js`, `geo/daet-map.js`: the Daet street map (OpenStreetMap data)
- `js/motion.js`: text and scroll animations
- `images/`: photos (see `images/README.md`)
