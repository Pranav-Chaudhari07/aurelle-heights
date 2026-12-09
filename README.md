# Aurelle Heights — Interactive 3D Real-Estate Website

A luxury residential project site built for the **Olentra Technologies Software Engineer Intern assignment**.
Two sculpted towers in Hyderabad's Financial District that visitors can explore in 3D, floor by floor,
apartment by apartment — then book a viewing through a real email backend.

> AI tools were used, as the brief explicitly allows. Every part is explainable: see *Architecture* below.

## What it does

| Brief requirement | Where |
|---|---|
| 3D hero, orbit/rotate, project name + tagline, About/Contact menu, Book a viewing | `components/BuildingScene.tsx` (Three.js), hero in `app/page.tsx` |
| Floor picker; chosen floor lights up on the 3D model; "Level 10" + View floor plan | Floor list (Levels 3–18) + pulsing gold band on both towers; clicking a floor on the towers also selects it |
| Floor view; hover/tap an apartment → card with type, area, beds, baths, balconies, availability | Top-down floor plan grid + live apartment card |
| Apartment floor plan with room labels, key numbers, Book a viewing | SVG plan + specs table |
| 360° tour of ≥2 rooms, drag to look around, tabs | `components/Panorama.tsx` — Living + Kitchen, Primary Bedroom, Sky Balcony |
| Book a viewing form sends a real email via backend | `backend/` — Bun + Elysia + Nodemailer over SMTP (Gmail app password) |
| Nice-to-have: day/sunset/night switch | Lighting switch in the hero (sky, sun, window glow) |
| Nice-to-have: loading state, mobile controls, performance | Dynamic-import loading screens, touch orbit/pinch-friendly canvas, capped pixel ratio, procedural geometry (no heavy model downloads) |
| Nice-to-have: automatic confirmation email | Backend sends a confirmation to the visitor as well as the request to the sales inbox |

## Architecture

```
Browser ── Next.js (App Router, TypeScript) ── Three.js scenes (client-only, dynamic import)
   │
   └── POST /contact ──▶ Bun + Elysia API ── Nodemailer/SMTP ──▶ sales inbox + visitor confirmation
```

- **Frontend:** Next.js 15 + React 19 + TypeScript. The 3D building is procedural Three.js geometry
  (stacked floor slabs with canvas-generated facade textures, podium, pool, landscaping) — no external
  model files, so it loads fast and has no licence issues. Custom orbit controls: drag to rotate,
  scroll to zoom, click a floor to select it (raycasting).
- **360° tour:** equirectangular room textures generated on a canvas at runtime, mapped inside a
  Three.js sphere; drag to look around. No external panorama assets needed.
- **Backend:** Bun + Elysia with schema-validated `POST /contact` and `GET /health`.
  Sends two emails over SMTP: the viewing request (with `replyTo` = visitor) and a visitor confirmation.
  HTML in emails is escaped; validation rejects bad input with 422.
- **Data:** `lib/data.ts` — floors and apartments are deterministic (stable availability/prices),
  so the UI never flickers between renders.

## Run locally

Frontend (http://localhost:3000):

```bash
npm install
cp .env.example .env.local   # set NEXT_PUBLIC_API_URL if backend is not on :4000
npm run dev
```

Backend (http://localhost:4000):

```bash
cd backend
bun install
cp .env.example .env         # fill in SMTP values (see below)
bun run dev
```

Production build check: `npm run build && npm run start`.

## Environment variables

Frontend:

| Variable | Meaning |
|---|---|
| `NEXT_PUBLIC_API_URL` | Base URL of the deployed Elysia backend, e.g. `https://aurelle-api.onrender.com` (no trailing slash) |

Backend (`backend/.env`, never committed):

| Variable | Meaning |
|---|---|
| `PORT` | Port to listen on (hosts usually inject this) |
| `SMTP_HOST` | `smtp.gmail.com` |
| `SMTP_PORT` | `465` (SSL) or `587` (STARTTLS) |
| `SMTP_USER` | Gmail address that sends the mail |
| `SMTP_PASS` | Gmail **app password** (Google Account → Security → App passwords; requires 2-Step Verification). Not the account password. |
| `MAIL_TO` | Inbox that receives viewing requests |
| `MAIL_FROM` | Optional; defaults to `SMTP_USER` |
| `CORS_ORIGIN` | Frontend origin(s), comma-separated, or `*` |

**Security:** secrets live only in environment variables. `.env*` is git-ignored (except `.env.example`),
and no secret is present in this repository.

## Deployment

1. **Backend first** (Render / Railway / Fly.io): deploy the `backend/` folder.
   - Build: `bun install` · Start: `bun src/index.ts`
   - Set the backend env vars above. A ready-made `render.yaml` is included for Render Blueprints.
   - Verify: open `https://<backend>/health` → `{"ok":true,"mailConfigured":true}`.
2. **Frontend** (Vercel): import this repo, framework preset *Next.js*, root directory = repo root.
   - Set `NEXT_PUBLIC_API_URL=https://<backend>` and redeploy.
3. **Test the live form** end-to-end: submit a viewing request and confirm both emails arrive.

## Assets & licences

- No third-party 3D models, images or panoramas. The building, landscaping, facades and 360° rooms are
  generated procedurally in code (Three.js geometry + canvas textures), so there are no asset licences to track.
- Libraries: Next.js, React, Three.js, Elysia, Nodemailer (all MIT-licensed).
- "Aurelle Heights", prices and availability are invented for this assignment.

## Decisions & trade-offs

- **Procedural 3D over downloaded models:** instant load, full control of the floor-highlight interaction,
  no licence risk; the trade-off is a stylised rather than photoreal building.
- **Custom orbit controls** instead of `OrbitControls`: fewer dependencies and click-to-pick-a-floor
  raycasting integrated with drag detection.
- **Separate backend** (not a Next.js API route) because the brief requires Bun + Elysia.
- **Deterministic apartment data** so availability is consistent for every visitor during evaluation.

## What I would improve next

- Real glTF tower model + baked lighting; camera fly-to animation when a floor is picked.
- Hosted 360° photos of a real show flat; lead storage in a database alongside email.
- Analytics on floor/apartment interest, and Hindi/Telugu localisation.
