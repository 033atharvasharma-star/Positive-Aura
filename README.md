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

## Routes

| Path              | What it is                                                    |
| ----------------- | ----------------------------------------------------------- |
| `/`               | Marketing landing page                                        |
| `/signin` `/signup` | Business account auth (email + password)                    |
| `/build`          | Real onboarding — website URL → AI brand draft → save. **Requires sign-in.** |
| `/app`            | The dashboard demo. **Requires sign-in**; content is still example data. |

## Auth

Email + password. `src/auth.jsx` (`AuthProvider` / `useAuth`) checks `GET /api/auth/me`
on load; the session lives in an `httpOnly` cookie set by the backend, so a page
refresh keeps you signed in. `<RequireAuth>` gates `/build` and `/app`, redirecting
to `/signin?next=…`.

## The `/build` onboarding flow

`/build` calls the backend in `../Auraosbackend` (`/api/auth/*`, `/api/onboarding/draft`,
`/api/businesses`). In dev, `vite.config.js` proxies those paths to `BACKEND_URL`
(default `http://localhost:4000`) — so start the backend too
(`cd ../Auraosbackend && npm run dev`). In production, set `VITE_API_BASE_URL`
(and the frontend + backend must share a registrable domain — see the backend README).

The homepage "Aura Brand Brain" card and the `/app` dashboard are still static example
data — not wired to the signed-in user's saved profile yet.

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
Notes for production:
- Static hosts don't run the dev proxy — for live AI in Content Studio / Brand Check,
  deploy the `/api/ai` route as a serverless function that holds `ANTHROPIC_API_KEY`.
- Client-side routing needs a SPA fallback: rewrite all unknown paths to `index.html`
  (Netlify `/* /index.html 200`, Vercel `rewrites`, Cloudflare Pages `_redirects`) or
  `/build` and `/app` will 404 on refresh.
- Set `VITE_API_BASE_URL` to the deployed Auraosbackend URL. For the session cookie
  to work, the frontend and backend must share a registrable domain (e.g.
  `auraos.app` + `api.auraos.app`).

## Structure

```
public/          Official Aura6 Media favicons, icons, social/OG images, manifest
src/App.jsx      The app: Landing, SignIn/SignUp, Onboarding, AppShell, routing
src/auth.jsx     AuthProvider + useAuth (session state)
src/api.js       Fetch client for the Auraosbackend onboarding endpoints
src/main.jsx     React entry (BrowserRouter)
vite.config.js   Dev/preview server + Anthropic proxy + backend proxy
```
