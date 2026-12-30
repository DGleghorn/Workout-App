# The Dad App · v2.2.0

Faith. Family. Fitness. Becoming Better.

[Open the app](https://dgleghorn.github.io/Workout-App/)

## Daily use

- **Today**: choose cardio, strength, both, or recovery; track a daily routine, top priorities, and a small role-specific action. Reading, morning reflection and completed workout/recovery feed the daily checklist.
- **Faith**: the exact day of the user's BibleProject / YouVersion plan opens on the publisher's official page. Confirm devotional/video and scripture after reading; optionally enter chapter references, save study notes, or copy the study prompt into ChatGPT. This is an independent tracker, not a YouVersion account integration. It does not copy the complete plan or automatically generate chapter commentary.
- **Fitness**: the original eight-week plan, all four workout modes, adaptive daily warmups, sets, Peloton minutes/distance/RPE/resistance/cadence, dated training cycles, archived history and progress charts. A fresh cycle is created once the active cycle ends. Alignment with existing records creates a separate cycle instead of moving or overwriting history.
- **Tasks**: add/edit/delete and filter by open, today, overdue, done or all.
- **Growth**: autosaved date-specific journal fields, morning/evening mood, gratitude, role guidance and weekly mood review.

## Data and migration

The local IndexedDB database uses a serialized read/write transaction for each mutation. The previous localStorage keys (`leanstrong.v1`, `dadapp.v2`) are read once for migration and **not overwritten or deleted**. Known legacy dates are treated as the prior program calendar; sessions with no reliable date stay in a labeled archive. If old records cannot be validated, the app enters recovery mode rather than silently discarding data. Close older app windows before migration.

Export a unified JSON backup regularly from **Settings**. Full restore and legacy Dad App import require confirmation and keep the previous state as a recovery snapshot; legacy fitness import creates a separate archive and merges weigh-ins, keeping existing date conflicts. Raw recovery exports include the original and current legacy storage, migrated database state and last recovery snapshot. Backups are readable private JSON, not encrypted. GitHub Pages serves the app only; personal entries stay in this browser's storage. Pages under the same origin may access that storage. There is no cross-device cloud sync. Browser eviction or cleared website data can still remove local records; persistent-storage requests are not guaranteed.

## Tests

```sh
node --test tests/model.test.cjs tests/sw.test.cjs
# Browser tests (requires Playwright and Chromium/WebKit binaries):
npm install --no-save --no-package-lock playwright@1.62.1
npx playwright install chromium webkit
python3 -m http.server 8765 --bind 127.0.0.1
# In another terminal:
node tests/browser.cjs
```

Model coverage: 224 workout configurations, historic migration, calendar rollover and DST, validation/injection rejection, exercise completion and skips, reading completion, autosave model, backup recovery and offline fallback. Browser suite covers the actual IndexedDB migration/concurrent tabs, logging, input and persistence, valid and rejected restores, narrow mobile layouts, and offline navigation (Chromium). WebKit emulation is not a physical iPhone test.

The service worker is versioned; for an app update, close and reopen the home-screen app instead of clearing website data.
