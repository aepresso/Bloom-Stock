# Data Model: Sliding Screens and Lively Tabs

Part of the [plan](plan.md). Orders, inventory and receipts don't change.

## Motion setting

Worked out while the app runs, in `lib/motion-context.tsx`.

| Signal | Where it comes from | Saved? |
|---|---|---|
| Phone asks for less motion | The phone's setting, followed while the app is open | No |
| Older phone | Screen size and pixel ratio, against the list in [research](research.md#4-telling-an-older-phone) | No |
| Choppy | Three choppy slides in a row | Yes, on this device |

Motion is **reduced** if any signal is true, and **full** otherwise.

## Saved value

| Key | Value | If missing or damaged |
|---|---|---|
| `bloomstock:motion_choppy` | `true` | Treated as not choppy |

It goes in [storage.ts](../../lib/storage.ts), next to the theme choice. It is only written once, when
the third choppy slide in a row ends. The schema version stays at 1.

## Rules to test

- A screen matches the list in either orientation.
- 390 × 844, 375 × 667 and 428 × 926 are not treated as older.
- A slide with steady 33 ms frames is not choppy.
- A slide with three frames over 50 ms is choppy. With two, it isn't.
- A smooth slide sets the count of choppy slides back to zero.
- With reduced motion there are no slides, so nothing is timed.
- Any one signal is enough to reduce motion.
- A second open within 400 ms is ignored. A later one isn't.
