# Safarnama

One app for all of Hrishikesh's travel atlases. A safarnama is a travelogue.

Live: https://pyhrishi.github.io/safarnama/

## Where it stands

All five apps are in, and every shared tool in the plan is built. Phase 0 (the iPhone test) passed, and Phase 1 (five tabs), Phase 2 (save once), Phase 3 (Edge as Adventures) and the first shared tools (Ask, Passport, Offline, packing, Surprise me and the daily photo) went live on 25 December 2026, with one home city, your own photos and one list of places the same day.

| Tab | What it is |
| --- | --- |
| Today | Six ideas for the weekend, one photo each, then a sunrise or something for the light that is left, an adventure to try, your next trip, what is in season on your list, and short seasons open now |
| Explore | One box that finds a name or answers a question, places by mood, by state and around the world, and the way into the full atlases |
| Near me | A map you can thumb through, from where you are or from home. [Radius](https://github.com/pyhrishi/radius) is one tap away for a live scan |
| Outdoors | Adventures: 375 of them in 15 kinds and five levels, with the planner, goals, field mode, map, skills, comfort zone and coach. Mountains: treks at their best this month, hikes a drive away, the highest peaks and every trek. [Summits](https://github.com/pyhrishi/summit-atlas) is one tap away for 3D and GPS |
| Mine | Want to go, Been and Trips from every atlas together, with the adventure logbook and yearly book |

Every place opens on one page inside Safarnama, whichever atlas it comes from. The full atlases ([The Great Atlas](https://github.com/pyhrishi/great-atlas), [India Travel Atlas](https://github.com/pyhrishi/india-travel-atlas), Summits and Radius) slide in and fill the screen, in their dark colours.

### The look

The photo is the page. A place's picture runs into the ground below it, and the ground takes its colour from the picture. Eczar for names, Hanken Grotesk for reading, marigold only for what is saved. Dark throughout, because the clock at the top of an iPhone Home Screen app is always white and two of the atlases are always dark.

### Moving around

There are no bars to go back with. One rule holds everywhere: slide right to go back, slide left to go on to the next thing.

| Where | Slide right (back) | Slide left (next) |
| --- | --- | --- |
| The five tabs | The tab before | The tab after |
| A place or adventure | The page before | The next place in the list you opened it from |
| A full atlas or adventure tool | One step back inside it, then out of it | The next one in the list |

- From either edge it always works. From the middle of a page it works too, unless the finger is on something that scrolls sideways or on the map.
- An atlas fills the whole phone. Its own menu, like Safarnama's tab bar, slides away while you read down and comes back on the way up. This is done from outside (`rooms.js`): the atlases' own code is not changed.
- The thin handle on the left edge of an atlas is a back button for anyone who would rather tap, and for a mouse or a screen reader.
- A tapped photo grows into its page and shrinks back into its place. Hold any place for quick actions. Pull a panel down to close it.
- Within an hour of being closed by the phone, the Home Screen app opens where it was left.

### Save once

A place saved in one atlas is saved in every atlas that lists it: same name (old and new city names count as one), within 10 km (15 km for treks), and only one such entry, or a pair you have joined yourself. Dates, stars and notes travel with it.

- Safarnama writes to the account in the exact form each atlas already syncs, as another device would. It never writes under an atlas that is on screen.
- A change waits in a queue on the phone until there is a signal and a sign-in.
- Different notes, dates or stars are never overwritten. Blanks are filled.
- A mark is taken away elsewhere only when it was seen being taken away here, one tap at a time. A list that shrinks through sync, a restore or a sign-out changes nothing elsewhere.
- Places already saved in one atlas and missing in another are listed on Mine and copied only when asked, with an undo.
- A copy of every atlas's saves is kept on the phone before the first change, and daily after that.

### Adventures

Everything the Edge app did, in this app's look. An adventure opens on a page like any place's; the planner, field mode, logbook and the other tools slide in as pages. They are one page (`adventures/`) kept ready in the background, which also works out what suits you, how much fear to expect and how ready you are.

- What you save, log and plan is kept on the phone and in the account at `users/<you>/apps/safarnama/adv`, one record a thing, with a time on every field. Two phones used apart are joined field by field, so neither one's changes are lost. Photos are shrunk and kept in `advpics`.
- Adventures are things to do, not places, so they are never joined to a place by name. A place's page lists the adventures within 14 km.
- The coach, the Monday note and story drafts are written by Claude on your own API key (Settings). The key stays on the phone and is never synced or backed up.
- The original Edge on claude.ai is unchanged. Its list, guides and photo choices were copied from it on 25 December 2026.

### One of each tool

- **Ask** (`ask.js`) is on every tab. It reads a question with rules, not a server: kind of place, where, how far, which way, when, how long, how hard, who with, and whose list. It answers from the atlases on the phone, so it works with no signal and sends nothing. It can also put a trip together, day by day, and save it. It says when it had to let go of part of a question, and which words it did not use. With a Claude key, the same question can go to Claude, which may only name places the finder returned.
- **Passport** (`passport.js`) counts every visit once across the atlases: India and world maps, a stamp for each state and country, badges, directions not yet tried, and a page and a picture for each year. The atlases' own passports are untouched and linked from it.
- **Offline** (`keep.js`) shows what each app takes and keeps the photos and facts of your list and trips. The worker (`sw.js`) serves them when there is no signal.
- **What to pack** and the permits for every stop are on each trip. Ticks sync with the adventures (`pack/`).
- **Surprise me** and **Where is this?**, one photo a day, are on Today.

- **One home city** (`share.js`): set it on Today or in Settings and it goes to India, The Great Atlas and Radius in their own form; change it inside India or The Great Atlas and it comes back. The Great Atlas knows 24 cities, so it gets the closest. Radius keeps to the live position if that is how it is used. Summits measures from Bengaluru in its own code, so it is left alone, and the adventures' costs and travel days are also worked out from Bengaluru.
- **Your photos** (`album.js`) gathers the photos given to any atlas or adventure, by visit. It only reads them. Photos added here go to `advpics` with a record at `pics/<id>`; the day and spot in the picture choose the place, and nothing is filed until you have seen where.
- **One list of places** (`pairs.js`): finds places listed twice under different names, by name and distance, and asks. The answers are one record, `same/all`, and can each be taken back. A pair you join counts as one place for saves, dates, photos, search, Near me and the state pages, which now also hold what only The Great Atlas or Summits has. Nothing in any atlas changes.
- **Checked places** (`checked.json`): the 40 best-known India places that had no matching article, looked up by hand on 25 December 2026, with a source and a photo credit for each. 38 now appear in suggestions. The Naida Caves (reported closed for repairs) and the high lake treks of Kashmir (reported closed to trekkers) are held back with a note; look again before the 2027 season.

Canopy stays a separate app and is not coming in.

## Rules

- **The original apps stay as they are.** Nothing in this repo changes them. Two fixes were made in their own repos, each agreed first: the gap at the foot of the iPhone screen, and Radius clearing the other atlases' offline copies.
- Rooms open the live atlases, so an improvement to an atlas shows up here by itself.
- No personal data in this repo: it is public.

## Files

- `index.html`, `app.css`: the page and the look
- `atlas.js`: reads places, photos, facts and saves from the atlases, and works out the picks
- `share.js`: save once, the queue, the account and the backups
- `ui.js`: photos, the colour a photo lends the page, cards, and pages that slide over one another
- `home.js`: the five tabs
- `place.js`: the page for a place, trips and settings
- `adventures.js`: the adventure library, what you keep, its sync, and the coach's line to Claude
- `quest.js`: the page for an adventure
- `ask.js`, `passport.js`, `keep.js`, `album.js`, `pairs.js`, `checked.json`: the shared tools above
- `adventures/`: the adventure tools (`room.js`, `edge.css`, `room.css`) and their data (`list.json`, `guides.json`)
- `rooms.js`: opens the full atlases, keeps two of them ready, knows what one step back is in each, sends links between them to the right one
- `glide.js`: the finger: slides, holds, pulls, and the bars that step aside
- `vendor/`: Firebase (the version the atlases use) and Leaflet for the map
- `check.html`, `check.js`, `tests.js`: the phone test
- `sw.js`: the offline copy of these files. Change `V` in it whenever a file changes

There is no build step. Serve the folder that holds this repo and the four atlases side by side to try it on a computer.
