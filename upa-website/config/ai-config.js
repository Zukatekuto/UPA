/* UPA AI settings (the assistant, AI search, listing writer).

   UPA AI runs on Meta's Llama models through a free API. Without a key it still
   works in "offline mode": a built-in engine that reads the listings and answers
   common questions, so the site can be demonstrated without internet.

   Free setup with Groq (about 3 minutes, no credit card):
   1. Go to https://console.groq.com and sign in with Google or GitHub.
   2. Open "API Keys", click "Create API Key", copy the key (starts with gsk_).
   3. Paste it below as apiKey and save. Keep provider "groq".

   Or with OpenRouter (also free for ":free" models):
   1. Go to https://openrouter.ai, sign in, open Keys and create a key (sk-or-...).
   2. Set provider: "openrouter", paste the key, and use a free Llama model such as
      "meta-llama/llama-3.3-70b-instruct:free".

   IMPORTANT: a key placed here can be seen by anyone who opens the website's
   files. That's fine for a class demo on your own laptop. For a public website,
   move the call to a small server (for example a Cloudflare Worker) instead. */
window.UPA_AI_CONFIG = {
  provider: "groq",                  // "groq" or "openrouter"
  apiKey: "",                        // paste your key here
  model: "llama-3.3-70b-versatile",  // Groq: llama-3.3-70b-versatile or llama-3.1-8b-instant
  temperature: 0.4
};
