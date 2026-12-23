# Feature Specification: Receipts as Records, Checklist as Truth

**Feature Branch**: `004-receipt-archive` (not yet created)
**Created**: 2026-09-03
**Status**: Draft
**Input**: "Rescope the scan receipt to be primarily a save file for just archiving and note keeping costs of flower, instead of being the active way to check off the flowers that we purchased."

> **Changed 2026-12-23:** the parsing parts of this draft are dropped, because AI receipt parsing was
> removed from the app. Receipts are photos kept as records, and any costs are typed by hand. The
> checklist and price history ideas still stand, and this spec needs a rewrite before it is built.
> Today's behavior is in the [stock-in screen](../../app/stock-in.tsx).

## Summary

Today a receipt *is* the stock-in mechanism: `confirmReceipt` (`lib/store.tsx:165-176`) walks the parsed lines and, in one pass, adds `line.quantity` to `totalStock` **and** stamps `lastPrice` / `lastPriceUnit` / `lastReceiptDate`. Quantity and cost are the same write, so getting stock into the app requires getting a photo parsed correctly first.

This feature separates them:

- **The shopping-run checklist becomes the only thing that moves stock.** Checking a flower off commits the stems, with an editable quantity for when the market had fewer than you needed.
- **A receipt becomes a pure record** — filed at the end of a run for taxes and price history. It never writes to inventory, under any circumstance.

The two write paths are deliberately not bridged. An "apply this receipt to stock" escape hatch was considered and rejected: with two paths that can both add stems, a forgotten checkoff followed by an applied receipt double-counts, and nothing in the data distinguishes that from a genuine second trip. Stock bought outside a run is handled by the existing manual entry, which stays as its own deliberate action.

## What This Changes

| Today | Where | After |
| --- | --- | --- |
| `confirmReceipt` adds stock *and* records price in one pass | `lib/store.tsx:165-176` | Splits into `logPurchase` (stock only) and `fileReceipt` (record only) |
| Receipt scan is the primary stock-in path | `app/stock-in.tsx` | Receipt capture moves to end-of-run; "Log purchase" becomes the stock action |
| `ParsedReceiptItem.confirmed` means "include in inventory update" | `types/index.ts:79` | Loses its only purpose; replaced by a review state |
| `StockingReceipt.confirmed: boolean` | `types/index.ts:88` | Replaced by a parse/review status |
| `InventoryItem.lastPrice / lastPriceUnit / lastReceiptDate` written only by the receipt path | `types/index.ts:58-60`, `store.tsx:174-176` | Nothing writes them once receipts stop touching inventory — retired in favor of history derived from receipts |
| Run checkoff assumes you got exactly the deficit | `app/(tabs)/shopping-list.tsx:55-67` | Checkoff commits an editable quantity |
| Scan Receipt owns the FAB, Home quick action, and sidebar primary | `_layout.tsx:98-105`, `home.tsx:153-159` | Demoted; those slots go to Log purchase |
| Prices stored per receipt, never compared | — | Normalized to cost-per-stem and surfaced as per-flower history |

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Checking off is what stocks the shop (Priority: P1)

As the shop owner at the market, I want checking a flower off my list to be what actually puts it in my inventory, so my stock is correct whether or not I ever photograph the receipt.

**Why this priority**: This is the rescope. Until the checklist writes stock, receipts can't stop writing it.

**Independent Test**: Run a shopping run, check off three flowers with one quantity edited, finish without attaching any receipt, and confirm inventory reflects exactly the checked amounts.

**Acceptance Scenarios**:

1. **Given** a shopping run in progress, **When** the owner checks off a flower, **Then** the deficit quantity is committed to that flower's stock and the row shows what was recorded.
2. **Given** a checked-off flower where the market had fewer stems than needed, **When** the owner edits the quantity to what they actually bought, **Then** that number — not the deficit — is what's committed.
3. **Given** a completed run with no receipt attached, **When** the owner opens Inventory, **Then** stock is fully up to date and nothing prompts them to finish a receipt.
4. **Given** a flower checked off by mistake, **When** the owner unchecks it before finishing the run, **Then** the committed stems are reversed.

---

### User Story 2 — Filing a receipt for the books (Priority: P1)

As the shop owner, at the end of a shopping run I want to snap the receipt and have it filed with its costs read out of it, so I have the record at tax time and can see what I've been paying per stem.

**Independent Test**: Finish a run, attach a receipt photo, and confirm it is saved immediately, appears under Inventory → Receipts, and has its prices extracted without any inventory number changing.

**Acceptance Scenarios**:

1. **Given** a finished shopping run, **When** the owner chooses to attach a receipt and takes the photo, **Then** the receipt is saved immediately and the owner is returned to the app without waiting on parsing.
2. **Given** a receipt saved moments ago, **When** parsing completes, **Then** its line items and prices appear on the receipt with no change to any flower's stock.
3. **Given** a receipt whose parse failed or returned uncertain lines, **When** the owner opens Receipts, **Then** that receipt is visibly flagged for review and can be retried or corrected by hand.
4. **Given** any receipt in any state, **When** the owner looks at inventory before and after, **Then** no stock figure has changed.

---

### User Story 3 — What have I been paying for this flower? (Priority: P2)

As the shop owner deciding whether a price at the market is good, I want to see what I've paid for that flower recently, normalized per stem, even when I bought it by the bunch.

**Independent Test**: File receipts for the same flower priced per stem and per bunch, and confirm a single comparable per-stem history.

**Acceptance Scenarios**:

1. **Given** several receipts mentioning a flower, **When** the owner opens that flower in Inventory, **Then** they see its recent purchase prices as cost-per-stem with the date of each.
2. **Given** a receipt line priced per bunch for a flower with no stems-per-bunch recorded, **When** the owner reviews that receipt, **Then** they are asked once for that flower's stems-per-bunch, and it is remembered for future receipts.
3. **Given** a bunch-priced line and a stem-priced line for the same flower, **When** the owner views its history, **Then** both appear on one comparable per-stem scale.
4. **Given** a trip where no receipt was filed, **When** the owner views price history, **Then** that trip is simply absent — no fabricated or estimated price appears.

---

### User Story 4 — What did I spend? (Priority: P3)

As the shop owner doing my books, I want to see what I spent over a period, totalled from my filed receipts.

**Acceptance Scenarios**:

1. **Given** filed receipts across several weeks, **When** the owner opens the Receipts view, **Then** each receipt shows its total and the period shows a sum.
2. **Given** a receipt with lines that never matched a flower, **When** totals are calculated, **Then** those lines still count toward spend even though they contribute to no flower's price history.

---

### Edge Cases

- **Unchecking after committing**: reversal must not drive `totalStock` negative if stems were allocated or adjusted in between.
- **App closed mid-parse**: there is no server; parsing runs in the foreground process. A receipt whose parse never finished stays flagged and retriable, never silently empty.
- **Duplicate receipt**: the same photo filed twice creates two records and double-counts spend. Acceptable in v1 — it cannot corrupt stock, because receipts never write stock.
- **Receipt with no matched lines at all**: still a valid saved record (image + total), contributing to spend but not to any price history.
- **A flower bought by the bunch whose stems-per-bunch varies by supplier**: the recorded figure is an approximation; history is per-stem *estimated* for bunch lines and must not be presented as exact.
- **Editing a run quantity after the run ends**: out of scope — corrections go through the existing manual adjustment with its required reason.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-201**: Checking a flower off during a shopping run MUST commit stems to that flower's stock.
- **FR-202**: The committed quantity MUST default to the flower's deficit and MUST be editable before or at the moment of checking off.
- **FR-203**: Un-checking a flower during the same run MUST reverse its committed stems.
- **FR-204**: A shopping run MUST be completable with stock correctly recorded and no receipt attached.
- **FR-205**: Filing a receipt MUST NOT change any inventory quantity, under any circumstance and by any path. There MUST be no user-facing action that applies a receipt to stock.
- **FR-206**: Attaching a receipt MUST be offered at the end of a shopping run, and MUST be skippable.
- **FR-207**: A receipt MUST be saved and browsable immediately on capture, without waiting for parsing to complete.
- **FR-208**: Parsing MUST run without blocking the owner, and a parse failure MUST NOT interrupt them — the receipt remains saved and flagged for review.
- **FR-209**: Each receipt MUST carry a visible state distinguishing not-yet-parsed, parsed cleanly, needs review, and parse failed.
- **FR-210**: A receipt flagged for review MUST be correctable by hand and MUST support retrying the parse.
- **FR-211**: Receipt lines that never match a known flower MUST NOT block saving, MUST persist as raw text with their price, and MUST count toward spend totals.
- **FR-212**: The system MUST record a per-flower stems-per-bunch figure, asked for at most once per flower at the point a bunch-priced line is first reviewed, and reused thereafter.
- **FR-213**: Purchase prices MUST be normalized to cost-per-stem for display and comparison, while the originally recorded price and unit are preserved unchanged.
- **FR-214**: Per-stem figures derived from a bunch price MUST be presented as estimates, visually distinguishable from directly recorded per-stem prices.
- **FR-215**: The system MUST show a per-flower purchase price history with dates, reachable from that flower in Inventory.
- **FR-216**: The system MUST show filed receipts with per-receipt totals and a total for the period shown.
- **FR-217**: Price history and spend totals MUST be derived from filed receipts rather than stored as separate running figures.
- **FR-218**: Receipt capture MUST be removed from the FAB, the Home quick actions, and the wide-layout sidebar primary slot; those slots MUST instead offer logging a purchase.
- **FR-219**: Filed receipts MUST remain reachable from Inventory → Receipts.
- **FR-220**: Manual purchase logging MUST remain available as its own action for stock bought outside a shopping run.
- **FR-221**: Existing receipts recorded under the old behavior MUST remain readable, and their stock effects MUST NOT be reversed or re-applied.

### Explicitly Not Built

- **NG-201**: No soft mismatch checking between a receipt and what was checked off. Deferred until real receipts exist to calibrate against, to avoid false alarms training the owner to ignore the warning.
- **NG-202**: No order-level profitability (what the Chen wedding cost in flowers). This needs stem-level cost attribution — FIFO or weighted-average consumption — and is left as a seam only.
- **NG-203**: No export (CSV, PDF, accounting integration). Taxes are served by browsable receipts with images and totals in v1.
- **NG-204**: No supplier or vendor modelling.
- **NG-205**: No change to allocation logic, order shapes, or AsyncStorage keys beyond the receipt/inventory fields named above.

## Success Criteria

- **SC-201**: A complete market trip — start run, check off five flowers with two quantities edited, skip the receipt — leaves inventory exactly correct.
- **SC-202**: No sequence of user actions causes a filed receipt to change a stock number.
- **SC-203**: Capturing a receipt returns the owner to what they were doing in under a second, regardless of parse duration or outcome.
- **SC-204**: A flower bought once per stem and once per bunch shows a single comparable per-stem history.
- **SC-205**: Every filed receipt is retrievable with its image and total, including ones that never parsed.
- **SC-206**: Reaching "log a purchase" from anywhere takes one tap; reaching receipt capture takes at most two.

## Open Questions

1. **Should logging a purchase optionally capture a price?** As specified, price exists only on receipts, so a trip where you skip the receipt contributes nothing to price history. Adding an optional price to the checkoff would close that gap but blurs the clean split (checklist = quantity, receipt = cost) that this rescope is built on. My inclination is to leave it out and let history have honest gaps.
2. **Record which run a receipt came from?** Not needed for anything in this spec, but it is nearly free at capture time and is the seam both deferred features (soft checks, profitability) would need. Cheap to add now, awkward to backfill later. Worth one optional field, or leave it out on principle?
3. **Retire `lastPrice` / `lastPriceUnit` / `lastReceiptDate` outright, or keep them as a cached "most recent" alongside derived history?** Nothing will write them after this change, so leaving them in place means three fields that quietly go stale.
4. **How far back does the Receipts view total by default** — current month, trailing 90 days, or all time?
