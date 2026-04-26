# WRC Comedy Web Prototype

Next.js Pages Router web surface for West River Comedy Club. The root app owns
the public pitch page, guest QR drink ordering flow, and bartender order
dashboard. The nested `wrcapp/` repo owns the native app, shared Kotlin models,
and Supabase schema migrations.

## Local Development

Install dependencies:

```bash
pnpm install
```

Start the Next dev server:

```bash
pnpm run dev
```

Open:

- Public site: `http://localhost:3000`
- Guest drink ordering demo: `http://localhost:3000/order/demo-t01-local`
- Staff order dashboard: `http://localhost:3000/staff/orders`

Do not run `pnpm build` during agent sessions. Use the dev server for browser
testing and hot reload.

## Validation

```bash
pnpm lint
```

The lint command intentionally runs `tsc --noEmit` because `next lint` is no
longer available in the Next 16 CLI.

## Silent Ordering

The silent ordering MVP lets a guest scan a table QR code, pick drinks, add an
optional note, and submit the order without interrupting the show. Staff view the
order queue in a simple dashboard and manually process payment in the venue POS.

Routes:

- `/order/[tableCode]` guest ordering page
- `/staff/orders` bartender dashboard
- `/api/order/[tableCode]` guest table context and order creation
- `/api/staff/login` and `/api/staff/logout`
- `/api/staff/orders` and `/api/staff/orders/[orderId]`

Local-only demo table codes:

- `demo-t01-local`
- `demo-t02-local`
- `demo-t03-local`
- `demo-t04-local`
- `demo-bar-local`

When Supabase credentials are not configured in development, the app
automatically uses an in-memory demo store with seeded WRC tables and drinks.
Leave the staff PIN blank in demo mode.

Production QR codes are generated per environment through the Supabase table-code
rotation RPCs in `wrcapp/supabase/migrations`; do not reuse local demo codes.

For production-like local testing, copy `.env.local.example` to `.env.local` and
set the required Supabase and staff session values.

See [docs/silent-ordering.md](docs/silent-ordering.md) for architecture,
validation rules, and production notes.
