# Earthy Lifeboat

Clickable prototype for Earthy Lifeboat LTD: an auction marketplace for ten major Nigerian crops, plus raw minerals and rough gemstones.
Sellers list a lot, buyers bid, the highest bid wins, and the company keeps a commission.

**This is a prototype.** Lots, sellers, bidders and prices are made up. There are no accounts and no real payments. Progress is saved only in your own browser.

## Open it

Open `index.html` in a browser. Nothing to install.

## Walk through one full sale

1. Log in as a buyer (register, or use the sample buyer), open any lot, enter a bid and confirm it. A sample bidder will outbid you after about 12 seconds; bid again.
2. Choose "close this auction now", then choose delivery and pay in **My bids**.
3. Switch to **Admin** (top strip), open **Sales** and pass the inspection.
4. Switch to **Buyer** and confirm delivery.
5. Switch to **Admin** and pay the seller. The commission is added to the total.

To see the seller side, use **Sell a lot**: tick products or add your own, then approve it in **Admin**, under **Lots**.

## Register and log in

Buyers and sellers register and log in separately (`#login`). Admin logs in at `#admin-login`; the first person to open it in a browser creates that browser's admin login. No password is stored in this repo.

**This is a model of the screens, not real security.** Accounts live only in the visitor's browser. Before launch, move them to a server: `auth.js` marks what to replace.

## Admin console

Open **Admin** in the top strip, or go to `#admin`. It saves only in the browser it is used in, and needs a server and a database before launch.

## Files

| File | What it holds |
|---|---|
| `index.html` | Header, footer and page frame |
| `styles.css` | Colours, type and layout (colours are at the top) |
| `data.js` | Sample lots, commodity list and required papers |
| `catalogue.js` | Every product a seller can pick, by category, with local names, units and export limits |
| `auth.js` | Register, log in and account pages |
| `admin.js` | The admin console: lots, bids, sales, payments, delivery, accounts, products, messages, settings and activity |
| `app.js` | Screens and auction rules |
| `backdrop.js` | The moving green, black, red, yellow and white background |
| `img/` | Product photos from Wikimedia Commons, cropped. The site shows the small WebP copies in `img/sm`, `img/md` and `img/lg`; the JPGs are the originals |
| `fonts/` | Familjen Grotesk and Anybody, SIL Open Font License |
| `wrangler.jsonc`, `.assetsignore` | Settings for publishing on Cloudflare |

## After changing a file

Raise the number in `?v=10` in `index.html` so returning visitors get the new version straight away.

## Publishing

Pushing to `main` updates both GitHub Pages and Cloudflare (Workers & Pages, project `earthy-lifeboat`) within a minute or two.
If the Cloudflare account subdomain changes, publish again so the site is attached to the new address.

## Photo licences

Photographers and licences are listed on the Photo credits page and in `CREDITS` in `data.js`. Keep that page: the licences require it.
The map outline is from Natural Earth (public domain).

## Placeholders to decide

Contact details, delivery rates (`SHIP` in `app.js`), and the policy text, which needs a lawyer's review.
Commission (3%), bid deposit (5%), payment deadline (48 hours), and the escrow or payment partner.
