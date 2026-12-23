# Backlog

Changes we want but haven't started. When an item is picked up, link its spec or PR here. Remove
it once it ships.

## Record flower prices by hand

Added 2026-12-23. Not started.

Removing the AI receipt reader also removed the only place to enter what flowers cost. Add an
optional price for each flower in [stock in](../app/stock-in.tsx), with a stem or bunch choice.

Done when:

- A price can be added, left empty, or corrected before saving.
- The price shows on the saved receipt and as the flower's last price in
  [inventory](<../app/(tabs)/inventory.tsx>). The [store](../lib/store.tsx) already accepts both
  values.

## Suggest prices from the receipt photo with AI

Added 2026-12-23. Not started. Needs the backend and the hand-entered prices above.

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

The picker is shared, so a change affects [new order](../app/order/new.tsx),
[order detail](../app/order/[id].tsx) and [stock in](../app/stock-in.tsx). The current
expand-in-place behavior is written into the [app spec](../specs/001-app-overview/SPEC.md)
(sections 5.3 and 5.4), which needs updating with it.

## Format phone numbers while typing

Added 2026-12-23. Not started.

Add the dashes automatically as a phone number is typed, for example `555-123-4567`.

Today both phone fields show exactly what was typed, and a saved order reopens as plain digits. The
fields are in [new order](../app/order/new.tsx) and [order detail](../app/order/[id].tsx).

Done when:

- Dashes appear while typing in both fields, and saved numbers open already formatted.
- Deleting, pasting, and editing in the middle of the number work normally.
- Numbers that aren't 10 digits, such as ones with a country code, are not cut off or mangled.
- Storage stays digits only, as [types](../types/index.ts) and [search](../lib/search.ts) expect.
- The formatting is one shared function with tests.
