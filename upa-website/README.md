# UPA · Rent a property in Daet

A rental website for Daet, Camarines Norte: rooms, bed spaces, apartments,
houses and commercial spaces, with a street map, owner messaging, viewing
bookings, a landlord dashboard and **UPA AI**, an assistant powered by Meta's Llama.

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

## UPA AI (Llama)

Where AI is used:

1. **AI search** on Rent a property and on the home search box: type a sentence
   like "malapit sa UNC, may aircon, below 5k" and it sets the filters. If
   nothing matches, it loosens the search one step at a time and says what it changed.
2. **Assistant** (`assistant.html` and the "Ask UPA AI" button on every page):
   finds listings, compares areas and answers renting questions in English or Taglish.
3. **Price check** on every listing: compares the rent with the median of similar
   places in Daet (Good deal / Fair price / Above typical).
4. **Listing writer** in the landlord dashboard: "Write with UPA AI" drafts the description.

Without an API key everything runs in **offline mode** (a built-in engine).
To use the real Llama model for free:

1. Go to https://console.groq.com, sign in, open **API Keys**, create a key (starts with `gsk_`).
2. Paste it as `apiKey` in `config/ai-config.js`.
3. Reload the page. The dot in the assistant header turns green.

OpenRouter also works (`provider: "openrouter"`, model
`meta-llama/llama-3.3-70b-instruct:free`). A key in this file can be read by
anyone who has the files, which is fine for a class demo on your own laptop.

## Folders

- `css/styles.css`: all styles (light and dark themes, animations)
- `js/data.js`: listings, property types, amenities, FAQ
- `js/app.js`: accounts, listings, filters, messages, viewings, dashboard
- `js/ai.js`: UPA AI (Llama API + offline engine)
- `js/map.js`, `geo/daet-map.js`: the Daet street map (OpenStreetMap data)
- `js/motion.js`: text and scroll animations
- `images/`: photos (see `images/README.md`)
