# Feature Specification: Phone Number Formatting

**Feature Branch**: `feat/phone-format`
**Created**: 2026-12-23, after the work was built
**Status**: Implemented
**Input**: "When typing in a phone number, let it auto format with dashes."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Type a number and read it easily (Priority: P1)

While taking an order, the florist types the customer's number and the dashes appear on their own, so
she can check it against what the customer sent.

**Why this priority**: A wrong digit means she can't reach the customer.

**Independent Test**: Type ten digits into a new order and check that they read `555-123-4567`.

**Acceptance Scenarios**:

1. **Given** an empty phone field, **When** she types `5551234567`, **Then** it reads `555-123-4567`.
2. **Given** a saved order, **When** she opens it, **Then** its number already has dashes.
3. **Given** a number copied as `(555) 123-4567`, **When** she pastes it, **Then** it reads
   `555-123-4567`.

---

### User Story 2 - Fix one digit (Priority: P2)

She corrects a digit in the middle without retyping the number.

**Why this priority**: Corrections are common, and a cursor that jumps to the end makes them worse.

**Independent Test**: Delete and replace a digit in the middle, and check that the cursor stays there.

**Acceptance Scenarios**:

1. **Given** a full number, **When** she replaces a middle digit, **Then** the cursor stays beside it.
2. **Given** the cursor just after a dash, **When** she presses delete twice, **Then** the digit before
   the dash is removed.

### Edge Cases

- A seven-digit number reads `555-1234`.
- A leading 1 is kept as its own group: `1-555-123-4567`.
- A number that starts with `+`, or has too many digits for a US number, is shown without dashes and
  with every digit kept.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-601**: Dashes MUST appear while typing, in both new and existing orders.
- **FR-602**: No digit MUST ever be dropped or changed by formatting.
- **FR-603**: Typing, deleting and pasting MUST work anywhere in the number, and in the web app the
  cursor MUST stay in place.
- **FR-604**: Saved numbers MUST stay digits only, so phone search works as before.

### Key Entities

- **Order**: its phone number is still stored as digits. Only what is shown changes.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-601**: A ten-digit number takes ten key presses, with none for dashes.
- **SC-602**: Every digit entered is still there after formatting, for numbers of any length.
- **SC-603**: Searching with or without dashes finds the same orders.

### What has been checked

- Nine automated tests cover the formatting and cursor position.
- Typing, deleting, pasting, middle edits, and reopening and saving an order were checked in a
  browser at iPhone size.
- Not checked: a real iPhone keyboard.

## Assumptions

- Most customers have US numbers. Other formats are kept intact but not given dashes.

## Known gaps

- A leading `+` shows while typing but isn't saved, because only digits are stored. This was already
  the case before this change.

## Related files

- Code: [phone](../../lib/phone.ts), [phone field](../../components/forms.tsx),
  [new order](../../app/order/new.tsx), [order detail](<../../app/order/[id].tsx>),
  [order type](../../types/index.ts), [search](../../lib/search.ts)
- Tests: [phone](../../__tests__/phone.test.ts)
- Related specs: [app overview](../001-app-overview/SPEC.md)
- Quality check: [requirements checklist](checklists/requirements.md)
