# Feature Specification: Flower Prices by Hand

**Feature Branch**: `007-flower-prices`
**Created**: 2026-12-23
**Status**: Implemented, not yet tried on a real iPhone
**Input**: "When stocking in, the florist can add an optional price for each flower she bought, per stem or per bunch, and correct it before saving. The price shows on the saved receipt and becomes that flower's last price. A price never changes stock. No AI."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Note what a flower cost (Priority: P1)

While adding the flowers she bought, the florist types what one stem or one bunch cost.

**Why this priority**: Without it the app has no record of costs, and new receipts show no prices.

**Independent Test**: Stock in ten tulips at $5.99 per bunch, then check the saved receipt, the
flower's last price and its stock.

**Acceptance Scenarios**:

1. **Given** a flower with a quantity, **When** she enters 5.99 and chooses bunch, **Then** the saved
   receipt and that flower in Inventory both show $5.99 per bunch.
2. **Given** ten stems entered at any price, **When** she saves, **Then** stock goes up by ten.
3. **Given** a price she typed wrong, **When** she changes or clears it before saving, **Then** only
   the final value is kept.

---

### User Story 2 - Skip prices when busy (Priority: P1)

She leaves prices empty and stocking in works as it does today.

**Why this priority**: A required price would slow her down at the market.

**Independent Test**: Stock in two flowers, price only one, and check that both are added.

**Acceptance Scenarios**:

1. **Given** no prices, **When** she saves, **Then** the flowers are added and each flower's last price
   stays as it was.
2. **Given** a price on only one of two flowers, **When** she saves, **Then** only that flower's last
   price changes.

---

### User Story 3 - Compare with last time (Priority: P3)

She sees what she paid last time while typing the new price.

**Why this priority**: Useful for spotting a price jump, but not needed to keep a record.

**Independent Test**: Stock in a flower that already has a price and check that the old one is shown.

**Acceptance Scenarios**:

1. **Given** a flower with a last price, **When** she adds it, **Then** the last price and its date are
   shown, and the new price field is still empty.

### Edge Cases

- Text that isn't a price, or a negative number: she is told, and nothing is saved until it is fixed.
- A price of 0: accepted, for flowers she got free.
- A comma as the decimal mark: accepted, as on the order form.
- A price with the quantity set back to zero: the flower isn't saved, and neither is its price.
- A unit chosen with no price: nothing about the flower's last price changes.
- A photo saved with no flowers: there is nothing to price.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-701**: She MUST be able to enter one price for each flower she adds while stocking in.
- **FR-702**: Prices MUST be optional.
- **FR-703**: Each price MUST be marked per stem or per bunch. The choice MUST start on the unit last
  used for that flower, or stem if there is none.
- **FR-704**: Prices MUST be kept exactly as entered and MUST NOT be converted between stems and
  bunches.
- **FR-705**: A price MUST NOT change stock.
- **FR-706**: A saved price MUST show on the receipt and become the flower's last price, with the date.
- **FR-707**: Leaving a price empty MUST NOT change the flower's last price, unit or date.
- **FR-708**: An invalid price MUST block saving and say which flower to fix.
- **FR-709**: The last price MUST be shown as a reference and MUST NOT be filled in as the new price.

### Key Entities

- **Receipt line**: a flower, its quantity in stems, and an optional price with its unit.
- **Flower in inventory**: its last price, that price's unit, and the date it was entered.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-701**: Adding a price to a flower takes under 10 seconds.
- **SC-702**: Stocking in without prices takes no more taps than it does today.
- **SC-703**: Every price entered appears unchanged on the saved receipt.
- **SC-704**: Stock after saving is the same with and without prices.

### What has been checked

- Automated tests cover reading prices, building receipt lines and updating a flower's last price.
- Every browser row in the [quickstart](quickstart.md) passed at iPhone and iPad size.
  Dark mode was checked on the stocking screen.
- Not checked: a real iPhone, including its keyboard, and the time to add a price (SC-701).

## Assumptions

- Her receipts list a price per flower or per bunch. This is the project owner's understanding on
  2026-12-23, not yet checked against a real receipt.
- Quantities stay in stems, even when the price is per bunch.
- Saved receipts stay read-only, so a wrong price can't be fixed after saving.
- Prices are in US dollars.
- Prices are what she pays, not what customers are charged.

## Out of scope

- A total for the whole receipt.
- Price history, stems per bunch and cost per stem, which belong to the
  [receipt archive draft](../004-receipt-archive/spec.md).
- AI suggestions, which are in [008](../008-price-suggestions/spec.md).

## Related files

- Code this will change: [stock in](../../app/stock-in.tsx),
  [flower picker](../../components/FlowerPickerGrid.tsx), [form fields](../../components/forms.tsx),
  [price](../../lib/price.ts), [receipts](../../lib/receipts.ts), [store](../../lib/store.tsx),
  [inventory row](../../components/InventoryRow.tsx), [inventory](<../../app/(tabs)/inventory.tsx>)
- Types, already in place: [types](../../types/index.ts)
- Plan: [plan](plan.md), [research](research.md), [data model](data-model.md),
  [quickstart](quickstart.md)
- Related docs: [receipt photos without AI](../005-remove-ai-receipts/spec.md),
  [backlog](../../docs/backlog.md), [data model](../../docs/data-model.md),
  [constitution](../../.specify/memory/constitution.md)
- Quality check: [requirements checklist](checklists/requirements.md)
