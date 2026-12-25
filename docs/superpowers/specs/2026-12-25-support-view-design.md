# Support view for the admin: design

Date: 2026-12-25

The admin picks a shop, then finds a customer by card number, phone or email.

- **Corrections:** stamp count, resend the card link (email, or copy it), merge a duplicate card, delete a customer's data. Each asks "are you sure?" first.
- **Events:** a correction changes the count and creates no event. After a merge the history of both cards is on the kept one.
- **Merge:** stamps add up but stop at a full card. Consent to offers on either card counts; so does having stopped them on either.
- **Owner's view:** a cookie next to the admin's login, valid for an hour. `SessionGuard` refuses everything but GET, so it is view-only in the API as well.
- **Password reset:** a temporary password, shown once, passed on by the admin and never emailed. It ends every login of the shop. Until the owner has chosen their own, the API refuses everything else. A password typed into the shop's edit form works the same way.
- **Owner changes their password:** under Settings, the gear in the header; needs the current one and logs out the shop's other devices.
- **Unusual activity:** 4 or more stamps on one card within 10 minutes, in the last 30 days (`backend/src/bursts.ts`). It is only shown to the admin; nothing is blocked.
