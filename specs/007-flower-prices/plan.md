# Implementation Plan: Flower Prices by Hand

**Branch**: `007-flower-prices` | **Date**: 2026-12-23 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from [spec.md](spec.md)

## Summary

Add an optional price, per stem or per bunch, to each flower while stocking in. Saving already stores
prices and Inventory already shows them, so most of the work is the entry field and the rules around
it. Two existing behaviors have to change for the spec to hold: Inventory hides a flower's price when
all its stems are spoken for, and a unit saved without a price overwrites the last unit. The reasons
behind each choice are in [research.md](research.md).

## Technical Context

**Language/Version**: TypeScript 6.0 (strict), React 19.2, React Native 0.85 on Expo SDK 56
**Primary Dependencies**: No new ones
**Storage**: The existing on-device storage in [storage.ts](../../lib/storage.ts). The saved shape
doesn't change, so the schema version stays at 1 and there is no migration.
**Testing**: Jest for the rules, and a browser at iPhone and iPad size for the screen
**Target Platform**: Installed web app on iPhone and iPad
**Project Type**: Mobile app in a single project
**Performance Goals**: Typing a price feels instant with every flower listed
**Constraints**: Works offline. Order screens share the flower picker and must not change.
**Scale/Scope**: One florist, usually fewer than 10 flowers per receipt. One screen gains fields and
two get small changes.

No open questions remain. That receipts list a price per flower or bunch is an assumption in the spec.

## Constitution Check

Checked against the [constitution](../../.specify/memory/constitution.md) v2.0.0, before research and
again after design.

| Principle | Result |
|---|---|
| I. Type Safety | Pass. Typed text goes through [parsePrice](../../lib/price.ts) before it becomes a number. |
| II. Multi-User Enforced | Existing gap, see Complexity Tracking. No new kind of record is added. |
| III. Responsive Design | Pass. An open flower card is already full width on both sizes. Both get checked. |
| IV. Server Source of Truth | Existing gap, see Complexity Tracking. No sync is added or changed. |
| V. API Contract Clarity | Not applicable. No outside service. |
| VI. Secrets Stay Server-Side | Not applicable. No secrets. |
| VII. Platform Adapters | Pass. Only standard inputs, no browser-only calls. |
| Testing Gates | Pass. The pricing rules get automated tests. |

## Project Structure

### Documentation (this feature)

- [spec.md](spec.md): what it must do
- [plan.md](plan.md): this file
- [research.md](research.md): decisions and the options turned down
- [data-model.md](data-model.md): fields and rules
- [quickstart.md](quickstart.md): how to check it works
- `tasks.md`: created next, by `/speckit-tasks`

There is no `contracts/` folder, because nothing outside the app uses this feature.

### Source Code

| File | Change |
|---|---|
| [lib/price.ts](../../lib/price.ts) | Accept `.85` and `,85`. Add one function that formats "$5.99 per bunch". |
| [lib/receipts.ts](../../lib/receipts.ts) | Add the two rules in [data-model.md](data-model.md): build receipt lines from what she typed, and apply a line to a flower. |
| [lib/store.tsx](../../lib/store.tsx) | Use the second rule when saving a receipt. |
| [components/FlowerPickerGrid.tsx](../../components/FlowerPickerGrid.tsx) | Add two optional slots: extra content in an open card, and a short line on a closed one. |
| [components/forms.tsx](../../components/forms.tsx) | Let the price field take a label. It is fixed to "Total price" today. |
| [app/stock-in.tsx](../../app/stock-in.tsx) | Hold the typed prices, fill both slots, and check prices on save. |
| [components/InventoryRow.tsx](../../components/InventoryRow.tsx) | Show the last price even when every stem is spoken for. |
| [app/(tabs)/inventory.tsx](<../../app/(tabs)/inventory.tsx>) | Use the shared price format. |
| [price tests](../../__tests__/price.test.ts), [receipt tests](../../__tests__/receipts.test.ts) | Cover the rules above. |
| [docs/data-model.md](../../docs/data-model.md), [docs/backlog.md](../../docs/backlog.md) | Record the rules, and remove the finished backlog item. |

**Structure Decision**: Keep the current layout. Rules go in `lib/` so they can be tested without a
screen.

## Order of work

1. Price rules and their tests. Nothing visible changes.
2. Saving: use the new rule in the store. This fixes the unit being overwritten.
3. Inventory: show the price when every stem is spoken for.
4. Picker slots, then the price field on the stocking screen (user stories 1 and 2).
5. "Last time" next to the field (user story 3).
6. Browser checks from [quickstart.md](quickstart.md), then the docs.

## Risks

- **Keyboard covering the field.** The price sits below the quantity in a scrolling list, with Save
  underneath. This needs a check on a real iPhone, because desktop browsers don't show the keyboard.
- **The flower picker is due for a redesign** ([backlog](../../docs/backlog.md)). The slots keep prices
  out of the picker's own code, so the redesign only has to keep the slots.

## Complexity Tracking

Both gaps exist today and apply to the whole app. They close with the backend, not with this feature.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|---|---|---|
| Receipts are saved under a shared default owner (II) | There are no accounts yet | Adding accounts here would make a small feature wait for the backend |
| Prices live only on the device, without `updatedAt` (IV) | There is no backend yet | Same. The fields are already in the planned [data model](../../docs/data-model.md) |
