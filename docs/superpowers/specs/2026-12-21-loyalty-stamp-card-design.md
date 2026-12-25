# Digital loyalty stamp card — design

Date: 2026-12-21
Status: approved 2026-12-21; built

## Intent

The owner runs this for 10 shops (their clients). Each shop today gives customers a paper card with 10–12 slots; the shop owner stamps a slot after each visit, and a full card earns a reward. We replace the paper card with a digital one.

Why, in the owner's words:

1. **Cards get lost.** The card should live on the customer's phone.
2. **Fake stamps.** Only the shop owner may add a stamp.
3. **Bring customers back.** Owners want to send offers and see who their customers are.

Success: all 10 shops stamp digitally instead of on paper, customers don't lose progress, and owners can reach their customers with offers.

## Goals

- Customer joins by scanning a shop QR code; gets a card as a **Google Wallet pass** (Android) or a **web card** (everyone, including iPhone).
- Owner stamps by **scanning the customer's card QR** with their phone; **backup: look the customer up by phone number or email** and stamp.
- Full card → owner gives the reward → card resets.
- Owner sees their customers and simple stats, and sends offers.
- The platform admin sets up shops by hand.

## Non-goals (for now)

- Apple Wallet. (Planned later; iPhone users use the web card meanwhile.)
- Shop self-signup, billing, subscriptions. Shops are billed outside the system.
- SMS or WhatsApp. No per-message costs.
- Native mobile app.
- Separate staff accounts per shop.
- Stamp expiry.
- Customer phone/email verification codes.

## Anti-goals

- A customer can stamp their own card, or reuse a photo/screenshot to get stamps without the owner. (Owner-initiated stamping is the whole fraud defence.)
- A shop can see another shop's customers.
- Customers must install an app.
- Sending marketing to people who didn't agree to it.

## Roles and flows

### Admin (the platform owner, one account)

Admin page to create and edit shops:

- name, logo, brand colour
- number of slots (10–12)
- reward text (e.g. "Free haircut")
- owner login (email + password)
- the shop's **join QR code**, printable, to put at the counter

### Customer

**Join (changed 2026-12-25):** the join QR opens a screen with two buttons. "Add to Google Wallet" ("Get my card" on iPhone or without Wallet) makes a card with no details and no marketing consent, so it gets no offers. "Create account" opens the form below, where the name is now optional. Every card has a 6-digit number, unique per shop, which the owner can search. A card without phone or email needs its QR scanned to give the reward.

**Create account:** web form: name, email or phone (**at least one required**; if both are empty the form marks email as required), a marketing opt-in checkbox (**required to join**, at the owner's request; note GDPR Art. 7(4) coupling ban makes such consent legally doubtful) → card created → page offers:

- "Add to Google Wallet" (shown on Android / where supported)
- the web card itself (a personal link; prompt to add it to the home screen / bookmark it; if email given, the link is emailed too)

**Web card page:** shop branding, stamps filled out of N (`■■■☐☐☐☐☐☐☐`), "reward ready" state, rewards earned so far, and the card's QR code.

**Google Wallet pass:** same info — shop branding, stamp progress, QR code. Updates automatically when stamped.

**One customer, several shops:** separate cards; each shop sees only its own.

**Lost web card link:**
- with email: enter email on the shop's join page → magic link emailed (free).
- phone only: at the counter, the owner looks them up by phone and shows a QR that re-opens their card on the customer's phone. (Admin's call, to avoid SMS cost.)

### Shop owner (one login per shop, shared with staff)

**Stamp (main):** open the owner web app on their phone → "Scan" → camera reads the customer's card QR (web card or wallet pass) → shows name and progress → "Add stamp".

**Stamp (backup):** search by phone or email → pick customer → "Add stamp".

**Rules:**
- A card QR only works for the shop that issued it.
- **Cooldown: one stamp per card per 30 seconds.** Blocks double scans. Fixed for all shops (`STAMP_GAP_MS` in `backend/src/owner.ts`; was 1 hour).
- When the last slot is stamped, the card shows "Reward ready". Next scan offers "Give reward" → reward recorded, card resets to 0, rewards-earned count +1.
- Every stamp and reward is recorded with time (for history and stats).

**Customers screen:**

```
Customers (142)                              [Send offer]
──────────────────────────────────────────────────────
Priya S.      ■■■■■■■☐☐☐  7/10   last visit 2 days ago
Rahul M.      ■■☐☐☐☐☐☐☐☐  2/10   last visit 41 days ago
Anita K.      Reward ready 🎁    last visit today
──────────────────────────────────────────────────────
This month: 38 stamps · 4 rewards given · 12 new customers
```

Plus a customer detail view with their visit history.

**Send offer:** owner writes a short message and picks the audience:
- all customers, or
- customers who haven't visited in 30+ days.

Delivery, only to customers who opted in:
- **Google Wallet** holders: a message on their pass with a notification.
- **Everyone with an email:** an email (with unsubscribe link).
- Phone-only customers without Google Wallet can't be reached (accepted; no SMS).

## Approaches considered (wallet part)

| | Approach | Trade-off |
|---|---|---|
| **A (picked)** | Build it ourselves: Google Wallet REST API from the NestJS backend | More up-front work; no per-pass fees; data stays in our DB. Apple later via signed passes + update web service. |
| B | Third-party pass platform API | Faster, but monthly fees growing with active passes, vendor limits on messages, data split across two systems. |
| C | Resell an existing loyalty SaaS | No build, but no own branding, pricing or data ownership. |

Picked A because with 10 shops volume is small, per-pass fees would outweigh the one-time work, and the repo already has the backend.

Within A, Apple Wallet is deferred and the web card covers iPhone and anyone without Google Wallet. A web-card-only first release was offered; the owner chose Google Wallet + web card together.

## Decided "how"

- Existing monorepo: **Next.js** frontend (customer join/card pages, owner app, admin page), **NestJS** API, **MongoDB** via Mongoose. Deploy targets as in the README (Vercel, Render, Atlas).
- Google Wallet via its REST API using a service account: one **loyalty class per shop**, one **loyalty object per customer card**; patch the object on every stamp/reward; offers via the object's messages with notification.
- **Hosting on free plans (owner's decision):** frontend on Vercel (`*.vercel.app`), API on Render free tier, DB on MongoDB Atlas free tier. No custom domain for now.
- Because web app and API are on different sites, the frontend proxies `/api/*` to the Render API via Next.js rewrites, so the browser only talks to one origin and owner login cookies work in iOS Safari. (Admin's call.)
- Render free sleeps when idle: the owner app pings the API as soon as it opens, so the API is waking while the customer gets their phone out. (Admin's call.)
- Email without a custom domain: send from a dedicated Gmail account over SMTP with an app password (about 500 emails/day). Offers to more recipients than the day's remaining quota are queued and sent over the next days. (Admin's call.)
- **Known cost of `*.vercel.app`:** join QR codes, wallet passes and card links all carry that address. Moving to a custom domain later means reprinting join QRs; keep a redirect from the old address when that happens.

## Germany and languages (owner's decision: shops are in Germany; English + German)

- **Languages:** customer pages, owner app, admin page, emails and wallet pass text in **German and English**. Default from the browser language, switchable by hand; a customer's choice is stored and used for their emails. (Admin's call.) Offers are sent exactly as the owner writes them; the owner can write both languages in one message if they want.
- **Time zone** Europe/Berlin for "this month" stats and the 30-day filter. Phone numbers stored in international format, `+49` assumed when no country code is typed.
- **Marketing consent (GDPR + German UWG):** offers need explicit opt-in (unticked checkbox). For email, use **double opt-in**: a confirmation email with a link; only confirmed addresses get offers. Store when and how consent was given. Every offer email has a one-click unsubscribe. Wallet pass messages count as marketing too, so they go only to customers who ticked the opt-in.
- **Customer rights:** the web card has "Delete my card", which deletes the customer's data for that shop and removes the wallet pass.
- **Legal pages:** Impressum and privacy policy pages, linked from every customer page and email. The owner supplies the text.
- **Hosting region:** Atlas and Render in Frankfurt (EU).
- Not code, but needed before launch: a data processing agreement (AVV) between the owner and each shop, since the owner stores the shops' customer data.

## Paper cards (owner's decision)

When a customer joins, the owner can enter the stamps from their paper card **once**. This is offered only on a card that has never been stamped, is limited to slots − 1, and is recorded as "paper card carried over" so it shows in history and isn't confused with real visits.

## Also decided

- **Undo:** an owner can undo a stamp or reward within 10 minutes (wrong customer, double tap). The undo is recorded and the wallet pass is updated again. (Admin's call.)

## Constraints

- **No paid services for now (owner's decision).** Everything must run on free tiers: Vercel Hobby, Render free, Atlas free (512 MB), Google Wallet API (free), Gmail SMTP. Vercel Hobby's terms are for non-commercial use; check this before charging shops, and move the frontend if needed.

- **Google Wallet issuer account** must be applied for and approved by Google before passes work for the public. Start early; test with demo-mode passes meanwhile.
- Google Wallet limits how often a pass can trigger notifications per day — the builder must check current limits and design offers to respect them.
- Card QR codes must not be guessable (unguessable random token, not a sequential ID) and are only accepted from the issuing shop's logged-in owner.
- Owner camera scanning must work in mobile Safari and Chrome (iOS Safari has no native barcode detector, so a JS QR library is needed).
- Marketing consent: offers go only to opted-in customers; every email has an unsubscribe link.
- Each shop's data isolated; every owner API call scoped to their shop.

## Left to the builder

- Data model details, API shape, auth mechanism (sessions/JWT), password hashing.
- QR library, UI styling (Tailwind is already set up).
- Exact Google Wallet object fields for showing stamp progress.
- How stats are computed (on the fly is fine at this size).
- Testing approach.
