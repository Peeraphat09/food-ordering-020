# ครัวป้าศรีหน้ามอ 020

Thai campus canteen demo. The customer orders at `/`, tracks the queue at `/order/Q-001` (use the actual code), and the kitchen updates orders at `/vendor`.

## Run locally

1. Use Node.js 22.18+ and run `npm ci`.
2. Copy `.env.example` to `.env.local` and fill in the MySQL password, a `VENDOR_PIN` (4+ characters, the kitchen PIN) and a `VENDOR_SESSION_SECRET` (random, 16+ characters, e.g. `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`). The kitchen page `/vendor` and its API stay locked until both are set. Login lasts 12 hours (checked on the server) and the kitchen screen has a logout button. Do not commit `.env.local`.
3. Run `npm run db:setup -- --check` to check access before making any database changes. Run `npm run db:setup` to create only this project's three `_020_tb` tables and add missing menu items. The script reads the menu back to check it.
4. Run `npm run dev`. For a production build, run `npm run build` then `npm start`.

`npm test` checks prices, checkout inputs and status changes. For the HTTP and database smoke tests, start the app on port 3100 (`npm start -- --port 3100`), then run `npm run test:smoke`. Use a test database with the schema and seed first: the smoke test creates and deletes an order, which uses up a queue number.

## Hosting

Use a private GitHub repository and set the five `DB_*` values plus `VENDOR_PIN` and `VENDOR_SESSION_SECRET` as server-only Vercel environment variables (no `NEXT_PUBLIC_` prefix). Keep the deployment behind access protection that covers all pages **and** API calls. This is a class demo: the vendor API does not have separate user accounts or permissions, and order codes are sequential. Do not expose it publicly or use real customer data. Confirm the professor's MySQL server allows connections from your deployment before running the live demo.
