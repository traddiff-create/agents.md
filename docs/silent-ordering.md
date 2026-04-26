# Silent Drink Ordering

## Purpose

Silent ordering lets a guest order drinks from a table QR code without raising a
hand during a show. Bartenders see the order in a lightweight dashboard, then
enter and settle it in the existing POS. There is no in-app payment or POS write
integration in this MVP.

## Runtime Surfaces

Guest route:

- `/order/[tableCode]`
- Table code is opaque and non-guessable; local demos use `demo-t01-local`.
- The server validates the table code before exposing the drink menu.
- The page rejects empty carts, quantities over 12 per drink, invalid drinks,
  invalid table codes, and notes longer than 160 characters.
- Each submit includes a client-generated idempotency key so browser retries or
  double taps do not create duplicate orders.

Staff route:

- `/staff/orders`
- Staff sign in through `/api/staff/login`.
- Production requires `STAFF_ORDER_PIN` and `STAFF_SESSION_SECRET`.
- The staff session is an HttpOnly signed cookie.
- The dashboard polls active orders and supports `new -> claimed -> delivered`.
- Staff can cancel active orders for cleanup.

API routes:

- `GET /api/order/[tableCode]` returns table context and available drinks.
- `POST /api/order/[tableCode]` creates a drink order.
- `POST /api/staff/login` sets the staff session cookie.
- `POST /api/staff/logout` clears the staff session cookie.
- `GET /api/staff/orders` lists active orders.
- `PATCH /api/staff/orders/[orderId]` updates order status.

## Demo Mode

In development, if `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are missing,
the app uses an in-memory demo store. Demo mode can also be forced with:

```env
SILENT_ORDERING_DEMO_MODE=1
```

Demo mode includes seeded WRC tables and starter drinks. It is process-local and
clears when the Next dev server restarts. Leave the staff PIN blank to open the
dashboard in demo mode.

Demo URLs:

- Guest: `http://localhost:3000/order/demo-t01-local`
- Staff: `http://localhost:3000/staff/orders`

## Production Data Path

The production path uses Supabase tables and the service-role key from the
server-side Next API only. Browser clients never receive the service-role key.

Required environment variables:

```env
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
STAFF_ORDER_PIN=
STAFF_SESSION_SECRET=
```

The schema is owned by `wrcapp/supabase/migrations/`. The silent-ordering
migration defines:

- `venue_tables`
- `drink_menu_items`
- `drink_orders`
- `drink_order_items`
- `create_drink_order(...)` RPC for atomic order creation

The RPC validates the table, normalizes item quantities, snapshots menu names and
prices, stores the idempotency key, inserts order rows and item rows, and returns
the complete order in a single database transaction.

## Status Workflow

Allowed transitions:

- `new -> claimed`
- `new -> cancelled`
- `claimed -> delivered`
- `claimed -> cancelled`

Delivered and cancelled orders are terminal for the MVP.

## Validation Checklist

Run:

```bash
pnpm lint
pnpm run dev
```

Manual demo checks:

- Open `/order/demo-t01-local`.
- Add drinks and submit.
- Open `/staff/orders`.
- In demo mode, leave PIN blank and open the queue.
- Confirm the new order appears.
- Claim it, then mark it delivered.
- Confirm invalid table code, empty cart, excessive quantity, unavailable drink,
  long note, bad PIN, and invalid status transitions are rejected.

Do not run `pnpm build` during agent sessions.
