# dogs-in-town-frontend

Dogs in Town customer portal and backoffice (Next.js).

## Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- shadcn/ui

## Setup

```bash
npm install
cp .env.example .env.local
npm run dev
```

Copy values from `.env.example` into `.env.local`. Do not commit `.env` or `.env.local`.

The portal calls the Express API. Start that API before using sign-in, catalogue or account pages.

## Env vars

See `.env.example`:

- `NEXT_PUBLIC_API_BASE_URL`
- `NEXT_PUBLIC_WHATSAPP_NUMBER`
- `NEXT_PUBLIC_MAIN_SITE_URL`
- `NEXT_PUBLIC_SHOP_URL`
- `NEXT_PUBLIC_TERMS_URL`
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` (optional; checkout still redirects only after the API creates a Stripe session)
- `NEXT_PUBLIC_GA4_MEASUREMENT_ID`
- `NEXT_PUBLIC_GOOGLE_ADS_ID`
- `NEXT_PUBLIC_META_PIXEL_ID`

Backend setup lives in the `dogs-in-town-backend` repository.

## Scripts

- `npm run dev` — local development
- `npm run build` — production build
- `npm run start` — serve production build
- `npm run lint` — ESLint
- `npm run typecheck` — TypeScript check
- `npm test` — Vitest unit tests
- `npm run format` — Prettier
