# Research: Flower Prices by Hand

Decisions for the [plan](plan.md), based on reading the current code. The requirements are in the
[spec](spec.md).

## Where she types the price

- **Decision**: Inside the flower's open card, under the quantity. The field is always there while the
  card is open, even before a quantity is entered.
- **Rationale**: Stocking in without prices takes no extra taps (SC-702). The quantity only registers
  when she leaves its field, so a price field that waited for a quantity would appear late.
- **Alternatives considered**: A review step before saving, which adds a tap every time. A separate
  price list under the picker, which makes her find each flower twice.

## How the shared picker supports it

- **Decision**: [FlowerPickerGrid](../../components/FlowerPickerGrid.tsx) gets two optional slots, one
  for extra content in an open card and one for a short line on a closed card. Only
  [stock in](../../app/stock-in.tsx) uses them.
- **Rationale**: [New order](../../app/order/new.tsx) and [order detail](<../../app/order/[id].tsx>)
  use the same picker and shouldn't show what flowers cost her.
- **Alternatives considered**: Price options built into the picker, which mixes costs into order
  screens. A copy of the picker, which would have to be redesigned twice.

## Keeping the price field in view

- **Decision**: Opening a card scrolls the list just enough to show all of it. This only happens where
  the extra slot is used, so order screens behave as before.
- **Rationale**: Found in the first screenshots. Opening a flower near the bottom left the price field
  below the visible area, with nothing to hint that it was there.
- **Alternatives considered**: Leaving it to her to scroll, which makes the field easy to miss.

## Stems or bunches

- **Decision**: The screen says that flowers are counted in stems.
- **Rationale**: With "Bunch" chosen for the price, a quantity of 2 could be read as two bunches, and
  stock would go up by only two stems.
- **Alternatives considered**: Counting in bunches, which needs the number of stems per bunch and is out
  of scope.

## Seeing prices before saving

- **Decision**: A closed card shows its price, such as "$5.99 per bunch", or "Check price" if it isn't
  valid.
- **Rationale**: Saved receipts are read-only, so a typo has to be easy to spot before saving.
- **Alternatives considered**: Showing prices only in open cards. She would have to open each one.

## Invalid prices

- **Decision**: Save stays available. If a price is invalid, a message names the flowers to fix and
  nothing is saved. Prices on flowers with no quantity are ignored.
- **Rationale**: A greyed-out button doesn't say what is wrong. Warning on every key press would flag
  "5." while she is still typing.
- **Alternatives considered**: Dropping the invalid price and saving the rest, which loses what she
  typed without telling her.

## What counts as a price

- **Decision**: Reuse [parsePrice](../../lib/price.ts) and extend it to accept `.85` and `,85`.
- **Rationale**: It rejects them today. Stems often cost less than a dollar, so she will likely type
  that. The order form gains the same behavior, which is harmless.
- **Alternatives considered**: A second parser, which would let the two forms drift apart. More than two
  decimals stays rejected, because prices are shown with two.

## A unit without a price

- **Decision**: Price, unit and date change together or not at all.
- **Rationale**: Today [the store](../../lib/store.tsx) saves a unit even with no price, which could turn
  "$5.99 per bunch" into "$5.99 per stem" (FR-707).
- **Alternatives considered**: Relying on the screen never to send a unit alone. The rule is safer where
  the data is saved.

## Inventory hides the price

- **Decision**: [InventoryRow](../../components/InventoryRow.tsx) shows the last price and the "All
  spoken for" or "None in stock" note together.
- **Rationale**: Today the note replaces the price whenever an active order uses the flower and no stems
  are free. Buying exactly what orders need is the normal case, so the price she just typed would be
  missing (FR-706).
- **Alternatives considered**: Showing the price only when the row is opened, which is easy to miss.

## Last time's price

- **Decision**: Show "Last time: $5.99 per bunch, Dec 20" beside the empty field. The unit starts on last
  time's unit.
- **Rationale**: Filling in the old price would record it as new when she didn't check it (FR-709).
- **Alternatives considered**: Prefilling the price, ruled out by the spec.
