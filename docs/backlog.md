# Backlog

Changes we want but haven't started. When an item is picked up, link its spec or PR here. Remove
it once it ships.

To let the [overnight loop](overnight.md) build an item, add this line under its heading, with a short name
for its branch. Only a person adds it, and only when the item says what "done" means:

```markdown
Overnight: ready as `short-name`
```

## Suggest prices from the receipt photo with AI

Added 2026-12-23. Not started. Written up in its [spec](../specs/008-price-suggestions/spec.md). Needs the
backend. It fills in the price fields from [flower prices by hand](../specs/007-flower-prices/spec.md).

AI reads the prices from a receipt photo and fills in the price fields. The florist checks them
against the photo and saves.

Rules:

- AI only suggests prices. It never changes stock, and nothing is saved until she confirms.
- The AI call runs on the server, so no key ships in the app. See the
  [architecture](architecture.md) and the [constitution](../.specify/memory/constitution.md).
- Entering prices by hand still works when the AI is wrong or she is offline.

Before building it:

- Find out what she gets when she buys from the wholesaler. Without itemized prices there is nothing
  to read.
- Try it on 10 to 20 real receipts and count how many prices are right. If many need fixing, drop the
  idea. Keep those photos out of this public repo.

The removed version is described in the
[old receipt contract](../specs/001-app-overview/contracts/claude-receipt-parsing.md). The
[receipt archive spec](../specs/004-receipt-archive/spec.md) covers price history.

## Hide flowers with no stock from the Stock tab

Overnight: ready as `hide-empty-flowers`

Added 2026-12-23. Not started.

Adjusting a flower down to 0 leaves it in the Stock list, showing 0. It should disappear.

It stays because the [store](../lib/store.tsx) keeps a record for every flower ever stocked, and
[inventory](<../app/(tabs)/inventory.tsx>) lists all of them.

Hide the row, but keep the record. It holds the last price, which stocking in shows as
"Last time" ([flower prices](../specs/007-flower-prices/spec.md)).

Done when:

- A flower with 0 on hand isn't in the Stock list, whether it got there by an adjustment or a delivered
  order. If an order still needs it, it shows on the
  [shopping list](<../app/(tabs)/shopping-list.tsx>) instead.
- Stocking it in again brings it back, with its last price.
- When every flower is at 0, the Stock tab shows its empty message.
- The unused "None in stock" note is removed from [InventoryRow](../components/InventoryRow.tsx).

## Redo the flower picker interaction

Added 2026-12-23. Not started.

Choosing flowers for an order feels unpleasant to use, mainly because of the animation when a card
is selected.

What happens today, from reading [FlowerPickerGrid](../components/FlowerPickerGrid.tsx):

- Tapping a card stretches it to the full row width, so the cards around it move to new positions.
- Every card has a 200 ms layout animation, so those cards slide around at the same time.
- Tapping a card doesn't add the flower. It only opens the card, and a second tap on + adds one.

Before designing the replacement, look up established UI/UX guidance and real examples of selecting
items and quantities from cards, and link the sources here. Places to start: Apple's Human Interface
Guidelines, Material Design, Nielsen Norman Group, and grocery or food ordering apps.

Done when:

- Selecting a flower or changing its quantity doesn't move the other cards.
- The interaction follows a pattern from the references, and the choice is written down.
- It respects the device's Reduce Motion setting.
- It has been tried on a real iPhone.
- [Stock in](../app/stock-in.tsx) can still show its price fields in an open card and the price on a
  closed one.

The picker is shared, so a change affects [new order](../app/order/new.tsx),
[order detail](../app/order/[id].tsx) and [stock in](../app/stock-in.tsx). The current
expand-in-place behavior is written into the [app spec](../specs/001-app-overview/SPEC.md)
(sections 5.3 and 5.4), which needs updating with it.
