# Reward on the last slot

## Why
Shops run "buy 9, the 10th is free": the last slot of the card is the reward, not a stamp.
When a customer has every slot but the last stamped, their next visit is free and the
owner resets the card by giving the reward.

## Decided
- Applies to every shop (no admin toggle).
- Reward unlocks at `stamps >= slots - 1`; Add stamp is blocked from then on, Give reward allowed.
- Counts show stamps to earn: `x / (slots - 1)` on card page, owner dashboard, customer list,
  customer page, Google Wallet pass.
- Last slot always shows the reward icon (🎁 if none picked); outline until unlocked, then filled.
- Admin label: "Number of slots (last one is the reward)".
- Existing cards with `slots - 1` stamps become reward-ready at once; full cards stay ready.

## Approaches
- **Chosen:** one helper `stampsNeeded(shop) = slots - 1`, used everywhere the code compared to `slots`.
- Rejected: redefine `slots` in saved data as "stamps needed" and render one extra slot. Silently
  changes every existing shop and the 4–18 range.

## Non-goals
- Paper-card carry-over unchanged (cap stays `slots - 1`, so carrying over that many unlocks the reward).
