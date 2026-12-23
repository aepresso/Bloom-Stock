# Data Model: Flower Prices by Hand

For the [plan](plan.md). The saved fields already exist in [types](../../types/index.ts), so nothing is
added and no migration is needed. The whole app's model is in the
[data model](../../docs/data-model.md).

## Saved

**Receipt line** (`ParsedReceiptItem`)

| Field | Rule |
|---|---|
| `quantity` | Stems, 1 or more. A price never affects it. |
| `price` | Optional. Zero or more, up to two decimals. |
| `priceUnit` | `stem` or `bunch`. Present only when `price` is. |

**Flower in inventory** (`InventoryItem`)

| Field | Rule |
|---|---|
| `lastPrice`, `lastPriceUnit`, `lastReceiptDate` | Change together when a line has a price. Otherwise all three stay as they were. |

## Only while stocking in

**Price entry**, one per flower, discarded on save or cancel

| Field | Rule |
|---|---|
| `text` | Exactly what she typed |
| `unit` | Her choice. Until she chooses, the flower's last unit, or `stem` if it has none. |

## Rules

Both go in [receipts.ts](../../lib/receipts.ts), with [tests](../../__tests__/receipts.test.ts).

**Build the receipt lines** from quantities and price entries:

- Skip flowers with no quantity, whatever their price says.
- An empty price gives a line with no price and no unit.
- If any remaining price is invalid, return those flowers and no lines.

**Apply a line to a flower**, used by [the store](../../lib/store.tsx):

- Add the quantity to stock, always.
- With a price, including 0, replace the last price, unit and date.
- Without a price, leave all three alone, even if a unit was sent.
