# Lumexa — E-Commerce Store (Sales Edition)

A premium brand store built entirely with **HTML, CSS and JavaScript**.
This version rebuilds the homepage into a sales-focused storefront —
hero with a trust rating, a trust bar, auto-built collection cards,
a Best Sellers rail, review counts on products, and a newsletter
signup — on top of the same product-upload / order / admin-portal
logic as before.

---

## Files

```
Lumexa/
├── index.html         # Storefront — hero, trust bar, collections, best sellers, catalog, newsletter
├── checkout.html       # Checkout — delivery + payment (Card / COD) + trust reassurance
├── admin.html          # Admin / Owner portal
├── css/
│   ├── style.css       # Main design system (warm charcoal + champagne gold) + new sales sections
│   └── admin.css        # Admin portal styles
├── js/
│   ├── store.js         # Data layer (localStorage "database") — shared, now with homepage content + subscribers
│   ├── storefront.js    # Homepage sections + cart logic
│   ├── checkout.js       # Checkout + order placement + trust strip
│   └── admin.js          # Admin portal logic, incl. Homepage editor + Newsletter view
└── README.md
```

---

## Running the site

Simplest: just double-click `index.html` to open it in your browser.

> **Recommended:** run a small local server so everything works smoothly.
> From inside the folder, in a terminal:
>
> ```bash
> python -m http.server 8000
> ```
>
> Then open `http://localhost:8000` in your browser.

The store seeds itself with 7 demo products (watches, jewelry) the very
first time it's opened, so the homepage never looks empty. Delete them
any time from **Manage Products**, or use **Reset All Data** in Settings.

---

## What's new in this build

| Section | What it does |
|---|---|
| **Hero** | Editable headline/subheadline, star rating badge, optional background image |
| **Trust Bar** | 4 editable reassurance badges (shipping, quality, returns, gifting) |
| **Shop by Collection** | Auto-generated from your product categories — no manual setup |
| **Best Sellers** | A horizontal rail of products marked "Featured" in the admin |
| **Product cards** | Optional badge (Bestseller / New / Limited) + a review-count line for social proof |
| **Newsletter** | Homepage signup form, stored and viewable in a new **Newsletter** admin tab |
| **Homepage editor** | New admin tab to edit all of the above without touching code |

---

## Customer flow

1. Browse the homepage — collections, best sellers, or the full catalog.
2. Add to cart, open the drawer, and **Proceed to Checkout**.
3. Fill in delivery details and choose a payment method:
   - **Cash on Delivery** — fully working.
   - **Card** — demo only (see note below).
4. **Place Order** → confirmed instantly and appears in the admin dashboard.
5. Optionally subscribe to the newsletter for 10% off — emails land in the admin's **Newsletter** tab.

---

## Admin / Owner portal

- Open **admin.html** (or "Owner Login" in the storefront footer).
- **Default password: `admin123`** → change it from **Settings** after logging in.

| Section | Purpose |
|---|---|
| **Dashboard** | Revenue, orders, live products, newsletter subscribers — at a glance |
| **Orders** | View each order and change its status |
| **Add Product** | Name, price, category, image, badge, review count, "Best Sellers" toggle |
| **Manage Products** | Hide/show, feature/unfeature, or delete products |
| **Homepage** | Edit the hero, trust badges, rating, and newsletter copy |
| **Newsletter** | See and remove homepage newsletter signups |
| **Settings** | Currency symbol, admin password, or reset all data |

---

## Important note

Because the site is pure HTML/CSS/JS (no backend server):

- **Data is stored in the browser's `localStorage`.** Products, orders and
  subscribers live only in that browser on that computer — they won't
  appear on another device.
- **Card payment is not real** — it only records the order for demo purposes.
  Real card charging requires a backend and a payment gateway (e.g.
  **Stripe**, or **PayFast / Easypaisa / JazzCash** for Pakistan).

### To turn this into a fully live website you'd add:
1. A backend (Node.js/Express, PHP, or Firebase) to store data in an online database.
2. A payment gateway integration (PayFast, Stripe, JazzCash/Easypaisa).
3. Real email delivery for newsletter signups (e.g. Mailchimp, Klaviyo).
4. Hosting (Netlify/Vercel for the front-end + a backend server) and a domain.

I can build these next steps too — just let me know.
