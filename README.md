# Safarnama

One app for all of Hrishikesh's travel atlases. A safarnama is a travelogue.

Live: https://pyhrishi.github.io/safarnama/

## Where it stands

Phase 0, the phone test. Four atlases open as rooms inside one app, and a page of ten checks shows what works on an iPhone.

| Room | Opens |
| --- | --- |
| World | [The Great Atlas](https://github.com/pyhrishi/great-atlas) |
| India | [India Travel Atlas](https://github.com/pyhrishi/india-travel-atlas) |
| Near me | [Radius](https://github.com/pyhrishi/radius) |
| Peaks | [Summits](https://github.com/pyhrishi/summit-atlas) |

Edge (Adventures) and Canopy (Bengaluru) come in later phases.

## Rules

- **The original apps stay as they are.** Nothing in this repo changes them, and no work here is committed to their repos.
- Rooms open the live atlases, so an improvement to an atlas shows up here by itself.
- No personal data in this repo: it is public.

## Files

- `index.html`, `app.css`: the home page and the look
- `shell.js`: opens rooms, keeps two of them ready, sends links between atlases to the right room
- `check.html`, `check.js`, `tests.js`: the phone test
- `sw.js`: the offline copy of these files. Change `V` in it whenever a file changes

There is no build step. Serve the folder that holds this repo and the four atlases side by side to try it on a computer.
