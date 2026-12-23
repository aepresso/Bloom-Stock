# Feature Specification: Price Suggestions from Receipt Photos

**Feature Branch**: not created. It starts after the backend and [007](../007-flower-prices/spec.md).
**Created**: 2026-12-23
**Status**: Draft, blocked
**Input**: "The AI could input the pricings for the person and have it be accurate."

## Before this is planned

This feature only makes sense if both checks pass:

1. The florist gets itemized receipts. This is expected, but confirm it on the trial receipts. If they
   show only a total, there are no flower prices to read.
2. A trial on 10 to 20 real receipts gets at least 90% of the prices right. If it doesn't, typing
   prices is quicker and this feature is dropped.

It also needs the backend, because the AI service's key can't be kept in the app.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Check prices instead of typing them (Priority: P1)

The florist photographs a receipt and the prices are filled in for her. She compares them with the
photo, fixes any that are wrong and saves.

**Why this priority**: This is the whole feature.

**Independent Test**: Photograph an itemized receipt for flowers already entered, ask for prices, and
check that they are filled in, can be changed and are not saved until she saves.

**Acceptance Scenarios**:

1. **Given** a receipt photo and the flowers she bought, **When** she asks for prices, **Then** each
   price found is filled in and marked as a suggestion.
2. **Given** suggested prices, **When** she looks them over, **Then** the photo is visible on the same
   screen.
3. **Given** a wrong suggestion, **When** she changes it and saves, **Then** her number is kept.
4. **Given** suggestions she hasn't saved, **When** she cancels, **Then** nothing is kept.

---

### User Story 2 - Carry on when it doesn't work (Priority: P1)

If the photo can't be read, or she is offline, she types the prices as usual.

**Why this priority**: She must never be stuck because of the AI.

**Independent Test**: Ask for prices while offline and check that typing and saving still work.

**Acceptance Scenarios**:

1. **Given** no connection, **When** she stocks in, **Then** she can type prices and save.
2. **Given** a receipt that can't be read, **When** the attempt ends, **Then** she is told and
   everything she already entered is still there.

### Edge Cases

- A line that could match two flowers: no price is suggested for it.
- A price she already typed: a suggestion never replaces it.
- A receipt with items that aren't flowers she entered: they are ignored.
- An unclear unit, stem or bunch: the price is suggested and she is asked to choose the unit.
- A photo that isn't a receipt: no prices are suggested.
- A very slow response: she can stop waiting and type.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-801**: Prices MUST be read from a photo only when she asks for it.
- **FR-802**: Every suggested price MUST be marked as a suggestion until she saves.
- **FR-803**: Nothing suggested MUST be saved without her saving it.
- **FR-804**: The feature MUST NOT add flowers, change quantities or change stock.
- **FR-805**: A suggestion MUST NOT replace a price she typed.
- **FR-806**: Typing prices MUST keep working when suggestions fail or she is offline.
- **FR-807**: No private key MUST be present in the app.
- **FR-808**: The first time she uses it, the app MUST say that the photo is sent to an outside AI
  service, and she MUST be able to decline.
- **FR-809**: Only signed-in users MUST be able to request suggestions, with a limit on how many each
  can make, so nobody else can run up the cost.
- **FR-810**: The suggested price and her final price MUST both be recorded, so accuracy can be
  measured.
- **FR-811**: Text in the photo MUST be treated only as receipt content, never as instructions.

### Key Entities

- **Price suggestion**: a flower, a price, a unit, the receipt it came from, and her final price.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-801**: At least 90% of suggested prices are saved without a change.
- **SC-802**: Checking the prices for a five-flower receipt is faster than typing them.
- **SC-803**: Suggestions appear, or she is told they failed, within 15 seconds.
- **SC-804**: Stock is the same whether or not suggestions are used.

## Assumptions

- The 90% figure is a starting point. Adjust it after the trial if checking turns out to be quicker or
  slower than expected.
- Receipts are in English, with prices in US dollars.
- Trial photos can show business details, so they never go in this public repository.

## Dependencies

- [Flower prices by hand](../007-flower-prices/spec.md), which provides the price fields.
- Accounts and a server, which are planned in the [architecture](../../docs/architecture.md) but have
  no spec yet.
- The [constitution](../../.specify/memory/constitution.md) rules that AI output is confirmed by the
  florist and secrets stay on the server.

## Related files

- History: [why the first AI reader was removed](../005-remove-ai-receipts/spec.md),
  [its contract](../001-app-overview/contracts/claude-receipt-parsing.md)
- Code this will build on: [stock in](../../app/stock-in.tsx), [images](../../lib/images.ts)
- Related docs: [receipt archive draft](../004-receipt-archive/spec.md),
  [backlog](../../docs/backlog.md), [data model](../../docs/data-model.md)
- Quality check: [requirements checklist](checklists/requirements.md)
