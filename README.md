# Earthy Lifeboat

Clickable prototype for Earthy Lifeboat LTD: an auction marketplace for Nigerian seeds and grains, solid minerals and gemstones.
Sellers list a lot, buyers bid, the highest bid wins, and the company keeps a commission.

**This is a prototype.** Lots, sellers, bidders and prices are made up. There are no accounts and no real payments. Progress is saved only in your own browser.

## Open it

Open `index.html` in a browser. Nothing to install.

## Walk through one full sale

1. Open any lot, enter a bid and confirm it. A sample bidder will outbid you after about 12 seconds; bid again.
2. Choose "close this auction now", then pay for the lot in **My bids**.
3. Switch to **Our team** (top strip) and pass the inspection.
4. Switch to **Buyer** and confirm delivery.
5. Switch to **Our team** and pay the seller. The commission is added to the total.

To see the seller side, use **Sell a lot**, then approve it as **Our team**.

## Files

| File | What it holds |
|---|---|
| `index.html` | Header, footer and page frame |
| `styles.css` | Colours, type and layout (colours are at the top) |
| `data.js` | Sample lots, commodity list and required papers |
| `app.js` | Screens and auction rules |
| `grains.js` | Draws the trays of seeds, ore and stones |
| `fonts/` | Familjen Grotesk, SIL Open Font License |

## Placeholders to decide

Commission (3%), bid deposit (5%), payment deadline (48 hours), and the escrow or payment partner.
