# Master cards (card templates) — design

Date: 2026-12-22
Status: draft, awaiting approval

## Intent

The current card looks plain. The admin wants a set of good-looking **master cards**, one per business category, to show to shops when signing them up. When adding a shop, the admin picks one master card, then adjusts it with the existing shop settings (colour, stamps, icons, logo…). The shop's card is then the design every one of its customers sees.

Style reference: favecard.co loyalty templates (wallet-pass look). We copy the layout and use the same free sources, not their files (their site is "all rights reserved").

## Card layout (customer card page)

1. **Top row:** logo + shop name on the left; `STAMPS 6/9` on the right.
2. **Strip:** all stamp slots on a photo or pattern strip; 3D emoji stamps; last slot is the reward (unchanged rule).
3. ~~Info row~~ skipped.
4. **QR code** at the bottom, as today. The rest of the card page (wallet button, links) stays below.

Mockup: https://claude.ai/artifact/7cqDWDcjWFyWo9jrthFwXQ

## Master cards (16)

Café, pizzeria, bakery, wine bar, flower shop, sushi, restaurant/steakhouse, cocktail bar (photo strips); barber, nail salon, juice bar, ice cream, yoga, bubble tea, desserts, pet groomer (CSS pattern strips).

A master card defines:
- **Look, kept by the template key:** strip (photo or pattern), card background/text colours, display font.
- **Starting values, copied into the shop's existing settings when picked:** brand colour, stamp icon, reward icon, stamp shape.

## Data

- Shop gains one field: `template` (string key, `''` = none). Validated against the list of keys.
- Everything else uses existing fields. Picking a master card only pre-fills the form; the admin can change any field before or after saving. Changing the master card later does not alter other shops.
- Shops with no template render a plain strip in their brand colour (no migration).

## Stamps: 3D icons

Every existing icon key (`coffee`, `pizza`, `barber`…) switches from an emoji character to a Microsoft Fluent 3D emoji PNG, stored in the repo (`backend/assets/stamps/<key>.png`, used by the strip renderer; the frontend gets them via the API or a copy in `public/`). Add the few keys the master cards need (`meat`, `lotus`, `bouquet`). Owner pages' stamp grid uses the same PNGs.

## Admin

- **`/admin/templates`:** gallery of all master cards with sample data. This is what the admin shows to shops.
- **Shop form:** a visual master-card picker at the top; picking one fills colour/icons/shape below.

## One stamp-strip image for web and Google Wallet

Goal (admin's words): the wallet pass must look like the web card so customers aren't confused.

- The backend draws the strip as a PNG: the template's photo or pattern, plus the stamp slots in the shop's shape, filled with the shop's stamp icon, empty slots faded, and the reward icon on the last slot. No text in the image (Google's rule).
- URL: `/api/shops/:id/strip/:stamps.png?v=<shop.updatedAt>`. It holds no customer data, so it's cacheable and the same for every card with that stamp count. `v` busts caches when the admin changes the design.
- The **web card shows this same image** as its strip, so web and wallet can't drift apart.
- **Google Wallet:** each card's loyalty object gets `heroImage` = that URL for its current stamp count. It is updated on every stamp (`syncCard` already patches the object). The class's `hexBackgroundColor` = the template's card colour.
- Limits Google sets: the pass layout order is fixed (logo + name, stamp count + QR, then the image), so the strip may sit below the QR on the pass. No custom fonts. Background colour is per class, which is fine: one class per shop already.
- Image size 1032×336 (3:1, same as the web strip).
- Rendering: `sharp` (new backend dependency) composites the strip, an SVG of slot shapes and the stamp PNGs. Patterns are SVG.
- The admin gallery uses the same renderer with template defaults: `/api/templates/:key/strip.png`.

## Assets and licences

- Strip photos: Unsplash (free commercial use, no credit needed), stored in `backend/assets/strips/` at 1032×336.
- Stamp icons: microsoft/fluentui-emoji (MIT), with its licence file next to them.
- Patterns: our own CSS.

## Approaches considered

1. **Template key + existing settings (chosen):** one new field; the template supplies the look and pre-fills existing fields that the admin can still change.
2. Copy every look value (colours, font, strip) into new shop fields: fully editable per shop, but ~6 new fields and a much bigger form. Not needed: the admin only asked to adjust the existing settings.
3. Uploaded background images per shop: most flexible, but each shop needs someone to design an image. Goes against "pick and go".

## Non-goals

- Shops choosing or editing their card themselves (admin does it).
- Uploading custom strip photos (add later if a shop asks).
- The info row (row 3).
- Apple Wallet.

## Left to the builder

Font loading (only the fonts in use), exact pattern CSS, picker component layout.
