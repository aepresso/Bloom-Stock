# Feature Specification: Flow Redesign for iPhone

**Feature Branch**: `003-flow-redesign`
**Created**: 2026-12-23, after the work was built (June to December 2026)
**Status**: Implemented
**Input**: "Reorganize the app around the daily loop: see what's short, buy it, stock it in. Then make it look less generic."

This records what was built. The wider iPad and desktop layout is a separate draft in the
[wide layout spec](wide-layout-spec.md) and is not built.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - See what today needs (Priority: P1)

The florist opens the app and sees which flowers to buy and which orders are coming up, without
visiting several screens.

**Why this priority**: Forgotten orders and missing flowers are the problems the app exists to fix.

**Independent Test**: With orders that need more stems than are in stock, open the app and check that
the first screen names the missing flowers and the next orders.

**Acceptance Scenarios**:

1. **Given** orders that are short of flowers, **When** she opens the app, **Then** the Today screen
   shows up to three flowers to buy, how many stems are short, and a link to the full list.
2. **Given** active orders, **When** she looks at Today, **Then** the next ones due appear with how
   much of each is in hand.
3. **Given** a name, phone number, Instagram handle or flower, **When** she searches from Today,
   **Then** matching orders, flowers and receipts appear, with active orders before archived ones.

---

### User Story 2 - Buy what's missing (Priority: P1)

At the market she works through the list, tapping each flower as she picks it up.

**Why this priority**: This is the step that turns orders into flowers in hand.

**Independent Test**: Start a shopping run, tap two flowers, finish, and check that stocking in opens
with those two already filled in.

**Acceptance Scenarios**:

1. **Given** a shopping list, **When** she starts a run and taps a flower, **Then** it is marked as
   picked up and the progress updates.
2. **Given** a finished run, **When** stocking in opens, **Then** the flowers she tapped are filled in
   with the number of stems that were short, and she can change them before saving.
3. **Given** a run with nothing tapped, **When** she finishes it, **Then** nothing is added to stock.

---

### User Story 3 - Close out an order (Priority: P2)

When an order is delivered she marks it done, and its flowers leave stock.

**Why this priority**: Stock is only right if delivered flowers are taken out of it.

**Independent Test**: Edit an order's payment, mark it delivered, and check that the archived order
has the edit and stock went down once.

**Acceptance Scenarios**:

1. **Given** an order with unsaved edits, **When** she marks it delivered, **Then** the edits are kept
   on the archived order.
2. **Given** an order that is missing stems, **When** she marks it delivered, **Then** the app asks
   first.
3. **Given** an archived order, **When** she opens it from anywhere, **Then** it is read-only.

---

### User Story 4 - Read it comfortably (Priority: P3)

The app is plain and readable in light and dark, with words in place of icons.

**Why this priority**: It affects comfort, not whether the work gets done.

**Independent Test**: Switch between Auto, Light and Dark and check that each screen is readable.

**Acceptance Scenarios**:

1. **Given** any main screen, **When** she changes the appearance, **Then** the screen changes at once
   and the choice is remembered.

### Edge Cases

- Opening an order link directly waits for saved data, so the form is never blank.
- A price typed with a comma or a leading `$` is accepted. Text that isn't a price is rejected with a
  message.
- An order that was already archived can't be archived again, so stock is never reduced twice.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-301**: The app MUST open on a Today screen showing flowers to buy and orders coming up.
- **FR-302**: Today, Shopping, Orders and Inventory MUST each be one tap away on a phone.
- **FR-303**: New order and stocking in MUST be reachable from every main tab on a phone.
- **FR-304**: Past receipts MUST be listed under Inventory, and archived orders under Orders.
- **FR-305**: A shopping run MUST carry the flowers she picked up into stocking in.
- **FR-306**: Marking an order delivered MUST save open edits and reduce stock exactly once.
- **FR-307**: Archived orders MUST be read-only.
- **FR-308**: Deleting an order, or delivering one that is short, MUST ask for confirmation.
- **FR-309**: An order MUST be able to hold a total price, and an invalid price MUST NOT be saved.
- **FR-310**: Light, dark and automatic appearance MUST be available, and the choice remembered. The
  choice moved from the tab bar to [Settings](../../app/settings.tsx) on 2026-12-23.

### Key Entities

- **Order**: gains a total price. Archived orders keep the stems they were delivered with.
- **Shopping run**: temporary. It exists only while she is shopping and isn't saved.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-301**: The next order due and the first flower to buy are visible on opening, with no taps.
- **SC-302**: Each of the four main screens is reached in one tap on a phone.
- **SC-303**: Stock changes exactly once per delivered order.

### What has been checked

- Automated tests cover stock matching, archiving, price entry and search ranking.
- The main screens were checked in a browser at iPhone size. Dark mode was checked before the last round
  of fixes and did not include the shopping run.
- Marking a short order delivered was clicked through in a browser: it asks first, then archives.
- Not checked: a real iPhone, or the dialog for deleting an order.

## Assumptions

- One florist uses the app on one phone. Accounts and syncing are a later feature.
- The app is installed from the browser, not the App Store.

## Known gaps

- Choosing flowers for an order feels unpleasant to use. The fix is in the
  [backlog](../../docs/backlog.md).
- Stocking in included an AI receipt reader when this was built. It was removed in
  [005](../005-remove-ai-receipts/spec.md).

## Related files

- Screens: [today](<../../app/(tabs)/home.tsx>), [shopping list](<../../app/(tabs)/shopping-list.tsx>),
  [orders](<../../app/(tabs)/orders.tsx>), [inventory](<../../app/(tabs)/inventory.tsx>),
  [navigation](<../../app/(tabs)/_layout.tsx>), [order detail](<../../app/order/[id].tsx>),
  [new order](../../app/order/new.tsx), [stock in](../../app/stock-in.tsx),
  [settings](../../app/settings.tsx)
- Logic: [allocation](../../lib/allocation.ts), [search](../../lib/search.ts),
  [price](../../lib/price.ts), [confirm dialogs](../../lib/confirm.ts), [theme](../../lib/theme.ts)
- Tests: [archiving](../../__tests__/archive-consumption.test.ts),
  [allocation](../../__tests__/allocation.test.ts), [price](../../__tests__/price.test.ts),
  [search](../../__tests__/global-search.test.ts)
- Design: [mockup](design/redesign-mockup.html),
  [before and after the restyle](design/restyle-before-after.png)
- Earlier specs: [app overview](../001-app-overview/SPEC.md), [UI redesign](../002-ui-redesign/spec.md)
- Quality check: [requirements checklist](checklists/requirements.md)
