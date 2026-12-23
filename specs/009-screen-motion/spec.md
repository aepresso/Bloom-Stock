# Feature Specification: Sliding Screens and Lively Tabs

**Feature Branch**: `009-screen-motion`
**Created**: 2026-12-23
**Status**: Planned, not built
**Input**: "Add sliding animations when moving between child views in each tab, so the settings page should slide. Keep it friendly to people with old phones: if their phone is older than, say, 2022, reduce animations. I also want a slight animation when pressing the bottom tabs. It needs to be reflexive so the app feels lively."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Screens slide in and out (Priority: P1)

When the florist opens something from a tab, such as Settings or an order, the new screen slides in
from the right. When she goes back, it slides away to the right and the tab is where she left it.

**Why this priority**: Screens currently swap in an instant, so it isn't clear whether she went
deeper or where back will take her.

**Independent Test**: Open and leave each child screen and watch which way it moves.

**Acceptance Scenarios**:

1. **Given** Today, **When** she taps the gear, **Then** Settings slides in from the right.
2. **Given** Settings, **When** she goes back, **Then** it slides out to the right and Today is
   underneath, at the same scroll position.
3. **Given** past orders, opened from Orders, **When** she opens one, **Then** it slides over past
   orders, and going back returns to past orders.
4. **Given** a screen that is still sliding, **When** she goes back, **Then** the app goes back and
   doesn't get stuck between screens.

---

### User Story 2 - Tabs respond to a press (Priority: P1)

The moment her finger touches a tab, the tab reacts with a small movement.

**Why this priority**: She uses the tabs more than anything else, and today a press shows nothing
until the screen changes.

**Independent Test**: Press each tab, then press several quickly in a row.

**Acceptance Scenarios**:

1. **Given** any tab, **When** her finger touches it, **Then** it reacts at once, before she lifts
   her finger.
2. **Given** a pressed tab, **When** she lets go, **Then** it springs back, and the marker shows the
   new tab.
3. **Given** a pressed tab, **When** she slides her finger off it, **Then** it springs back and the
   screen doesn't change.
4. **Given** several quick presses, **When** she stops, **Then** the last tab she pressed is open.

---

### User Story 3 - Easy on older phones (Priority: P1)

On an older phone, or for someone who has asked their phone for less motion, screens appear with a
quick fade and don't slide.

**Why this priority**: A stuttering slide makes the app feel slower than no slide at all, and
movement makes some people feel sick.

**Independent Test**: Open Settings on a phone from before 2022, on a newer phone, and on a newer
phone with its reduce motion setting on.

**Acceptance Scenarios**:

1. **Given** a phone the app can tell is from before 2022, **When** she opens a screen, **Then** it
   fades in quickly and nothing slides.
2. **Given** any phone with its reduce motion setting on, **When** she opens a screen, **Then** the
   same quick fade is used.
3. **Given** a phone whose age the app can't tell, **When** slides turn out to be choppy, **Then** the
   app switches to the quick fade by itself.
4. **Given** reduced motion for any reason, **When** she presses a tab, **Then** it still reacts at
   once, with a change of shade and no movement.

### Edge Cases

- Two quick taps on the same row: only one screen opens.
- Going back with the phone's own swipe, which has its own movement: the screen doesn't slide twice.
- A screen opened directly from a link, or reloaded: it appears without sliding.
- Reduce motion turned on while the app is open: the next movement follows it.
- One slow moment, such as the first screen after opening the app: not enough by itself to switch to
  reduced motion.
- Dark mode: no white flash behind a moving screen.
- An unsaved order or stock entry: leaving still asks or saves a draft exactly as it does today.
- iPad: the same rules apply, and the sidebar links react to a press like the tabs do.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-901**: Settings, past orders, an order, a new order and stocking in MUST slide in from the
  right when opened, and out to the right when she leaves, from whichever tab they were opened.
- **FR-902**: Starting and ending a shopping run MUST move the same way, since it replaces the
  Shopping screen.
- **FR-903**: Switching between tabs MUST NOT slide the screen. The tab itself reacts.
- **FR-904**: Movement MUST NOT delay her: the app MUST accept a back action or a tab press while a
  screen is still moving.
- **FR-905**: Going back MUST return to the same scroll position, search text and open rows.
- **FR-906**: Each tab, and the + button, MUST react on touch and spring back on release.
- **FR-907**: The reaction MUST be slight. It MUST NOT move the other tabs or change the bar's size.
- **FR-908**: The app MUST use reduced motion when any of these is true: the phone's reduce motion
  setting is on, the phone can be recognized as made before 2022, or its slides are repeatedly choppy.
- **FR-909**: Reduced motion MUST replace slides with a quick fade and replace tab movement with a
  change of shade. It MUST also apply to the movements the app already has: the new order steps, the
  shake on a missing field, the + menu and the panels that rise from the bottom.
- **FR-910**: When the phone's age can't be told, the app MUST start with full motion and rely on the
  choppiness check.
- **FR-911**: The choice to reduce motion because of choppiness MUST be remembered on that phone.
- **FR-912**: What the app learns about the phone MUST stay on the phone.
- **FR-913**: Every task MUST stay possible, in the same number of taps, with full or reduced motion.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-901**: A screen finishes sliding within 0.35 seconds, or fading within 0.15 seconds. Panels that
  rise from the bottom keep today's 0.25 seconds.
- **SC-902**: A tab visibly reacts within 0.1 seconds of being touched, in 20 out of 20 presses.
- **SC-903**: On her own phone, 20 screens opened in a row show no visible stutter.
- **SC-904**: With reduced motion, nothing on any screen slides, springs or shakes.
- **SC-905**: Twenty fast presses across the tabs always end on the last tab pressed.
- **SC-906**: Asked to compare, the project owner and the florist both say it feels livelier and no
  slower than before.

## Assumptions

- "Older than 2022" is a guide to which phones might struggle, not an exact line.
- An iPhone doesn't tell a web app its model or year. The app can only see things like its screen
  size. Some sizes were only used before 2022, but the iPhone 12, 13 and 14 share one. Those phones
  start with full motion, and the choppiness check covers them.
- Guessing wrong is harmless: a newer phone would get a quick fade in place of a slide.
- Every child screen moves in one direction. Panels that rise from the bottom keep doing so.
- A switch for motion in Settings isn't needed yet, because the phone's own setting already covers
  anyone who wants less.

## Out of scope

- Sliding between tabs, and dragging a screen away with a finger.
- Redoing the flower picker's movement, which has its own entry in the
  [backlog](../../docs/backlog.md).
- Vibration on a press.

## Related files

- Code this will change: [app frame](../../app/_layout.tsx), [tabs](<../../app/(tabs)/_layout.tsx>),
  [order screens](../../app/order/_layout.tsx), [new order](../../app/order/new.tsx),
  [shopping list](<../../app/(tabs)/shopping-list.tsx>), [inventory](<../../app/(tabs)/inventory.tsx>),
  [stock in](../../app/stock-in.tsx), [flower picker](../../components/FlowerPickerGrid.tsx),
  [device storage](../../lib/storage.ts)
- Screens that will slide: [settings](../../app/settings.tsx), [past orders](../../app/archive.tsx),
  [order](<../../app/order/[id].tsx>)
- Related specs: [flow redesign](../003-flow-redesign/spec.md), [UI redesign](../002-ui-redesign/spec.md)
- Related docs: [backlog](../../docs/backlog.md), [constitution](../../.specify/memory/constitution.md)
- Plan: [plan](plan.md), [research](research.md), [data model](data-model.md),
  [quickstart](quickstart.md)
- Quality check: [requirements checklist](checklists/requirements.md)
