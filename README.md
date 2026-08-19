# AuraOS Brand — Brand Brain MVP
**By Aura6 Media** · "Your brand. Remembered by AI."

A premium SaaS MVP: landing page + app (Dashboard, Brand Brain, Content Studio,
Brand Check, Content Library, Assets, Usage & Billing, Settings). Built with
Vite + React + Tailwind. Uses the official Aura6 Media brand assets.

## Run it

```bash
npm install
npm run dev
```

Open the URL it prints (usually http://localhost:5173).

## Enable the AI features (Content Studio + Brand Check)

These call a model at runtime. To turn them on:

1. Copy `.env.example` to `.env`
2. Add your key:  `ANTHROPIC_API_KEY=sk-ant-...`  (get one at https://console.anthropic.com/)
3. Restart:  `npm run dev`

The key stays server-side — the browser calls `/api/ai`, and the Vite dev proxy
(in `vite.config.js`) forwards the request to Anthropic with your key attached.
Without a key, those two pages show a clear message; everything else works fully.

Optional: set `AI_MODEL` in `.env` to any model your account can access
(defaults to `claude-sonnet-5`).

## Build for hosting

```bash
npm run build     # outputs static site to /dist
npm run preview   # preview the build locally (proxy still works via .env)
```

`/dist` is static and deployable to Netlify, Vercel, Cloudflare Pages, etc.
Note: static hosts don't run the dev proxy — for live AI in production, deploy the
`/api/ai` route as a serverless function that holds `ANTHROPIC_API_KEY`.

## Structure

```
public/          Official Aura6 Media favicons, icons, social/OG images, manifest
src/App.jsx      The entire application (single file)
src/main.jsx     React entry
vite.config.js   Dev/preview server + Anthropic proxy
```
