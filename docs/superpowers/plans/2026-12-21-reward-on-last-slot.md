# Reward on the Last Slot Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** The last card slot is the reward: it unlocks at `slots - 1` stamps.

**Architecture:** One helper `stampsNeeded(shop) = shop.slots - 1` per package (backend, frontend); every comparison/count that used `slots` uses it. Grid still draws `slots` cells.

**Tech Stack:** NestJS + Mongoose (backend), Next.js (frontend). No test suite exists; verification = `tsc --noEmit` + lint in both packages + manual check.

**Spec:** `docs/superpowers/specs/2026-12-21-reward-on-last-slot-design.md`

## Global Constraints
- All shops, no toggle. Counts read `x / (slots - 1)`.
- Carry-over untouched.

## Review Focus
- Card already at `slots` stamps (full under the old rule): stays reward-ready, Give reward works.
- Undo of a reward restores `event.count` stamps → reward-ready again.
- Customer list 🎁 marker follows `rewardReady`, not its own comparison.

---

### Task 1: Backend threshold
**Files:** `backend/src/shops.ts` (add `export const stampsNeeded = (s: { slots: number }) => s.slots - 1`), `backend/src/owner.ts` (rewardReady, stamp `$lt`, reward_ready check, reward `$gte`), `backend/src/cards.ts:48`, `backend/src/wallet.ts:97-113`.
- [ ] Replace each `shop.slots` comparison/count with `stampsNeeded(shop)`.
- [ ] `npx tsc --noEmit -p backend && npm run lint -w backend` → no errors.

### Task 2: Frontend counts, grid, label
**Files:** `frontend/src/lib/ui.tsx` (export `stampsNeeded`; last cell always reward icon, fallback 🎁, filled when `stamps >= stampsNeeded`), count text in `app/card/[token]/page.tsx`, `app/owner/page.tsx`, `app/owner/customers/[id]/page.tsx`, `lib/i18n.tsx` (`slots` label de+en).
- [ ] Apply; `npx tsc --noEmit -p frontend && npm run lint -w frontend` → no errors.
- [ ] Manual: 10-slot shop, card at 8 → Add stamp → 9/9, last slot filled 🎁, Give reward shown → resets to 0/9.
