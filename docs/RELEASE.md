# Before each release

1. Raise the number in three places: `sw.js`, `guard.js` and `version.json`. Every new file goes into `FILES` in `sw.js`.
2. `npm run scan` and `npm test`. Stop on any new failure.
3. `npm run shots` and look at the pictures that changed.
4. By hand, five minutes on a phone:
   - VoiceOver on: open Today, take the pick, open the plan, go back.
   - Text at its largest: Today, a place, a trip.
   - A keyboard, on a computer: Tab through Mine, open a place, Escape.
   - Aeroplane mode: open the app, a saved place, a trip.
5. Publish, tag it (`git tag v31 && git push --tags`), and open the live app once.

**If it goes wrong:** `npm run back` brings back the version before it, under a new number, and calls the bad one back from phones that kept it.

**Every three months** (March, June, September, December): run everything again, read `THREATS.md` and `ACCESSIBILITY.md` through, look at Firebase and Leaflet for known problems, and look again at places held back as closed (`checked.json`) and at every fact older than 100 days (`vetted.json`).
