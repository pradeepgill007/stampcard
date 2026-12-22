# Master Cards Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 16 master card designs; the admin picks one per shop and adjusts it with the existing settings; web card and Google Wallet pass show the same server-drawn stamp strip.

**Architecture:** Backend owns templates (`templates.ts`) and draws the 1032×336 strip PNG with `sharp` (`strip.ts`). The shop stores one new field, `template`. `publicShop` returns the resolved look (colours, font key) and a strip version. The frontend renders header + `<img>` strip + QR; the wallet uses the same image URL as `heroImage`.

**Tech Stack:** NestJS 12 + Mongoose (ESM, relative imports end in `.js`), `sharp` (new), Next.js 16 (read `node_modules/next/dist/docs/` before using `next/font`), Tailwind 4.

**Spec:** `docs/superpowers/specs/2026-12-22-master-cards-design.md`. Visual reference: https://claude.ai/artifact/7cqDWDcjWFyWo9jrthFwXQ (its `project/Card.dc.html` holds the template colours used below).

## Global Constraints

- Strip image is 1032×336 PNG, **no text in it**.
- Strip URL: `/api/shops/:id/strip/:stamps.png?v=<shop.updatedAt ms>`. It holds no customer data.
- Template = look (strip photo/pattern, `body`/`ink`/`muted` colours, font key) + defaults copied into existing fields on pick (`color`, `stampIcon`, `rewardIcon`, `stampShape: 'circle'`). Defaults are pre-fill only; later template changes never touch saved shops.
- `template: ''` (all existing shops) = plain strip in `shop.color`, white body, dark ink, no special font. No migration.
- Last slot is the reward (`stampsNeeded = slots - 1`), unchanged.
- Assets live in `backend/assets/`: Unsplash photos (no credit needed) and Fluent emoji PNGs (MIT: ship `backend/assets/stamps/LICENSE` with Microsoft's MIT text).
- No test suite exists. The renderer gets one `node --test` file; the rest is `tsc` + lint + a manual check.

## Review Focus

- Card with stamps ≥ `stampsNeeded` (reward ready, or legacy over-full): strip shows every slot filled, reward slot filled. Test in Task 2.
- Shop with `stampIcon: ''`: filled slot is a solid `shop.color` shape, no broken image. Test in Task 2.
- 18 slots: every slot fits inside 336 px height. Test in Task 2.
- `:stamps` not a number, negative or huge → 400 for non-numeric, clamp otherwise; unknown icon key in DB → treated as `''`. Test in Task 2.
- Admin edits a shop's design → `v` changes → the web card shows the new strip at once. Manual check in Task 5.

---

### Task 1: Templates, assets, shop field

**Files:**
- Create: `backend/src/templates.ts`, `backend/assets/strips/*.jpg`, `backend/assets/stamps/*.png`, `backend/assets/stamps/LICENSE`
- Modify: `backend/src/models.ts` (ShopSchema), `backend/src/shops.ts` (ShopFields, `publicShop`), `backend/src/app.module.ts` (register controller)

**Interfaces:**
- Produces:
  - `export type Look = { body: string; ink: string; muted: string; font: string }` (font: one of `fraunces|playfair|oswald|pacifico|alfa|cormorant|baloo|fredoka|''`)
  - `export type Template = Look & { key: string; name: { de: string; en: string }; photo?: string; pattern?: (color: string) => string; defaults: { color: string; stampIcon: string; rewardIcon: string } }` (`photo`: file name in `assets/strips/`; `pattern`: returns a 1032×336 SVG string)
  - `export const TEMPLATES: Template[]`, `export const templateByKey(key: string): Template | undefined`
  - `export const lookOf(shop: { template?: string }): Look` (fallback `{ body: '#ffffff', ink: '#18181b', muted: '#52525b', font: '' }`)
  - `export const ICON_KEYS: Set<string>` (file names in `assets/stamps/` minus `.png`, read once at startup with `readdirSync(new URL('../assets/stamps', import.meta.url))`)
  - `GET /api/templates` → `{ key, name, ...Look, defaults }[]` (public, no auth)
  - `publicShop` adds `template: string`, `look: Look`, `stripVersion: number` (`updatedAt.getTime()`)

- [ ] **Step 1: Fetch assets.** Photos: `https://images.unsplash.com/photo-<id>?w=1032&h=336&fit=crop&crop=center&q=80&fm=jpg` saved as `assets/strips/<key>.jpg`. Ids: cafe `1495474472287-4d71bcdd2085`, pizza `1513104890138-7c749659a591`, bakery `1486427944299-d1955d23e34d`, wine `1641759756543-20168fcab299`, flowers `1490750967868-88aa4486c946`, sushi `1637074930269-089fde202b57`, steak `1690983321750-ad6f6d59a84b`, cocktail `1772311698901-fe3fa07141be`.
  Stamps: `https://cdn.jsdelivr.net/gh/microsoft/fluentui-emoji@main/assets/<Folder>/3D/<snake>_3d.png`. For folders marked `*`, use `<Folder>/Default/3D/<snake>_3d_default.png`. Resize to 160 px (`sips -Z 160`), save as `assets/stamps/<key>.png`:
  coffee=Hot beverage, tea=Teacup without handle, bubble-tea=Bubble tea, juice=Beverage box, beer=Beer mug, wine=Wine glass, cocktail=Tropical drink, croissant=Croissant, bread=Bread, cupcake=Cupcake, cake=Shortcake, donut=Doughnut, cookie=Cookie, ice-cream=Soft ice cream, pizza=Pizza, burger=Hamburger, taco=Taco, sushi=Sushi, noodles=Steaming bowl, salad=Green salad, kebab=Stuffed flatbread, nails=Nail polish*, scissors=Scissors, lipstick=Lipstick, haircut=Person getting haircut*, massage=Person getting massage*, barber=Barber pole, bag=Shopping bags, shirt=T-shirt, shoe=Running shoe, flower=Cherry blossom, book=Books, gift=Wrapped gift, muscle=Flexed biceps*, yoga=Person in lotus position*, bike=Person biking*, run=Person running*, swim=Person swimming*, car=Automobile, wash=Soap, wrench=Wrench, paw=Paw prints, laundry=Necktie, star=Star, heart=Red heart, game=Video game, movie=Clapper board, music=Musical note, trophy=Trophy, party=Party popper, meat=Cut of meat, lotus=Lotus, bouquet=Bouquet.
  Check: `file backend/assets/stamps/*.png | grep -vc PNG` → `0`; 53 stamp files, 8 strip files.
- [ ] **Step 2: Write `templates.ts`** with the 16 templates (key: body / ink / muted / defaults.color / font / stampIcon; rewardIcon is always `gift`):
  cafe #fbf6f0/#3b2a20/#7a6152/#6f4a33/fraunces/coffee · pizza #fff8f0/#3a1512/#8a4a3f/#c0322a/alfa/pizza · bakery #fdf5e8/#5a381c/#86634a/#c4702b/pacifico/croissant · wine #2a1418/#f6e9e4/#cfaeb0/#8f2a3c/playfair/wine · flowers #fdf3f4/#4a2a39/#86606e/#c75b7a/cormorant/bouquet · sushi #16181d/#f2efe8/#a8a69f/#d9472b/playfair/sushi · steak #1d1915/#f3ece2/#b4a794/#b8873b/oswald/meat · cocktail #1a1530/#f1ecff/#b3a9d6/#d4a83a/playfair/cocktail · barber #f4f1ea/#1b2230/#5c6371/#1f4e8c/oswald/barber · nails #fff6f8/#4a2133/#8d5f72/#d6457a/cormorant/nails · juice #f4fbe9/#21402a/#557a5d/#ef7a2e/baloo/juice · icecream #fffaf3/#4a2f3b/#8a6b78/#f08aa8/fredoka/ice-cream · yoga #f6f4fb/#2f2a4a/#6d6890/#7c6bc4/fraunces/lotus · bubble #fbf7ef/#3b2b1f/#7d6a58/#3aa88f/fredoka/bubble-tea · dessert #fff7fb/#3d2340/#83607f/#8e4fb5/baloo/donut · pets #f3f8fb/#1f3443/#5b7384/#2f7fb5/fredoka/paw.
  The first 8 use `photo: '<key>.jpg'`. The last 8 use `pattern`, an SVG in the spirit of the mockup: barber-pole diagonal stripes; nails, dessert and pets polka dots; juice grid; icecream sprinkles; yoga soft circles; bubble pearls. Names: de/en category labels, e.g. `{ de: 'Café', en: 'Café' }`, `{ de: 'Friseur / Barber', en: 'Barber' }`.
- [ ] **Step 3:** ShopSchema `template: { type: String, default: '' }`. In ShopFields: `template: z.string().refine((k) => k === '' || !!templateByKey(k)).default('')`. `stampIcon`/`rewardIcon` keep their regex. Extend `publicShop` as in Interfaces. Add `TemplatesController` (`@Controller('templates')`, `GET /`) in `templates.ts` and register it in `app.module.ts`.
- [ ] **Step 4:** `npm i sharp -w backend` (needed by Task 2; installing now keeps the lockfile change in one commit). Then `cd backend && npx tsc --noEmit && npm run lint` → no errors. `curl localhost:3004/api/templates | jq length` → `16`.
- [ ] **Step 5: Commit** `feat: master card templates, assets and shop.template`

### Task 2: Strip renderer and image endpoints

**Files:**
- Create: `backend/src/strip.ts`, `backend/test/strip.test.mjs`
- Modify: `backend/src/shops.ts` (ShopsController), `backend/src/templates.ts` (sample strip route), `backend/src/main.ts` (static stamps), `backend/package.json` (`"test": "nest build && node --test test/"`)

**Interfaces:**
- Consumes: `templateByKey`, `ICON_KEYS` (Task 1)
- Produces:
  - `export function slotLayout(slots: number): { size: number; positions: { x: number; y: number }[] }` (top-left of each slot, px, in a 1032×336 canvas)
  - `export type StripInput = { template: string; color: string; slots: number; stamps: number; stampShape: 'circle' | 'rounded' | 'square'; stampIcon: string; rewardIcon: string }`
  - `export async function renderStrip(i: StripInput): Promise<Buffer>` (PNG)
  - `GET /api/shops/:id/strip/:file` (`:file` must match `/^(\d{1,3})\.png$/`, else 400; stamps clamped to `0..stampsNeeded`), headers `Content-Type: image/png`, `Cache-Control: public, max-age=86400`
  - `GET /api/templates/:key/strip.png`: sample with template defaults, `slots: 10`, `stamps: 6`, `circle`
  - Static `/api/stamps/<key>.png` (`app.useStaticAssets(fileURLToPath(new URL('../assets/stamps', import.meta.url)), { prefix: '/api/stamps' })`, `maxAge: '7d'`)

- [ ] **Step 1: Write the failing test** `backend/test/strip.test.mjs` (imports `../dist/strip.js` and `sharp`):
  - `slotLayout(10)`: 10 positions, 2 distinct y values (5 per row).
  - `slotLayout(18)`: 3 distinct y; `max(y) + size <= 336 - 16` and `min(y) >= 16`; `max(x) + size <= 1032 - 16`.
  - `renderStrip({template:'cafe',color:'#6f4a33',slots:10,stamps:3,stampShape:'circle',stampIcon:'coffee',rewardIcon:'gift'})` → `sharp(buf).metadata()` gives `width 1032, height 336, format 'png'`.
  - The pixel at the centre of slot 0 differs between `stamps: 0` and `stamps: 1` (`sharp(buf).extract({left,top,width:1,height:1}).raw().toBuffer()`).
  - `stampIcon: ''` with `stamps: 1` resolves without throwing; `stampIcon: 'nope'` likewise.
  - `stamps: 50` on `slots: 10` equals `stamps: 9` byte-for-byte.
- [ ] **Step 2:** `npm test -w backend` → FAIL (module `dist/strip.js` not found).
- [ ] **Step 3: Implement `slotLayout`.** Columns as the old web grid: `cols = ceil(slots / ceil(slots / 6))`, `rows = ceil(slots / cols)`. Padding 16 px, gap 0.25 × size, `size = min(fitByWidth, fitByHeight)`. Centre the block and each row, so a short last row is centred.
- [ ] **Step 4: Implement `renderStrip`.** Base: photo (`sharp(file).resize(1032,336,{fit:'cover'})`), else the pattern SVG, else a flat `color`. Overlay one SVG with every slot shape: filled `rgba(255,255,255,0.94)`; empty `rgba(255,255,255,0.55)`; reward slot dashed 4 px border in `color`; corner radius circle = size/2, rounded = size×0.25, square = 0; soft shadow via an SVG `feDropShadow`. Then composite the icon PNG (65 % of size, centred) on each filled slot and on the reward slot. Icon: `stampIcon`, else the slot is filled with `color` instead of white. Reward slot: `rewardIcon || 'gift'`. Clamp stamps to `0..slots-1`; the reward slot counts as filled at `stamps >= slots-1`. Unknown keys (not in `ICON_KEYS`) are treated as `''`.
- [ ] **Step 5:** `npm test -w backend` → all pass.
- [ ] **Step 6:** Add both routes and the static mount. `curl -o /tmp/s.png "localhost:3004/api/shops/<id>/strip/3.png"` then open it. Expect 3 filled slots plus the reward slot. `curl -i .../strip/abc.png` → 400.
- [ ] **Step 7:** `npx tsc --noEmit && npm run lint` in backend. **Commit** `feat: server-drawn stamp strip`

### Task 3: Google Wallet matches the web card

**Files:** Modify: `backend/src/wallet.ts` (`classResource`, `objectResource`)

**Interfaces:** Consumes `lookOf` (Task 1) and the strip URL format (Global Constraints).

- [ ] **Step 1:** `classResource`: `hexBackgroundColor: shop.template ? lookOf(shop).body : shop.color`.
- [ ] **Step 2:** `objectResource`: `heroImage: { sourceUri: { uri: appUrl(`/api/shops/${id}/strip/${stamps}.png?v=${shop.updatedAt.getTime()}`) } }`, where `stamps` is the same clamped value already used for `loyaltyPoints`. `syncCard` already patches the object on every stamp, so no other change is needed.
- [ ] **Step 3:** `npx tsc --noEmit && npm run lint`. With wallet env set: add a card to Wallet on Android and stamp it. The banner updates and the background is the template colour. Without wallet env: skip and note it in the PR. **Commit** `feat: wallet pass shows the stamp strip`

### Task 4: Customer card and owner views

**Files:**
- Create: `frontend/src/lib/fonts.ts`
- Modify: `frontend/src/lib/types.ts`, `frontend/src/lib/ui.tsx`, `frontend/src/app/card/[token]/page.tsx`, `frontend/src/app/owner/page.tsx`, `frontend/src/app/owner/customers/[id]/page.tsx`

**Interfaces:**
- Consumes: `publicShop` fields `template`, `look`, `stripVersion` (Task 1); the strip URL (Task 2)
- Produces:
  - `Shop` gains `template: string; look: Look; stripVersion: number`; `export type Look = { body: string; ink: string; muted: string; font: string }`; `export type Template = Look & { key: string; name: { de: string; en: string }; defaults: { color: string; stampIcon: string; rewardIcon: string } }`
  - `fontClass(key: string): string` in `fonts.ts` (next/font/google, `preload: false`, one per font key; `''` → `''`)
  - `stripUrl(shop: Shop, stamps: number): string` → `/api/shops/${id}/strip/${stamps}.png?v=${stripVersion}`
  - `StampCard({ name, logoSrc, look, stamps, needed, stripSrc, children }: { name: string; logoSrc?: string; look: Look; stamps: number; needed: number; stripSrc: string; children?: ReactNode })` in `ui.tsx`. Layout: header row (round logo, or an initial in `look.ink` on `look.muted`, then name in `fontClass(look.font)`, then on the right `STAMPS` + `min(stamps,needed)/needed`), full-width strip `<img>` (aspect 1032/336, `alt` = `${stamps}/${needed}`), then `children` (the QR). Background `look.body`, text `look.ink`, `rounded-2xl`, shadow.

- [ ] **Step 1:** Update types; add `fonts.ts` (read the next/font doc in `node_modules/next/dist/docs/` first).
- [ ] **Step 2:** Add `stripUrl` and `StampCard`. **Delete `StampGrid`, `SHAPE` and `ICONS`**; keep `ICON_GROUPS` (form labels) and `ShopHeader` (join page).
- [ ] **Step 3:** Card page: replace `<ShopHeader>` and the stamp section with `<StampCard … stripSrc={stripUrl(shop, card.stamps)}>` wrapping the existing reward-ready banner and `<QrCode>` + hint. The wallet button and links stay below, unchanged.
- [ ] **Step 4:** Owner pages: replace `<StampGrid>` with `<img src={stripUrl(shop, card.stamps)} className="w-full rounded-xl" alt="">`. Keep the count text.
- [ ] **Step 5:** `npx tsc --noEmit -p frontend && npm run lint -w frontend`. Manual: open a card link and stamp it from the owner page. Within 15 s the card shows the new strip, because the URL changes with the stamp count. **Commit** `feat: card page uses master-card layout`

### Task 5: Admin gallery and picker

**Files:**
- Create: `frontend/src/app/admin/templates/page.tsx`
- Modify: `frontend/src/app/admin/page.tsx` (link "Master cards"), `frontend/src/app/admin/shops/[id]/page.tsx`, `frontend/src/lib/i18n.tsx`

**Interfaces:** Consumes `GET /api/templates`, `GET /api/templates/:key/strip.png`, `StampCard`, `Template`.

- [ ] **Step 1:** i18n keys (de / en): `masterCards` "Masterkarten" / "Master cards", `masterCard` "Masterkarte" / "Master card", `noTemplate` "Keine (schlicht)" / "None (plain)", `masterCardHint` "Füllt Farbe und Symbole vor – danach frei änderbar." / "Fills in colour and icons. You can change them afterwards.".
- [ ] **Step 2:** `/admin/templates`: grid (1 column on phones, 2 on sm, 3 on lg) of `StampCard` with `name = t.name[lang]`, `stamps 6`, `needed 9`, `stripSrc = /api/templates/${key}/strip.png` and a sample QR (`<QrCode value="sample">`), each captioned with its name. Link it from the admin header next to "New shop".
- [ ] **Step 3:** Shop form: hidden input `template` plus a horizontal scroll row of radio-style buttons above Name. Each shows the template strip image and its name, with "None" first. Picking one sets the hidden input and writes `defaults.color`, `defaults.stampIcon`, `defaults.rewardIcon` and `'circle'` into the existing fields through `form.elements.namedItem(...)`. Send `template` in the request body.
- [ ] **Step 4:** `npx tsc --noEmit -p frontend && npm run lint -w frontend`. Manual, end to end:
  - New shop → pick Barber. The colour and icons fill in. Change the colour, save.
  - Open a customer card. It shows the barber stripes, your colour and the barber-pole stamps.
  - Edit the shop to stamp shape "square" and save. Reload the card: new strip at once (Review Focus: `v` changes).
  - An old shop with no template still renders: plain colour strip, white card.
- [ ] **Step 5: Commit** `feat: admin master card gallery and picker`
