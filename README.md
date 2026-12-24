# Safarnama

One app for all of Hrishikesh's travel atlases. A safarnama is a travelogue.

Live: https://pyhrishi.github.io/safarnama/

## Where it stands

Phase 1, one front door. Phase 0 (the iPhone test) passed on 25 December 2026.

| Tab | What it is |
| --- | --- |
| Today | A weekend trip, something for the light that is left or the next sunrise, and one thing of your own: a trip that is close, a saved place in season, or the next long weekend |
| Explore | One search over every atlas, and the way into World ([The Great Atlas](https://github.com/pyhrishi/great-atlas)), India ([India Travel Atlas](https://github.com/pyhrishi/india-travel-atlas)) and Canopy, which still opens on its own |
| Near me | [Radius](https://github.com/pyhrishi/radius) |
| Outdoors | [Summits](https://github.com/pyhrishi/summit-atlas) |
| Mine | Want to go, Been and Trips from all four atlases in one list. Read only for now |

Next: one travel record that Safarnama can write to as well as read (Phase 2), then Edge and Canopy.

## Rules

- **The original apps stay as they are.** Nothing in this repo changes them, and no work here is committed to their repos.
- Rooms open the live atlases, so an improvement to an atlas shows up here by itself.
- No personal data in this repo: it is public.

## Files

- `index.html`, `app.css`: the tab bar and the look
- `atlas.js`: reads places from the atlases' published files and saves from each atlas's store on the device, and works out the picks
- `views.js`: the Today, Explore and Mine pages
- `shell.js`: the tabs; opens atlases as rooms, keeps two of them ready, sends links between atlases to the right room
- `check.html`, `check.js`, `tests.js`: the phone test
- `sw.js`: the offline copy of these files. Change `V` in it whenever a file changes

There is no build step. Serve the folder that holds this repo and the four atlases side by side to try it on a computer.
