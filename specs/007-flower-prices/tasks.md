# Tasks: Flower Prices by Hand

**Input**: [spec](spec.md), [plan](plan.md), [research](research.md), [data model](data-model.md),
[quickstart](quickstart.md)

**Tests**: Required for the pricing rules, because the
[constitution](../../.specify/memory/constitution.md) asks for tests on data models. The screens are
checked in a browser.

`[P]` means the task can run alongside others in its phase. `[US1]` to `[US3]` are the user stories in
the spec.

## Phase 1: Setup

- [x] T001 Install packages and confirm typecheck, lint and tests pass before any change, using [package.json](../../package.json)

## Phase 2: Foundational

These rules block every story.

- [x] T002 [P] Add failing tests for `.85`, `,85`, `0` and the "$5.99 per bunch" format in [price.test.ts](../../__tests__/price.test.ts)
- [x] T003 [P] Add failing tests for building receipt lines and applying a line to a flower, covering every rule in the data model, in [receipts.test.ts](../../__tests__/receipts.test.ts)
- [x] T004 Accept a leading decimal point in `parsePrice` and add `formatUnitPrice` in [price.ts](../../lib/price.ts)
- [x] T005 Add `buildReceiptLines` and `applyReceiptLine` in [receipts.ts](../../lib/receipts.ts)
- [x] T006 Use `applyReceiptLine` in `confirmReceipt`, so a unit without a price changes nothing, in [store.tsx](../../lib/store.tsx)

**Checkpoint**: the tests pass and the app looks the same.

## Phase 3: User Story 1 - Note what a flower cost (P1)

**Goal**: She types a price for a flower, and it shows on the receipt and in Inventory.

**Independent test**: Stock in ten tulips at 5.99 per bunch, then check the receipt, the last price and
the stock.

- [x] T007 [P] [US1] Add optional slots for open-card content and a closed-card line in [FlowerPickerGrid.tsx](../../components/FlowerPickerGrid.tsx)
- [x] T008 [P] [US1] Let the price field take a label, with "Total price" as the default, in [forms.tsx](../../components/forms.tsx)
- [x] T009 [P] [US1] Show the last price together with "All spoken for" or "None in stock" in [InventoryRow.tsx](../../components/InventoryRow.tsx)
- [x] T010 [P] [US1] Use `formatUnitPrice` for saved receipts in [inventory.tsx](<../../app/(tabs)/inventory.tsx>)
- [x] T011 [US1] Add the price and unit to each open card, and the price to closed cards, in [stock-in.tsx](../../app/stock-in.tsx) (needs T004, T007, T008)
- [x] T012 [US1] Save prices through `buildReceiptLines`, and name the flowers to fix when a price is invalid, in [stock-in.tsx](../../app/stock-in.tsx) (needs T005, T011)

**Checkpoint**: story 1 works on its own.

## Phase 4: User Story 2 - Skip prices when busy (P1)

**Goal**: Stocking in without prices works as it does today.

**Independent test**: Stock in two flowers, price only one, and check that both are added.

- [x] T013 [US2] Check in a browser that no prices, some prices, a photo alone and a finished shopping run all save with no extra taps, following [quickstart.md](quickstart.md), and fix what fails in [stock-in.tsx](../../app/stock-in.tsx)
- [x] T014 [US2] Check in a browser that the order screens show no price fields in the flower picker, and fix what fails in [FlowerPickerGrid.tsx](../../components/FlowerPickerGrid.tsx)

## Phase 5: User Story 3 - Compare with last time (P3)

**Goal**: She sees what she paid last time while typing the new price.

**Independent test**: Stock in a flower that already has a price and check that the old one is shown.

- [x] T015 [US3] Show "Last time" with the price, unit and date, and start on that unit with the price empty, in [stock-in.tsx](../../app/stock-in.tsx)

## Phase 6: Polish

- [x] T016 Run every browser check in [quickstart.md](quickstart.md) at iPhone and iPad size, in light and dark
- [x] T017 [P] Record the pricing rules in [data-model.md](../../docs/data-model.md), and remove the finished item from [backlog.md](../../docs/backlog.md)
- [x] T018 [P] Update the status and list what was checked in [spec.md](spec.md)
- [x] T019 Run typecheck, lint, tests, the web build, the [docs check](../../scripts/check-doc-links.mjs) and the [secrets check](../../scripts/check-client-secrets.mjs)
- [ ] T020 Do the real iPhone checks in [quickstart.md](quickstart.md). Only the project owner can do these.

## Dependencies

- Phase 2 comes before every story.
- Story 1 comes before stories 2 and 3, because both need its price field.
- Stories 2 and 3 don't depend on each other.

**In parallel**: T002 with T003, then T007 to T010, which touch four different files.

## Delivery

Story 1 alone is the smallest useful version. All three stories are small and share a screen, so they
ship together in one pull request.
