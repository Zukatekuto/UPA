/* UPA AI settings (the assistant, AI search and listing writer).

   UPA AI uses free open-weight AI models through Groq's free API:
   GPT-OSS 120B first, then Qwen if that model isn't available.
   Without a key it still works in "offline mode": a built-in engine that reads
   the listings and answers common questions, so the site can be shown offline.

   Get a free Groq key (about 3 minutes, no credit card):
   1. Go to https://console.groq.com and sign in with Google or GitHub.
   2. Open "API Keys", click "Create API Key", copy the key (starts with gsk_).
   3. Paste it below as apiKey and save.

   IMPORTANT: a key placed here can be seen by anyone who opens the website's
   files. That's fine for a class demo on your own laptop. For a public website,
   move the call to a small server (for example a Cloudflare Worker) instead. */
window.UPA_AI_CONFIG = {
  provider: "groq",                  // "groq" or "openrouter"
  apiKey: "",                        // paste your key here
  model: "openai/gpt-oss-120b",      // main model
  fallbackModels: ["qwen/qwen3.8-27b", "openai/gpt-oss-20b"],  // tried in order if the main one is gone
  temperature: 0.4
};
