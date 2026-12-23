# Quickstart: Checking Sliding Screens and Lively Tabs

Part of the [plan](plan.md). The requirements are in the [spec](spec.md).

## Automated

```bash
npm run typecheck && npm run lint && npm test && npm run build:web
```

## In a browser

At iPhone size (390 × 844) and iPad size (820 × 1180), in light and dark, with 20 or more orders.

| # | Do this | Expect |
|---|---|---|
| 1 | Open and leave Settings, past orders, an order, a new order and stocking in | Slides in from the right and back out, within 0.35 seconds |
| 2 | Scroll Orders, open an order, go back | Same scroll position, and the tab bar in the same place |
| 3 | Go back in the middle of a slide | Back on the tab, nothing stuck |
| 4 | Tap an order twice quickly, then two different orders quickly | One screen opens, and one back returns |
| 5 | Start and end a shopping run, and switch tabs in the middle of it | It slides, and the ticks are still there |
| 6 | Press each tab and the + button | Reacts on touch and springs back. The bar doesn't shift. |
| 7 | Press a tab, slide off it, let go | Springs back, and the screen doesn't change |
| 8 | Press tabs quickly, 20 times | Ends on the last one pressed |
| 9 | Turn on reduce motion and repeat 1, 5 and 6, then the new order steps, the shake, the + menu and the panels | Fades and shade changes only |
| 10 | Set the screen to 414 × 896 at pixel ratio 2 | Fades, no slides |
| 11 | Slow the page until three slides in a row are choppy, then reload | Changes to fades, and stays that way |
| 12 | Open an order from its link | Appears without sliding |

## On a real iPhone, from the Home Screen

| # | Do this | Expect |
|---|---|---|
| A | Open and leave 20 screens | No visible stutter |
| B | Swipe back from the left edge | One movement, not two |
| C | Repeat A in Low Power Mode | Still slides, and doesn't change to fades |

Row C matters because Low Power Mode halves the frame rate on purpose.
