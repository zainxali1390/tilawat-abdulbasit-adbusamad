# Account (sign in, saves on every device)

- Code: `js/account.js` (merge, syncing, screen). Server code: `js/vendor/account-server.js`, a bundle of Firebase Auth and Firestore Lite 13.5.1.
- Hidden until `ACCT_CONFIG` in `js/account.js` is filled in with the Firebase web app's values (they are public by design; the rules protect the data).
- One document per person: `saves/{uid}` = `{json, at}`. Rules: `docs/firestore.rules`; each person reads and writes only their own.
- First sign-in on a device: everything on both sides is kept, duplicates once, playlists with the same name joined. After that: three-way merge against what the device last synced, so removals travel too.
- Firebase setup: Google sign-in on; authorised domain `zainxali1390.github.io`; Firestore database in production mode with the rules above.
- Before release: update `privacy.html` (it says there are no accounts).
