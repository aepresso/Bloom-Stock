# Implementation Plan: Sliding Screens and Lively Tabs

**Branch**: `009-screen-motion` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from [spec.md](spec.md)

## Summary

Swap the root navigator, on the web only, for the animated stack that already ships with Expo Router.
One shared motion setting decides between a slide and a quick fade, from three signals: the phone's
reduce motion setting, a screen size only used before 2022, and slides that keep coming out choppy.
Tabs react on touch with a small press-in. All of this was tried in a throwaway copy of the app, and
the results are in [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), React 19.2, React Native 0.85 on Expo SDK 56
**Primary Dependencies**: No new ones. Uses Expo Router's `js-stack` and Reanimated, both installed.
**Storage**: One new on-device key in [storage.ts](../../lib/storage.ts). Existing data doesn't
change, so the schema version stays at 1 and there is no migration.
**Testing**: Jest for the rules, and a browser at iPhone and iPad size for the movement
**Target Platform**: Installed web app on iPhone and iPad
**Project Type**: Mobile app in a single project
**Performance Goals**: Slides end within 0.35 seconds, fades within 0.15, and tabs react within 0.1
**Constraints**: Works offline. An iPhone doesn't report its model, so its age can only be guessed.
**Scale/Scope**: Five child screens, the shopping run, four tabs and the + button

No open questions remain. Three points can only be settled on a real iPhone, and they are listed in
the [quickstart](quickstart.md).

## Constitution Check

Checked against the [constitution](../../.specify/memory/constitution.md) v2.0.0, before research and
again after design.

| Principle | Result |
|---|---|
| I. Type Safety | Pass. The stored value is checked when read, as the theme choice is today. |
| II. Multi-User Enforced | Not applicable. The new value describes the device, not a person's data. |
| III. Responsive Design | Pass. The same rules apply on iPhone and iPad, and both get checked. |
| IV. Server Source of Truth | Not applicable. The value belongs to one device and never syncs. |
| V. API Contract Clarity | Not applicable. No outside service. |
| VI. Secrets Stay Server-Side | Not applicable. No secrets. |
| VII. Platform Adapters | Pass. The browser's back event is only used in the `.web.tsx` stack. |
| Testing Gates | Pass. The rules in [data-model.md](data-model.md) get automated tests. |

## Project Structure

### Documentation (this feature)

- [spec.md](spec.md): what it must do
- [plan.md](plan.md): this file
- [research.md](research.md): decisions, test results and the options turned down
- [data-model.md](data-model.md): the motion setting and its rules
- [quickstart.md](quickstart.md): how to check it works
- `tasks.md`: written next, by `/speckit-tasks`

There is no `contracts/` folder, because nothing outside the app uses this feature.

### Source Code

New files:

| File | Purpose |
|---|---|
| `lib/motion.ts` | The rules, with no screen code: older screen sizes, what counts as choppy, when to reduce. |
| `lib/motion-context.tsx` | Combines the three signals and shares the result, like [theme-context](../../lib/theme-context.tsx). |
| `lib/open-screen.ts` | Opens a child screen and ignores a second tap while the first is opening. |
| `components/ScreenStack.tsx` | The root stack for a native build. It keeps the phone's own slide. |
| `components/ScreenStack.web.tsx` | The root stack on the web: slide, fade, back-swipe handling, choppiness timing. |
| `components/PressScale.tsx` | The press-in used by the tabs and the + button. |
| `__tests__/motion.test.ts` | Tests for the rules. |

Changed files:

| File | Change |
|---|---|
| [app/_layout.tsx](../../app/_layout.tsx) | Use the new stack and add the motion provider. |
| [app/(tabs)/_layout.tsx](<../../app/(tabs)/_layout.tsx>) | Tabs and + react to a press. The + menu follows reduced motion. |
| [app/(tabs)/shopping-list.tsx](<../../app/(tabs)/shopping-list.tsx>) | The shopping run slides in and out inside the tab. |
| [app/(tabs)/home.tsx](<../../app/(tabs)/home.tsx>), [orders](<../../app/(tabs)/orders.tsx>), [inventory](<../../app/(tabs)/inventory.tsx>), [archive](../../app/archive.tsx), [SettingsButton](../../components/SettingsButton.tsx) | Open child screens through `open-screen`. |
| [app/order/new.tsx](../../app/order/new.tsx) | The step slide and the shake follow reduced motion. |
| [app/stock-in.tsx](../../app/stock-in.tsx), [inventory](<../../app/(tabs)/inventory.tsx>) | Rising panels fade when motion is reduced. |
| [components/FlowerPickerGrid.tsx](../../components/FlowerPickerGrid.tsx) | Turn off its layout and scrolling movement when motion is reduced. Nothing else about the picker changes. |
| [lib/storage.ts](../../lib/storage.ts) | Add the new key. |

**Structure Decision**: Keep the current layout. Rules go in `lib/` so they can be tested without a
screen, and browser-only code stays in one `.web.tsx` file.

## Order of work

1. Fix the tab screens that can't scroll. This bug is in the app today
   ([research, section 8](research.md#8-lists-inside-tabs-cant-scroll-today)). Keeping her scroll
   position means nothing until it's fixed, so it should go out first, in its own pull request.
2. The motion rules, their tests and the shared setting. Nothing visible changes.
3. Sliding screens, the back swipe and the double-tap guard.
4. The tab and + press.
5. Reduced motion for the movements the app already has, and the shopping run.
6. Browser checks from the [quickstart](quickstart.md), then a real iPhone.

## Risks

| Risk | What limits it |
|---|---|
| The animated stack was built for apps, not web pages, and needed two layout corrections. | Both are known and written down in [research.md](research.md). The quickstart checks for them. |
| Smoothness was only measured in desktop Chrome. | Test on an iPhone before merging. The choppiness check is the fallback. |
| Expo updates could change the stack. | It is one file, so going back to the plain stack means changing that file. |

## Complexity Tracking

No violations to justify.
