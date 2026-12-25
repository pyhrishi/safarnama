# Security

Safarnama is a static page. It has no server of its own. Saves live on the phone and, after signing in, in a Firebase account.

## Reporting a problem

Open a private report: on this repo's page, choose Security, then "Report a vulnerability". Please do not open a public issue for something that could expose anyone's data.

## What is in place

- `index.html`, `check.html` and `adventures/index.html` carry a Content Security Policy: scripts only from this address, and data only to the services listed in it. No referrer is sent.
- Every piece of HTML goes through one check in `guard.js`, enforced by Trusted Types where the browser has them.
- Signing out can clear the phone. A phone holds one person's saves: a second account is kept out until it is cleared.
- Backups can be locked with a passphrase (AES-GCM, PBKDF2 with 600,000 rounds). A restore shows what it would change first, and reads only known records.
- The optional Claude key is locked with a browser key that cannot be exported, checked once, limited to 80 calls a day and forgotten after 30 days without use.

## Known limits

- All projects on `pyhrishi.github.io` share one address, so they share storage. A hole in any of them could reach these saves, and could ask the browser to unlock the Claude key. An address of its own is the fix.
- GitHub Pages cannot send security headers, so other sites can show this page in a frame.
- The database rules in use are kept in the Firebase console. A proposed set, not live, is in `docs/firestore.rules`.

## If something goes wrong

- **Lost phone:** on another device, open Settings, Your account, and sign the lost one out. Then change the password.
- **Leaked Claude key:** delete it on Anthropic's console, make a new one, and paste it in Settings.
- **Stolen account:** reset the password from the sign-in page, then sign out every device you do not know.
- **Bad version live:** `git revert` the last commit and push. Phones pick it up the next time they open the app.

## Changes

- 25 December 2026: places of your own are rounded to about a kilometre before a search leaves the phone, as your position already was; own copies of the most-seen photos; a page to clear what other apps left on the phone.
- 25 December 2026: policy, single HTML check, sign-out and clearing, locked backups, locked and limited Claude key, https-only links, length limits.
