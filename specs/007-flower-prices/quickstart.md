# Quickstart: Checking Flower Prices

How to confirm the [plan](plan.md) meets the [spec](spec.md).

## Automated

```bash
npm run typecheck && npm run lint && npx jest --ci
```

The [price](../../__tests__/price.test.ts) and [receipt](../../__tests__/receipts.test.ts) tests should
cover every rule in the [data model](data-model.md).

## In a browser, at iPhone and iPad size

| Do this | Expect | Spec |
|---|---|---|
| Stock in 10 tulips at 5.99 per bunch | Receipt and Inventory show $5.99 per bunch, and stock goes up by 10 | FR-701, 705, 706 |
| Do the same when an order needs exactly those 10 | Inventory shows the price and "All spoken for" | FR-706 |
| Stock in two flowers and price one | Both are added, and only one last price changes | FR-702, 707 |
| Change a flower's unit but leave the price empty | Last price, unit and date stay the same | FR-707 |
| Type `abc`, then save | A message names the flower, and nothing is saved | FR-708 |
| Type `abc`, set the quantity to 0, then save another flower | It saves | Edge case |
| Type `.85`, `5,99` and `0` on three flowers | Saved as $0.85, $5.99 and $0.00 | Edge cases |
| Stock in a flower that has a last price | It is shown as "Last time", the field is empty and the unit matches | FR-703, 709 |
| Type a quantity, then tap Save straight away | The quantity is saved | SC-702 |
| Finish a shopping run and add no prices | Same number of taps as before | SC-702 |
| Open the flower picker in an order | No price fields | Plan constraint |

## On a real iPhone

- The keyboard doesn't cover the price field, and Save can be reached.
- The number keyboard has a decimal key.
- Adding a price to a flower takes under 10 seconds (SC-701).
