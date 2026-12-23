# Feature Specification: Receipt Photos Without AI

**Feature Branch**: `feat/remove-ai-receipts`
**Created**: 2026-12-23, after the work was built
**Status**: Implemented
**Input**: "Remove the AI receipt parsing. We can implement it somewhere else. But keeping photos of receipts is still important."

## Why

The AI reader changed stock, so a misread line left inventory wrong. It also needed a private key
inside the public web app, where anyone could copy it. The photos are still worth keeping as proof of
what was bought.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Keep a photo of a receipt (Priority: P1)

After buying flowers, the florist photographs the receipt and saves it, with or without listing the
flowers.

**Why this priority**: The photo is the record she wants to keep.

**Independent Test**: Save a photo with no flowers, reopen the app, and check that the photo opens
from past receipts and no stock changed.

**Acceptance Scenarios**:

1. **Given** a receipt photo and no flowers, **When** she saves, **Then** the receipt is filed as
   "Photo only" and stock doesn't change.
2. **Given** a receipt photo and some flowers, **When** she saves, **Then** the photo is filed and
   only those flowers are added to stock.
3. **Given** a saved receipt with a photo, **When** she opens it, **Then** the photo is shown.

---

### User Story 2 - Add flowers without a receipt (Priority: P1)

She adds what she bought by hand when there is no receipt.

**Why this priority**: Stock has to stay right even when there is nothing to photograph.

**Independent Test**: Finish a shopping run without a photo and check that stock goes up.

**Acceptance Scenarios**:

1. **Given** a finished shopping run, **When** she saves without a photo, **Then** the flowers are
   added to stock.
2. **Given** no photo and no flowers, **When** she tries to save, **Then** nothing is saved.

---

### User Story 3 - Know when something didn't save (Priority: P2)

If the phone has no room left, she is told, so she doesn't assume the receipt is safe.

**Why this priority**: Silently losing a record is worse than an error message.

**Independent Test**: Fill the app's storage, save a photo, and check that a warning appears.

**Acceptance Scenarios**:

1. **Given** full storage, **When** a change can't be saved, **Then** the app says so.

### Edge Cases

- Camera or photo access is off: she is told how to turn it on and can continue without a photo.
- The camera is closed without taking a picture: she stays on the stocking screen and can try again.
- Receipts saved by the old AI reader still open and still show their prices.
- A photo in a format the browser can't shrink is kept at full size.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-501**: The app MUST NOT send receipt photos to any outside service.
- **FR-502**: The app MUST NOT contain any private key.
- **FR-503**: She MUST be able to save a photo, flowers, or both.
- **FR-504**: A photo MUST NOT change stock. Only flowers she enters do.
- **FR-505**: Opening a saved receipt MUST show its photo, if it has one.
- **FR-506**: Photos MUST be shrunk before saving, with receipt text still readable.
- **FR-507**: A failed save MUST show a warning.
- **FR-508**: Receipts saved before this change MUST still open.

### Key Entities

- **Receipt**: a date, an optional photo, and zero or more flowers with quantities.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-501**: Saving only a photo changes stock by zero.
- **SC-502**: A 3 MB photo takes up less than 1 MB once saved.
- **SC-503**: The published app contains no private key.
- **SC-504**: Every failed save shows a warning.

### What has been checked

- All of the scenarios above were run in a browser at iPhone size, except the camera and photo
  access message and closing the camera without a picture. A 3 MB test photo took 0.49 MB once saved.
- The automated check for private keys passes on the built app.
- Not checked: a real iPhone, its camera, or how readable a real receipt is after shrinking.

## Assumptions

- Browser storage holds about 5 MB, so roughly 10 photos fit until the backend stores them.
- The old key still has to be revoked by the account owner once this is live.

## Out of scope

- Entering prices. The AI review screen was the only place to do that, so new receipts have no prices
  until hand-entered prices are built. See the [backlog](../../docs/backlog.md).
- Making the shopping checklist add stock directly.

## Related files

- Code: [stock in](../../app/stock-in.tsx), [inventory](<../../app/(tabs)/inventory.tsx>),
  [images](../../lib/images.ts), [store](../../lib/store.tsx), [receipts](../../lib/receipts.ts)
- Tests: [receipts](../../__tests__/receipts.test.ts), [key check](../../scripts/check-client-secrets.mjs)
- History: [old AI contract](../001-app-overview/contracts/claude-receipt-parsing.md)
- Related specs: [flow redesign](../003-flow-redesign/spec.md),
  [receipt archive](../004-receipt-archive/spec.md), [constitution](../../.specify/memory/constitution.md)
- Quality check: [requirements checklist](checklists/requirements.md)
