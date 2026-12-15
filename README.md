<div align="center">

# 🧶 Wool Wishes · crochetology lab

A cute pastel-green online shop for handmade crochet, with cats, frogs and little paw prints
wandering across the screen.

**🌐 Live site: [wool-wishes.pages.dev](https://wool-wishes.pages.dev)** &nbsp;·&nbsp;
Instagram: [@wool___wishes](https://www.instagram.com/wool___wishes/)

<img src="docs/screenshots/shop-home.png" alt="Wool Wishes home page" width="900">

</div>

## What it does

**For customers**

- Browse every creation, with categories, search and sorting
- Product pages with yarn colours to pick from and "only 2 left" stock badges
- A basket and checkout with **no online payment**: customers pay in person, on pickup or delivery
- An order code to **track the order** (code + phone number) from "new" to "delivered"
- A **custom order form** to describe a dream piece, pick colours and attach an inspiration photo
- Works on phones, tablets and computers

**For the maker (private admin space, sign-in required)**

- Overview of new orders, pieces to crochet, this month's total and items running low
- Orders: call or WhatsApp the customer in one tap, then move the order along
  (new → confirmed → crocheting → ready → delivered) with private notes
- Products: add, edit, hide or feature pieces, set stock or "made to order", upload photos and frame them (drag, pinch to zoom, rotate, or show the whole photo)
  (shrunk automatically so the site stays fast)
- Wishes: the custom requests inbox, with the customers' inspiration photos

## Screenshots

*Screenshots use made-up demo data.*

### The shop

<table>
  <tr>
    <td><img src="docs/screenshots/shop-catalog.png" alt="All creations"></td>
    <td><img src="docs/screenshots/shop-product.png" alt="Product page"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/shop-basket.png" alt="Basket and checkout"></td>
    <td><img src="docs/screenshots/shop-track.png" alt="Order tracking"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/shop-custom.png" alt="Custom order form"></td>
    <td></td>
  </tr>
</table>

### The admin space

<table>
  <tr>
    <td><img src="docs/screenshots/admin-overview.png" alt="Admin overview"></td>
    <td><img src="docs/screenshots/admin-orders.png" alt="Orders"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/admin-products.png" alt="Products"></td>
    <td><img src="docs/screenshots/admin-product-editor.png" alt="Product editor"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/admin-wishes.png" alt="Custom wishes inbox"></td>
    <td></td>
  </tr>
</table>

### On a phone

<table>
  <tr>
    <td><img src="docs/screenshots/mobile-home.png" alt="Home on a phone" width="260"></td>
    <td><img src="docs/screenshots/mobile-product.png" alt="Product on a phone" width="260"></td>
    <td><img src="docs/screenshots/mobile-admin-orders.png" alt="Admin orders on a phone" width="260"></td>
  </tr>
</table>

## How it's built

Everything runs on free plans.

| Part | What it uses |
|---|---|
| **Front end** | React 19, Vite, TypeScript, React Router. Hand-written CSS and hand-drawn SVG illustrations (no UI library) |
| **Hosting** | [Cloudflare Pages](https://pages.cloudflare.com), as a static site |
| **Back end** | [Supabase](https://supabase.com): Postgres database, sign-in for the admin, photo storage |
| **Security** | Row-level security rules in the database. Prices and stock are checked by a database function (`place_order`), never trusted from the browser. Visitors can only track an order with its code *and* phone number |

There is no server to run: the website talks to Supabase directly, and the database rules decide
what each visitor is allowed to read or change.

## Run it on your computer

```powershell
npm install
npm run dev
```

Then open http://localhost:5173.

Without Supabase keys the site runs in **demo mode**: products, orders and photos are saved in your
browser only, so everything can be tried safely. `npm run demo` forces demo mode even when `.env`
holds the real keys.

## Connect the database (Supabase)

1. Create a free project on [supabase.com](https://supabase.com).
2. **SQL Editor → New query**: paste all of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
3. **Authentication → Sign In / Providers**: turn off **Allow new users to sign up**.
4. **Authentication → Users → Add user**: the shop owner's email and a strong password
   (tick *Auto Confirm User*).
5. Make that account an admin (SQL editor, with the real email):
   ```sql
   insert into public.admins (user_id, email)
   select id, email from auth.users where email = 'owner@example.com';
   ```
6. Copy `.env.example` to `.env` and fill in the project URL and the **publishable** key
   (the **Connect** button, or Project Settings → API Keys). Never use the secret key here.
7. Restart `npm run dev`: the site now uses the real database.

## Deploy

The site is hosted on Cloudflare Pages (project `wool-wishes`). The Supabase values in `.env` are
built into the site, so build on a computer that has the `.env` file:

```powershell
npx wrangler login
npm run deploy
```

`wrangler login` is only needed once. `npm run deploy` builds the site and uploads the `dist` folder.
`public/_redirects` makes page links work when someone refreshes or shares them.

Supabase's free plan pauses a project after a week without any visits. Normal shop traffic keeps it
awake; a paused project can be restored from the Supabase dashboard.

## Customize

- Shop name, Instagram, currency, yarn colours: `src/lib/shop.ts`
- Colours, fonts, shadows: the variables at the top of `src/styles/base.css`
- Illustrations: `src/art/`
- Demo-mode sample products, orders and wishes: `src/lib/seed.ts`
  (the real products are added from the admin space)
