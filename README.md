# Safarnama

One app for all of Hrishikesh's travel atlases. A safarnama is a travelogue.

Live: https://pyhrishi.github.io/safarnama/

## Where it stands

Phase 2, save once. Phase 0 (the iPhone test) passed and Phase 1 (five tabs) went live on 25 December 2026.

| Tab | What it is |
| --- | --- |
| Today | A weekend trip, something for the light that is left or the next sunrise, and one thing of your own: a trip that is close, a saved place in season, or the next long weekend |
| Explore | One search over every atlas, and the way into World ([The Great Atlas](https://github.com/pyhrishi/great-atlas)), India ([India Travel Atlas](https://github.com/pyhrishi/india-travel-atlas)) and Canopy, which still opens on its own |
| Near me | [Radius](https://github.com/pyhrishi/radius) |
| Outdoors | [Summits](https://github.com/pyhrishi/summit-atlas) |
| Mine | Want to go, Been and Trips from all four atlases in one list, with a backup |

### Save once

A place saved in one atlas is saved in every atlas that lists it: same name (old and new city names count as one), within 10 km (15 km for treks), and only one such entry. Dates, stars and notes travel with it.

- Safarnama writes to the account in the exact form each atlas already syncs, as another device would. It never writes under an atlas that is on screen.
- A change waits in a queue on the phone until there is a signal and a sign-in.
- Different notes, dates or stars are never overwritten. Blanks are filled.
- A mark is taken away elsewhere only when it was seen being taken away here, one tap at a time. A list that shrinks through sync, a restore or a sign-out changes nothing elsewhere.
- Places already saved in one atlas and missing in another are listed on Mine and copied only when asked, with an undo.
- A copy of every atlas's saves is kept on the phone before the first change, and daily after that.

Next: Edge (Phase 3), then Canopy.

## Rules

- **The original apps stay as they are.** Nothing in this repo changes them, and no work here is committed to their repos.
- Rooms open the live atlases, so an improvement to an atlas shows up here by itself.
- No personal data in this repo: it is public.

## Files

- `index.html`, `app.css`: the tab bar and the look
- `atlas.js`: reads places from the atlases' published files and saves from each atlas's store on the device, and works out the picks
- `share.js`: save once, the queue, the account and the backups
- `views.js`: the Today, Explore and Mine pages
- `place.js`: a place or a trip, opened
- `vendor/`: the Firebase sign-in and database library, the same version the atlases use
- `shell.js`: the tabs; opens atlases as rooms, keeps two of them ready, sends links between atlases to the right room
- `check.html`, `check.js`, `tests.js`: the phone test
- `sw.js`: the offline copy of these files. Change `V` in it whenever a file changes

There is no build step. Serve the folder that holds this repo and the four atlases side by side to try it on a computer.
