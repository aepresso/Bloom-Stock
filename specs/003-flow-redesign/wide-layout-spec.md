# Feature Specification: Flow Redesign for iPad & Hosted Web

**Feature Branch**: `003-flow-redesign` (wide-canvas half)
**Created**: 2026-09-03
**Status**: Draft
**Design**: [design/wide-redesign-mockup.html](./design/wide-redesign-mockup.html) · [wide-redesign-mockup.png](./design/wide-redesign-mockup.png)
**Companion**: [design/redesign-mockup.html](./design/redesign-mockup.html) — the iPhone flow redesign this extends, recorded in [spec.md](./spec.md)

> **Amended 2026-09-03** by [004-receipt-archive](../004-receipt-archive/spec.md): receipts no longer write inventory,
> so the sidebar's primary action is **Log Purchase**, not Scan Receipt. The mockup still shows the old label.

## Summary

The flow redesign (commit `814f9fa`) restructured BloomStock around the daily loop — **see what's short → buy it → stock it in** — and did so for one form factor: a 375 pt phone held in one hand. Every layout decision it made encodes that assumption: a raised thumb-reach FAB, accordion rows that expand in place because there is nowhere else to put detail, a shopping run that replaces the entire screen, bottom sheets, and pushed full-screen routes for stock-in and order detail.

iPad and the hosted web build run that same phone layout inside a 220 pt sidebar. Nothing is broken, but nothing uses the canvas either: a single 16 pt-padded column stretches to 1,146 pt, rows become 1,100 pt wide with 40 characters of content in them, and the two highest-frequency actions are unreachable from the app chrome because the FAB that hosts them is rendered only on the phone branch.

This spec covers the same flow, redesigned for wide canvases: a sidebar that carries actions as well as navigation, master–detail panes instead of accordions and pushes, a shopping run that lives beside the list rather than on top of it, and the pointer/keyboard/URL affordances the hosted web build currently has no answer for.

## Current State

Verified against the working tree at `003-flow-redesign`:

| Behavior today | Where | Consequence on a wide canvas |
| --- | --- | --- |
| `isWide = Platform.isPad \|\| width >= 768` switches bottom tabs → 220 pt labeled sidebar | `app/(tabs)/_layout.tsx:167` | One breakpoint for everything from an iPad in Split View to a 27″ monitor |
| `QuickActionFab` renders only in the phone branch | `app/(tabs)/_layout.tsx:194-206` | Scan Receipt / New Order have no home in the sidebar; stock-in is reachable only by first navigating to the Home tab |
| Screens use `paddingHorizontal: spacing.lg` with no max width | `home.tsx:296`, `orders.tsx:102`, `inventory.tsx:220` | Content spans the full window; line lengths and tap targets stretch without limit |
| Shopping run returns a different full-screen tree | `app/(tabs)/shopping-list.tsx:69-122` | The list — and the per-order demand behind each shortfall — disappears exactly when you're standing at the market |
| Row detail is an in-place accordion | `ShoppingListRow`, `InventoryRow` | The list reflows under the pointer; only one truth visible at a time despite abundant space |
| Adjust-stock and receipt view are `Modal`s (bottom sheet / full screen) | `app/(tabs)/inventory.tsx:151-213` | A sheet covers the numbers you are adjusting against |
| Order detail and stock-in are pushed routes | `app/order/[id].tsx`, `app/stock-in.tsx` | Full-canvas navigation for what is, on a tablet, an inspector |
| Cancel / Mark Delivered are swipe gestures | `components/OrderCard.tsx:84-114` | No pointer equivalent — on hosted web these actions are effectively undiscoverable |

## User Scenarios & Testing *(mandatory)*

### User Story 1 — The morning check on the shop iPad (Priority: P1)

As the shop owner, when I prop the iPad on the counter in the morning, I want the whole day visible at once — what's short, what's due, what I bought yesterday — instead of scrolling a phone-shaped column through a screen that could show all of it.

**Why this priority**: This is the reason a tablet is on the counter at all. If the wide layout doesn't show more than the phone, the tablet is just a large phone.

**Independent Test**: Open the app on an iPad in landscape (or a browser ≥1100 pt) and confirm the Home dashboard presents the shortfall summary, upcoming orders, recent activity, and the week ahead without scrolling.

**Acceptance Scenarios**:

1. **Given** an iPad in landscape, **When** the owner opens Home, **Then** "Needs buying" and "Coming up" appear side by side, not stacked, and no card is cut off below the fold.
2. **Given** a shortfall driven by more than one order, **When** the owner looks at its row on Home, **Then** every order driving that shortfall is visible inline, without expanding anything.
3. **Given** a browser window resized from 1400 pt down to 600 pt, **When** the owner keeps working, **Then** the layout steps down through the defined breakpoints without losing data or trapping the owner on a screen with no navigation.

---

### User Story 2 — Shopping without losing the list (Priority: P1)

As the shop owner running a shopping run on the iPad, I want the flower list and its per-order context to stay on screen while I check items off, so that when the market has no ranunculus I can see immediately which orders that hurts.

**Why this priority**: This is the loop's highest-stakes moment and the one the phone layout most compromises — it swaps the list away for a checklist precisely when the substitution decisions get made.

**Independent Test**: Start a shopping run on a wide window and confirm the full list, with per-order demand, remains visible alongside run progress; finish the run and confirm stock-in opens over the run rather than navigating away from it.

**Acceptance Scenarios**:

1. **Given** a shopping run in progress on a wide window, **When** the owner checks off a flower, **Then** the row updates in place and the run summary updates, with the rest of the list still fully visible.
2. **Given** two items checked, **When** the owner taps "Done — stock these in", **Then** stock-in opens as a dialog over the shopping screen, pre-filled with the checked deficits.
3. **Given** the stock-in dialog is open, **When** the owner dismisses it, **Then** they return to the run exactly where they left it, with checked state intact.

---

### User Story 3 — Editing an order without leaving the list (Priority: P2)

As the shop owner, I want to click an order and read or edit it beside the list, so I can compare it against the other orders due that week rather than navigating back and forth.

**Independent Test**: Select each of several orders in turn on a wide window and confirm each opens in a detail pane with the list still selectable, and that edits save from within the pane.

**Acceptance Scenarios**:

1. **Given** the Orders screen on a wide window, **When** the owner selects an order, **Then** its detail opens in a pane beside the list and the selected row is visibly marked.
2. **Given** an order open in the detail pane, **When** the owner edits a field and saves, **Then** the list row reflects the change without a navigation transition.
3. **Given** the hosted web build, **When** the owner selects an order, **Then** the URL reflects the selection so the browser back button returns to the unselected list and the URL can be bookmarked or reopened in a new tab.
4. **Given** the hosted web build, **When** the owner wants to cancel an order or mark it delivered, **Then** both actions are available as visible controls, not only as swipe gestures.

---

### User Story 4 — Inventory as a workbench (Priority: P2)

As the shop owner correcting stock after finding damaged stems, I want to see a flower's allocations and its adjustment history while I type the correction, instead of a sheet covering the numbers I'm correcting against.

**Independent Test**: Select a flower on a wide window and confirm allocations, an inline adjust form, and adjustment history are visible simultaneously; submit an adjustment and confirm the numbers update in the same view.

**Acceptance Scenarios**:

1. **Given** the Inventory screen on a wide window, **When** the owner selects a flower, **Then** the detail pane shows in-stock/allocated/short figures, the orders those stems are committed to, and an inline adjust form — with the list still visible.
2. **Given** the inline adjust form, **When** the owner enters a signed delta and a reason and saves, **Then** the adjustment is recorded and the pane's figures update without any modal appearing.
3. **Given** the Receipts segment, **When** the owner selects a past receipt, **Then** it opens in the detail pane rather than as a full-screen modal.

---

### Edge Cases

- **iPad Split View at 1/3 width (~320 pt)**: falls below the compact breakpoint — the app must present the phone layout, bottom tab bar included, not a squeezed sidebar.
- **iPad portrait (834 pt)**: too narrow for two panes at a comfortable measure but too wide for a phone layout; resolved by the medium breakpoint (icon rail, single column, detail as overlay).
- **Window resized while a detail pane is open**: crossing below 1100 pt must convert the open pane into an overlay sheet rather than discarding the selection.
- **Nothing selected**: the detail pane must show a deliberate empty state ("Select a flower to see where its stems are committed"), never a blank rectangle.
- **Deep link to a detail on a wide window** (`/inventory?segment=receipts` from Home): must open the list *and* the corresponding pane selection, not just the list.
- **Keyboard focus in the detail pane** when the list selection changes: focus must not be stranded on a control that no longer exists.
- **Dark mode**: every new surface (rail, panes, dialog scrim, week strip) must be tokenized through `useTheme()`; no new hardcoded colors.

## Layout System

### Breakpoints

Width is the window's width in points (`useWindowDimensions`), not the physical device, so iPad Split View and a resized browser are handled by the same rule.

| Name | Width | Navigation | Content | Detail |
| --- | --- | --- | --- | --- |
| **Compact** | < 768 | Bottom tab bar + center FAB (unchanged) | Single column | Pushed route |
| **Medium** | 768 – 1099 | 72 pt icon rail + FAB | Single column, stat strip retained | Overlay sheet above the list |
| **Expanded** | ≥ 1100 | 232 pt labeled sidebar, no FAB | Two-up cards / list + detail | Persistent pane |

Compact is exactly today's phone layout and is out of scope for change. The current build has no medium tier at all: it flips to the labeled sidebar at 768 and then runs one very wide column.

### Shell rules

- **Content is capped at 1280 pt and left-aligned** within the content area, so a maximized desktop window does not stretch rows to unreadable measures.
- **The sidebar carries actions, not just navigation.** Log Purchase (solid) and New Order (ghost) become persistent sidebar buttons at expanded width, replacing the FAB — a raised thumb-reach control is meaningless under a mouse or on a 12″ tablet held in two hands. The FAB survives at medium, where the rail has no room for labeled buttons.
- **Archive moves into the sidebar footer** alongside the theme control, instead of hiding behind an icon in the Orders header.
- **Selection replaces expansion at expanded width.** Accordion rows (`ShoppingListRow`, `InventoryRow`) keep their expand behavior at compact and medium; at expanded, a tap selects the row and the detail renders in the pane, so the list never reflows.
- **Modals become centered dialogs** (max 880 pt) rather than bottom sheets; bottom sheets stay at compact.

### Per-screen adaptation

| Screen | Expanded (≥1100) | Medium (768–1099) |
| --- | --- | --- |
| **Home** | Stat strip (4 tiles) → two-column card grid (Needs buying \| Coming up + Recent activity) → full-width "Next 7 days" strip. Shortfall rows show every driving order as inline chips. | Stat strip (3 tiles), single column, chips collapse to "+N more" |
| **Shopping** | List keeps full per-order demand; run mode adds a 340 pt right rail (progress, basket, still-to-get, Done) instead of replacing the screen | Run mode remains a full-screen takeover as today |
| **Inventory** | 430 pt list + detail pane: metrics, "Committed to" allocations, inline adjust form, adjustment history. Receipts segment opens receipts in the same pane | Single column; adjust stays a sheet |
| **Orders** | 430 pt list + editable detail pane; explicit Save / Mark delivered / Cancel controls; `＋ Add flower` in the flowers section | Single column; detail as overlay sheet |
| **Log purchase** | Centered dialog over the current screen; on finishing a run, the optional receipt capture follows in the same dialog | Pushed route as today |
| **New Order** | Centered dialog; the wizard's two steps become two panes side by side | Pushed modal route as today |

## Requirements *(mandatory)*

### Functional Requirements

- **FR-101**: System MUST resolve layout from three width tiers (compact / medium / expanded) rather than the single 768 pt switch, and MUST re-resolve live as the window resizes.
- **FR-102**: At medium width, navigation MUST collapse to an icon-only rail and the center quick-action control MUST remain available.
- **FR-103**: At expanded width, the sidebar MUST expose Log Purchase and New Order as persistent controls, so neither action requires navigating to the Home tab first.
- **FR-104**: At expanded width, the Archive entry MUST be reachable from persistent chrome rather than only from the Orders header.
- **FR-105**: Content MUST be constrained to a maximum readable width at expanded sizes; rows MUST NOT stretch to the full width of an arbitrarily large window.
- **FR-106**: At expanded width, Inventory MUST present list + detail simultaneously, with the detail showing stock figures, per-order allocations, an inline adjust form, and adjustment history.
- **FR-107**: At expanded width, Orders MUST present list + detail simultaneously, with the detail editable and saveable in place.
- **FR-108**: At expanded width, shopping-run mode MUST retain the flower list and its per-order demand alongside run progress, rather than replacing the screen.
- **FR-109**: At expanded width, logging a purchase and capturing a receipt MUST present over the originating screen and MUST return to it on dismissal with prior state (including run check state) intact.
- **FR-110**: At expanded width, detail views that are modals today (adjust stock, receipt viewer) MUST render in the detail pane or as a centered dialog, never as a bottom sheet.
- **FR-111**: Every destructive or state-changing action currently available only by swipe (Cancel Order, Mark Delivered) MUST have an equivalent visible control at medium and expanded widths.
- **FR-112**: On the web build, the selected item in a master–detail screen MUST be reflected in the URL, and browser back/forward MUST move through selections coherently.
- **FR-113**: Interactive elements on the web build MUST present a pointer cursor and a visible hover state, and MUST expose a visible keyboard focus indicator.
- **FR-114**: The web build MUST support at minimum: `/` to focus search, `Esc` to dismiss a dialog or clear a detail selection, and `↑`/`↓` to move the selection within a master list.
- **FR-115**: Detail panes MUST render a purposeful empty state when nothing is selected.
- **FR-116**: Crossing from expanded to a narrower tier with a detail open MUST preserve the selection, converting the pane to an overlay rather than discarding it.
- **FR-117**: All new surfaces MUST take their colors from `useTheme()` tokens and MUST be legible in both light and dark themes.
- **FR-118**: This feature MUST NOT change data shapes, AsyncStorage keys, allocation logic, or the compact (phone) layout — it is derived views and navigation only, consistent with the phone half of the flow redesign.

### Non-Functional

- **NFR-101**: Resizing the window across a breakpoint MUST NOT drop input focus mid-typing or lose unsaved form state in an open detail.
- **NFR-102**: The dashboard, both list screens, and both detail panes MUST remain scroll-independent — scrolling a list MUST NOT scroll the pane beside it.

## Non-Goals

- Any change to the compact/phone layout shipped in `814f9fa`.
- Multi-user, sync, or auth work — this stays a single-user local-first app.
- Drag-and-drop, multi-select, or bulk editing.
- Native iPadOS affordances beyond layout: no multi-window scenes, no pointer hover effects API, no keyboard-shortcut menu bar, no Apple Pencil handling.
- A new visual language — this reuses the 002 "refined botanical" tokens as-is.
- Offline/PWA install behavior, service workers, or hosting configuration (`vercel.json` is unchanged).

## Success Criteria

- **SC-101**: On an iPad in landscape, the Home dashboard shows shortfalls, upcoming orders, recent activity, and the week ahead with no vertical scrolling at the default data volume (≤5 shortfall flowers, ≤3 active orders).
- **SC-102**: Reaching Log Purchase or New Order from any screen at expanded width takes exactly one tap.
- **SC-103**: Completing a full loop (start run → check 3 items → stock in → confirm) at expanded width involves zero full-screen navigation transitions.
- **SC-104**: Adjusting a flower's stock at expanded width never obscures that flower's current figures.
- **SC-105**: Every screen renders without horizontal overflow or clipped controls at 768, 834, 1024, 1194, 1366, and 1920 pt widths, in both themes.
- **SC-106**: Every action reachable by swipe at compact width is reachable by pointer at expanded width.
- **SC-107**: A hosted-web URL for a selected order or flower, opened cold in a new tab, restores the same list + detail state.

## Open Questions

1. **Week strip scope** — "Next 7 days" on the dashboard is a new derived view (it reads only existing order due dates, so it introduces no data model change). Keep it in v1, or defer and leave that band empty?
2. **Medium-tier detail** — overlay sheet (specified above) or push the existing route? The sheet is more consistent with expanded, but the route already exists and costs nothing.
3. **Selection persistence** — should the selected order/flower survive a tab switch and app restart, or reset to "nothing selected" each visit?
