/* UPA AI settings (the assistant, AI search and listing writer).

   UPA AI uses free open-weight AI models through Groq's free API.
   Without a key it still works in "offline mode": a built-in engine that reads
   the listings and answers common questions, so the site can be shown offline.

   Get a free Groq key (about 3 minutes, no credit card):
   1. Go to https://console.groq.com and sign in with Google or GitHub.
   2. Open "API Keys", click "Create API Key", copy the key (starts with gsk_).
   3. Paste it below as apiKey and save.

   FREE LIMITS: on Groq's free plan each model allows about 8,000 tokens per
   minute and 1,000 requests per day (one question uses roughly 2,000 tokens).
   UPA AI rotates between the models below: when one is busy, the next one
   answers, and it goes back to the main model when it has room again.
   To change a model, put any chat model ID from https://console.groq.com/docs/models
   in "model" or "fallbackModels". For more room, add a backup provider below,
   or turn on Groq's pay-as-you-go plan (Settings > Billing) for much higher limits.

   IMPORTANT: a key placed here can be seen by anyone who opens the website's
   files. That's fine for a class demo on your own laptop. For a public website,
   leave apiKey empty and run server.js (see README): the key then stays on the
   server (GROQ_API_KEY) and the page sends questions through it automatically. */
window.UPA_AI_CONFIG = {
  provider: "groq",                  // "groq" or "openrouter"
  apiKey: "",                        // paste your key here
  model: "openai/gpt-oss-120b",      // main model
  fallbackModels: ["qwen/qwen3.8-27b", "openai/gpt-oss-20b"],  // used when the main one is busy
  temperature: 0.4,
  proxy: "/api/ai",                  // the UPA server's AI address, used when apiKey is empty

  /* Optional backup provider, used only when every model above is busy.
     OpenRouter (https://openrouter.ai, free account, "Keys" page) has free models:
     search the model list for ":free" and copy IDs into "models". */
  backup: {
    provider: "openrouter",
    apiKey: "",                      // paste an OpenRouter key here (starts with sk-or-)
    models: []                       // e.g. ["some-model-id:free"]
  }
};
