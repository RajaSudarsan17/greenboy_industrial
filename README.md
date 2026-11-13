# Green Boy India website

Public website for Green Boy India: diesel engines, generator sets and custom hybrid power systems.

Next.js 15 (App Router), React 19, TypeScript, Tailwind, three.js, motion, Lenis. Deployed on Vercel (Singapore).

## Pages

- `/` home with a live 3D product hero
- `/products` catalogue and product pages
- `/3d-explorer` every product in 3D, exploded, part by part
- `/teardown` working sequence and live readings
- `/genset-fit` fitment studio and CPCB IV+ guide
- `/factory-world` the production line in 3D
- `/industries`, `/contact`, legal pages

## Access

The site shows a maintenance page to the public. The owner opens `/owner-access?key=<OWNER_ACCESS_KEY>` once to set a private cookie, and `/owner-access?exit=1` to sign out. Set `MAINTENANCE_MODE=off` to open the site to everyone.

## Environment

- `OWNER_ACCESS_KEY` secret for the owner link
- `MAINTENANCE_MODE` set to `off` to go public
- `WEBSITE_DB_URL`, `RESEND_API_KEY`, `RFQ_NOTIFY_TO`, `RFQ_FROM` for the contact form

## Develop

```bash
npm install
npm run dev
```
