# The Dad App · v2.1

Faith. Family. Fitness. Becoming Better.

[Open the app](https://dgleghorn.github.io/Workout-App/)

## What's new

- Choose cardio, strength, both, or recovery independently for each program week/day. Cardio is available on all seven days; optional light strength is available on weekends.
- Daily warm-ups adapt to the workout choice. Existing warm-up and exercise log IDs are preserved. Switching a workout type hides unselected activities but does not delete their records.
- **Today → Refresh timeline** adjusts your actual Bible plan day or aligns a selected training week to today's calendar. **Fitness → Training timeline** also supports previous/next week and a jump to today.
- Reading position changes do not mark skipped days complete. Changing the fitness calendar reference does not create a new training cycle or move/erase existing week/day logs.
- Existing local storage keys and backup formats are retained. Back up Fitness from Progress and private Dad App records from Today.

## Verification

Run the dependency-free Node regression test:

```sh
node tests/regression.cjs
```

It exercises the rendering logic for all 224 combinations of week, weekday and workout choice, plus calendar alignment and old storage records. It is not a device/browser integration test.
