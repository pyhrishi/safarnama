# Who might attack this, and what they would want

Safarnama is a personal travel app with one main user, no payments and no server of its own. That keeps the list short. Reviewed on 25 December 2026. Next look: March 2027.

| Who | What they would want | How they might try | What stands in the way | What is still open |
| --- | --- | --- | --- | --- |
| Someone who finds the sign-in page | The list of places, dates and notes, which say when a home is empty | Guessing or reusing a leaked password | Firebase slows repeated tries; other devices can be signed out from Your account | A second step at sign-in needs a change in the Firebase console |
| Someone with the unlocked phone | Notes, photos, and the Claude key | Opening the app | Face or fingerprint check, guest view, the key is locked and shows only its last four letters | The check is a curtain, not encryption |
| Someone who gets into the account's database | Everything written there | A mistake in the database rules | Rules allow a person only their own records; Private notes locks words and photos before they leave the phone | Places, dates and stars stay readable, because four other apps share them |
| Someone who controls text the app shows (a wiki edit, a map name, a shared trip) | To run code on the page | Hiding code in a name or a description | One cleaner for all HTML, Trusted Types, a strict page policy, a shape check on every record, and tests with hostile text | None known |
| Someone who changes a borrowed file | To run code for every visitor | A poisoned copy of Firebase or Leaflet | Both live in `vendor/` with fingerprints checked on every change; nothing is loaded from elsewhere | The libraries' own bugs, looked at monthly |
| Another app on the same address (`pyhrishi.github.io`) | Saved records | It shares this browser's storage | All of them are by the same author, and only sign-in keys are shared | An address of its own would separate them |
| Someone who gets into the GitHub account | To publish a changed app | A stolen password or token | Two-step sign-in on GitHub, if it is on | Protecting `main` needs a setting on GitHub |

What this app does **not** try to stop: someone who has the phone, the password and time.
