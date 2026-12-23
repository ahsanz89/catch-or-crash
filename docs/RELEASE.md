# Release checklist

The Google requirements below were collected for this set of games on 22 December 2026. Check them again before submitting.

| Requirement | Status |
|---|---|
| Target Android 16 (API 36), required for new apps since 31 Aug 2026 ([source](https://support.google.com/googleplay/android-developer/answer/11926878)) | React Native 0.88 defaults to 36; confirm in the built bundle |
| Signed AAB | Production build, after the playtest |
| Icon 512×512, feature graphic 1024×500, screenshots ([source](https://support.google.com/googleplay/android-developer/answer/9866151)) | In `design/store`. Screenshots come from the real game code running in a browser, some with a prepared score or falling item; retake them on a phone |
| Families policy, because children are part of the audience ([source](https://support.google.com/googleplay/android-developer/answer/9893335)) | No ads, analytics or identifiers today. Any future ads must come from a Families self-certified SDK and must not be personalised |
| Privacy policy URL | https://ahsanz89.github.io/games-legal/blue-plate-drop.html (also linked in Settings) |
| Data safety | Draft below |
| Content rating, target age groups, ads declaration | Owner confirms in Play Console |
| Closed test: 12 testers for 14 days in a row, only for personal accounts created after 13 Nov 2023 ([source](https://support.google.com/googleplay/android-developer/answer/14151465)) | Depends on the account |
| Public release | Only with the owner's explicit approval |

**Data safety draft:** no data collected, no data shared. The game code makes no network requests. Progress is saved only in app storage (Android's own backup may copy it to the player's Google account).

**Name:** see `docs/RESEARCH.md`; do a full store and trademark search first. The application ID is still `com.catchorcrash.game` and can never change after the first upload, so decide on it before then.

## Store listing draft
- **Title:** Blue Plate Drop: Catch & Cook
- **Short description:** Catch falling food in recipe order. Or serve it with a rubber duck on top!
- **Full description:**
  Gus the walrus runs the only diner where lunch falls from the awning. Read the ticket, slide his plate, and catch everything in the right order: bun, burger, cheese, top bun. Order up!
  Not everything that falls is food. Tap to toss off a rubber duck, or leave it on and serve a Quacking cheeseburger. Silly plates make the diner giggle, and every one gets its own spot in your cookbook.
  Cook 12 dishes, from egg on toast to a deluxe burger. Collect 96 silly versions. Catch cherry showers and earn new plates for Gus.
  For everyone: a hands-on first order, and an Easy mode with no bell where you always finish. For quick hands: streaks, dead-centre catches, three-star plates and a 50-plate shift.
  No ads. No account. Plays offline.
- **Category:** Arcade

## Manual check on a phone
- [ ] The plate follows a thumb without lag, and reaches both edges easily
- [ ] A quick tap tosses; a slow or moving touch does not
- [ ] A child of about 5 can finish the first order and an Easy shift
- [ ] Play stays smooth for two minutes on a mid-range phone, late in a shift
- [ ] Catch notes climb the scale; sound, music and vibration switches each work
- [ ] Back button pauses, then leaves; switching apps pauses; Resume counts 3-2-1
- [ ] Best score, cookbook, cherries, plate and settings survive closing the app
- [ ] The music loop has no gap or click
- [ ] Airplane mode; large text; TalkBack on menus; "Fewer effects"
