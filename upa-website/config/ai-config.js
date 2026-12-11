/* UPA AI settings (the assistant, AI search and listing writer).

   UPA AI uses free AI models from Groq, Google Gemini or OpenRouter.
   Without a key it still works in "offline mode": a built-in engine that reads
   the listings and answers common questions, so the site can be shown offline.

   FOR THE PUBLIC WEBSITE (server.js, for example on Render) leave apiKey empty here.
   Put the keys on the server instead: GROQ_API_KEY, GEMINI_API_KEY and/or
   OPENROUTER_API_KEY. One is enough; with more, UPA AI moves to the next service
   when a model is busy. Open /api/ai/status to see which models are ready.

   Free keys (no credit card):
   - Groq:       https://console.groq.com > API Keys > Create API Key (starts with gsk_)
                 about 1,000 requests a day and 8,000 tokens a minute per model.
   - Gemini:     https://aistudio.google.com > Get API key (starts with AIza)
                 a small free daily allowance; Google may use free-tier prompts
                 to improve its products, so don't send private data.
   - OpenRouter: https://openrouter.ai/keys (starts with sk-or-)
                 "openrouter/free" picks one of its free models; 20 requests a
                 minute and 50 a day (1,000 a day after a one-time $10 credit).
   To change a model, put any chat model ID from that service's model list in
   "model" or "fallbackModels" (Gemini: "gemini-3.1-flash-lite"; OpenRouter: "openrouter/free").

   ONLY FOR A DEMO ON YOUR OWN LAPTOP (opening index.html from the files) you can
   paste a key below. A key placed here can be seen by anyone who opens the
   website's files, so never do this on a public website. */
window.UPA_AI_CONFIG = {
  provider: "groq",                  // "groq", "gemini" or "openrouter"
  apiKey: "",                        // paste your key here
  model: "openai/gpt-oss-120b",      // main model
  fallbackModels: ["qwen/qwen3.8-27b", "openai/gpt-oss-20b"],  // used when the main one is busy
  temperature: 0.4,
  proxy: "/api/ai",                  // the UPA server's AI address, used when apiKey is empty

  /* Optional backup provider, used only when every model above is busy.
     For example Gemini: provider "gemini", models ["gemini-3.1-flash-lite"]. */
  backup: {
    provider: "openrouter",          // "openrouter", "gemini" or "groq"
    apiKey: "",                      // paste the backup key here
    models: ["openrouter/free"]      // OpenRouter's free-model router
  }
};
