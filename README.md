# ARZU — online store

E-commerce site for **ARZU**, an Egyptian apparel brand: comfortable loungewear, plus-size women's clothing (XL · 2XL · 3XL) and children's wear. English and Arabic (RTL), prices in EGP, delivery fees per governorate, cash on delivery, guest checkout and an admin dashboard.

**Stack:** Next.js 16 (App Router, Cache Components, Server Actions) · TypeScript · PostgreSQL + Prisma 7 · Auth.js v5 · Tailwind CSS v4 · Zustand (cart)

---

## Getting started

Requirements: Node.js 20+ and a PostgreSQL database (a free [Neon](https://neon.tech) project or a local PostgreSQL).

```bash
npm install                      # also runs `prisma generate`
cp .env.example .env             # then fill in the values (see below)
npm run db:migrate               # creates the tables
npm run db:seed                  # ARZU catalogue (32 products), 27 governorates, pages, admin user
npm run dev                      # http://localhost:3000
```

### Environment variables (`.env`)

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Connection used by the app. On Neon use the **pooled** string (host contains `-pooler`). |
| `DIRECT_URL` | Connection used by Prisma migrations and the seed. On Neon: same host **without** `-pooler`. Locally: same as `DATABASE_URL`. |
| `AUTH_SECRET` | Session encryption key — generate with `npx auth secret`. |
| `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET` | Optional. "Continue with Google" appears automatically when both are set. |
| `NEXT_PUBLIC_SITE_URL` | Public URL of the store (used in metadata and payment return URLs). |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Default WhatsApp number for orders, international format without `+` (e.g. `201001234567`). Once an admin saves **Site content → Footer & contact**, that number is used instead. |
| `LOW_STOCK_THRESHOLD` | Sizes at or below this stock show as low-stock alerts in the admin (default 5). |
| `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` / `SEED_ADMIN_NAME` | The store owner's account (**super admin**), created by `npm run db:seed` or `npm run admin:password`. |
| `CALLMEBOT_PHONE` / `CALLMEBOT_API_KEY` | Optional. When both are set, every new order sends a WhatsApp message (order number, total, pieces, governorate and a link to the order in admin; no customer details) to that number through the free [CallMeBot](https://www.callmebot.com) service. Activate it from that phone as CallMeBot explains; the key only works for the number that activated it. A failed alert is logged and never affects the order. |
| `META_CAPI_TOKEN` / `META_CAPI_TEST_CODE` | Optional. The Meta Pixel (`src/lib/fbq.ts`) runs on the storefront without setup and sends PageView, ViewContent, AddToCart, InitiateCheckout and Purchase with product data only (model codes, prices, quantities in EGP). With `META_CAPI_TOKEN`, each order's Purchase is also sent from the server through the Conversions API, with the customer's phone and name SHA-256 hashed and the order number as the event ID, so Meta counts it once. `META_CAPI_TEST_CODE` (from Events Manager → Test events) is for testing only; leave it empty otherwise. Nothing is tracked on the customer's order page, password reset or invitation pages, because their address is a private link. A failed server event is logged and never affects the order. |
| `RESEND_API_KEY` / `EMAIL_FROM` | Optional. When set, admin invitations and **Forgot password** links are emailed automatically through [Resend](https://resend.com). Without them, the Admins page gives you the invitation link to send, and customers who forget their password are asked to message you on WhatsApp (you send them a link from **My account**). |
| `PAYMOB_*`, `FAWRY_*` | Optional online payments — see [Payments](#payments). |

> `.env` is git-ignored. Never put real credentials in `.env.example` — that file is committed.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Develop, build for production, run the production build |
| `npm run typecheck` / `lint` | TypeScript and ESLint checks |
| `npm run db:migrate` | Create/apply migrations in development (`prisma migrate dev`) |
| `npm run db:deploy` | Apply migrations in production (`prisma migrate deploy`) |
| `npm run db:seed` | Add sample data that is missing (categories, products, governorates, pages, admin). Safe to re-run: it never overwrites anything edited in the admin, but it re-creates sample products, sizes or pages that were deleted |
| `npm run db:studio` | Browse the database in Prisma Studio |
| `npm run admin:password` | Make the `SEED_ADMIN_EMAIL` account a super admin and set its password from `SEED_ADMIN_PASSWORD` (creates it if missing) |

---

## Using the store

**Storefront** — English at `/`, Arabic at `/ar` (right-to-left). The store follows the visitor's phone or browser language: an Arabic phone opening any English page is sent to the Arabic page, and the other way round (phones in other languages see the page as linked). Once a visitor uses the language switcher, that choice is remembered (cookie `arzu-lang`) and wins. Search-engine crawlers and link previews (WhatsApp, Facebook, Telegram) always get the page they asked for. Customers can browse by category, filter by size and price, search by product name or model code (4 or 5 digits, e.g. `2701` or `92848`), add sizes straight from product cards, and check out as guests. Checkout validates Egyptian mobile numbers (010 / 011 / 012 / 015, Arabic digits and `+20` accepted), updates the delivery fee as soon as a governorate is chosen, and ends on a confirmation page with the order number (e.g. `ARZ-10045`) and an **Order via WhatsApp** button. Customers can track an order at `/track` with the order number and phone, or create an account to see their order history and change their password. **Forgot password?** on the sign-in page emails a one-time link (valid 1 hour) when email is set up; otherwise it opens WhatsApp with a message to the store, and an admin replies with a reset link.

**Admin** — sign in at `/login` with the admin account, then open `/admin`:

- **Overview:** revenue (excluding cancelled orders), pending orders, low-stock sizes with inline restocking, recent orders.
- **New-order alerts:** while any admin page is open, the admin checks for new orders every 30 seconds. A new order pops up with a short sound (after you've clicked once on the page, as browsers require), the Orders link shows how many orders wait for confirmation, and the Overview and Orders list update by themselves. On a computer, allow notifications (the prompt, or the bell next to the ARZU logo) to also get a notification while you're in another tab or app. The bell turns the sound and notifications on or off for that browser. A background tab stops checking after 2 hours, so the database can sleep, and catches up when you return to it. Phones don't get these notifications from a background tab; use the WhatsApp alert (`CALLMEBOT_*` above) for that.
- **Orders:** filter by status, search by order number / name / phone, open an order to see the address and notes, call the customer, change the status and mark payment as received. **WhatsApp the customer** from the order page: pick a ready-made message (hello, confirm order, couldn't reach you, confirmed, shipped, thank you, cancelled) in English or Arabic, edit it, and open WhatsApp with it typed in — the message for the order's current status is preselected, and the green icon next to each phone number in the orders list opens that message directly. Links in the messages go to the customer's order page on `NEXT_PUBLIC_SITE_URL` (or the address the admin is using when that is unset or localhost). Messages are sent from whichever WhatsApp account is open on the admin's phone or WhatsApp Web.
- **Products:** create and edit products (model code, English/Arabic text, prices, image URLs, sizes and stock), hide/show and feature them.
- **Restock requests:** when a size is sold out, the product page offers **Notify me when available** instead of Add to cart. Signed-in customers with a phone number on their account (or from a past order) are added in one tap; others enter their WhatsApp number. This page lists who is waiting for which size, sizes that are back in stock first. Use the green **WhatsApp** button to open a ready-made "it's back" message in the customer's language with the product link, then **Notified**. The menu badge shows how many waiting customers can be told now.
- **Quick stock:** for sales made outside the website (in the shop, at a bazaar, on WhatsApp / Instagram / Facebook, wholesale) and for new pieces arriving. Type a model code, set how many pieces of each size were sold or received, and save; the website's stock changes at once, linked sizes change together, and a sale that would take more than is in stock changes nothing. The last few changes can be undone from the same screen. It only changes stock: no order or revenue is recorded. **Record a sale** on the Overview opens it.
- **Categories:** names, size-guide type and an optional parent. A category with a parent is a subcategory: *Kids* has *Boys* and *Girls*, shown as a dropdown in the menu and as tabs on the Kids page, and the Kids page lists the products of both. Products go in the subcategory (e.g. *Boys*).
- **Shipping zones:** choose the **shipping rate** — a **fixed rate** (one fee for all of Egypt; 0 = free shipping) or **by location** (each governorate's own fee) — and set each governorate's fee, delivery days and whether you deliver there. Customers always pick their governorate for the address; orders keep the fee they were charged.
- **Site content:** announcement bar (on/off), home-page hero (texts, buttons, image), highlights row (up to 4, with icons), footer tagline, WhatsApp number, phone, email and social links, and the title/description used by search engines and link previews — all in English and Arabic. Each section saves separately and is live immediately.
- **Pages:** information pages such as *Shipping & delivery*, *Exchange policy* and *About ARZU* (three are created by the seed). Published pages are served at `/pages/<slug>` (Arabic: `/ar/pages/<slug>`) and can be linked in the footer. Text format: a blank line starts a new paragraph, `## ` starts a heading, `- ` starts a bullet point.

**Admins and roles.** There are two admin roles. **Admins** can use the whole dashboard. **Super admins** (the store owner) can also open **Admins** to invite people by email and remove admins. An invitation is a personal link that works once and expires after 7 days: the invitee opens it, creates their admin account (or signs in with the invited email) and gets access. Removing an admin takes effect immediately, because admin access is checked against the database on every request. Every admin can change their password under **My account**, and create a one-time **password reset link** (valid 24 hours, sent by WhatsApp or email) for a customer who forgot theirs; only super admins can create one for another admin. A new link replaces older ones, and links stop working once the password changes. If the store owner is locked out, `npm run admin:password` still works.

### Stock rules

- Stock is reserved **when the order is placed**, inside a database transaction that only succeeds if every size still has enough pieces — two customers can never buy the last piece twice.
- Changing an order to **Cancelled** returns its items to stock; moving it out of Cancelled takes them again (refused if there isn't enough).
- Marking a cash-on-delivery order **Delivered** also marks it paid.
- Orders keep a snapshot of each item (title, model code, size, price, image), so editing or deleting a product never changes past orders.

### Product images

Product photos are in `public/images/products`, named `<model code>-<photo number>.jpg` (resized to 1200 px wide for the web; the full-size originals are in `public/images/Real Products`). To add photos for a new product, put a web-sized copy in that folder and enter its path (e.g. `/images/products/2708-1.jpg`) in the product editor — or paste image URLs (`https://…`) or paths under `public/`. Photos from `res.cloudinary.com`, `images.unsplash.com` and `i.imgur.com` are automatically resized and optimized; add your image host to `images.remotePatterns` in `next.config.ts` to optimize others (other hosts still display, unoptimized). Use 3:4 portrait photos for the best result.

---

## How it's built

```
prisma/            schema.prisma, migrations, seed.ts + seed-data.ts
src/proxy.ts       language routing (/shop → English, /ar/shop → Arabic) and admin guard
src/auth*.ts       Auth.js (email/password + optional Google), JWT sessions with roles
src/actions/       Server Actions: checkout, cart validation, auth, tracking, admin CRUD
src/lib/data/      database reads — catalog.ts is cached, admin/orders are always fresh
src/lib/content/   editable site content: zod schemas, defaults, cached reads
src/lib/i18n/      locale helpers and the English/Arabic dictionaries
src/lib/payments/  payment providers (COD, Paymob, Fawry)
src/app/[lang]/    storefront pages (root layout per language)
src/app/admin/     admin dashboard (separate root layout)
src/components/    store/, admin/ and ui/ components
```

- **Languages.** Every storefront route lives under `app/[lang]`. The proxy serves unprefixed URLs from `/en` (so English URLs stay clean) and redirects `/en/...` to the canonical unprefixed URL. Interface text lives in `src/lib/i18n/dictionaries/en.ts` and `ar.ts` — TypeScript makes sure both have the same keys. Products, categories, pages and the editable site content store their own English and Arabic fields.
- **Caching.** The app uses Next.js Cache Components. Catalogue and site-content reads (`src/lib/data/catalog.ts`, `src/lib/content/queries.ts`) are cached with `"use cache"` and tagged; Server Actions call `updateTag` after orders and admin edits, so the storefront updates immediately. Anything that depends on the visitor (session, search filters, order pages) streams in behind `<Suspense>`. Because catalogue pages are prerendered, **`npm run build` needs the database to be reachable**.
- **Security.** Every admin page and admin action checks the session role on the server (the proxy check is only a fast first filter). Order pages are reached through an unguessable token, or the order number plus the customer's phone.

### Payments

Cash on delivery is the active payment method. `src/lib/payments/index.ts` defines a small provider interface with **Paymob** and **Fawry** implementations; each one stays hidden ("coming soon" at checkout) until its credentials are set (`PAYMOB_API_KEY`, `PAYMOB_INTEGRATION_ID`, `PAYMOB_IFRAME_ID` or `FAWRY_MERCHANT_CODE`, `FAWRY_SECURITY_KEY`, `FAWRY_BASE_URL`). When enabled, the customer is sent to the provider's hosted payment page after placing the order. These integrations have **not been tested against the providers' sandboxes**, and payment confirmation is manual (an admin uses *Mark as paid*; there is no webhook yet) — test both with sandbox credentials before enabling them.

---

## Deployment

1. Create the production database and set all environment variables on your host (Vercel, a VPS, …). Set `NEXT_PUBLIC_SITE_URL` to the real domain and a strong `AUTH_SECRET`.
2. Run `npm run db:deploy` (and `npm run db:seed` once for the shipping zones and admin user, or add zones in the admin).
3. `npm run build && npm start` (or let your host build). The build must be able to reach the database.
4. Use a strong `SEED_ADMIN_PASSWORD`. Re-running the seed never changes an existing admin's password; to change it, edit `.env` and run `npm run admin:password`.

When self-hosting on several instances, set `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` to the same value on all of them.
