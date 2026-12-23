# Research: Sliding Screens and Lively Tabs

Decisions for the [plan](plan.md). "Tested" means tried on 2026-12-23 in a throwaway copy of the app,
in desktop Chrome at iPhone and iPad size. None of it has been tried on a real iPhone.

## 1. How screens slide

**Decision**: On the web, use Expo Router's `js-stack` for the root navigator. Native builds keep the
stack in use today.

**Why**: The current stack doesn't animate on the web. It removes a screen the moment she leaves, so
there is nothing left to slide out. The animated one keeps both screens until the movement ends. It is
already installed and adds about 0.06 MB before compression.

**Tested**: With the processor slowed six times, opening and leaving Settings and an order ran at
about 60 frames a second, with no frame over 20 ms. A slide set to 280 ms settled 335 ms after the
tap. Going back in the middle of a slide worked.

**Turned down**:

- The browser's View Transitions feature. It works on snapshots of the page and would have to be
  wrapped around every way of opening or leaving a screen.
- Page animations in CSS. They can slide a screen in but not out, because it is already gone.
- Writing our own stack. It would repeat what the library does.

**Two corrections it needs**, both found in testing:

- On phone-sized pages it lets a screen grow taller than the display, which pushes the tab bar out of
  view. The screen style must fix the height (`flex: 1`, `minHeight: 0`, hidden overflow).
- A screen waiting off to the right makes the page wider for a moment. The browser zooms out, and the
  stack stores the wrong height, which leaves the tab bar one screen too low after going back.
  Clipping the stack in a container with hidden overflow prevents it.

## 2. Timing

**Decision**: 260 ms for a slide and 100 ms for a fade, both easing out.

**Why**: The stack waits about 50 ms before moving. At 280 and 120 ms, the tested totals were 335 and
144 ms, close to the limits of 350 and 150 in the spec. Slightly shorter times leave some room.

## 3. The phone's own back swipe

**Decision**: When the browser reports a back it started itself, skip the slide unless it says it
didn't animate.

**Why**: Safari animates the swipe, so sliding again would play it twice. Safari on iOS 18 and later
[reports this](https://caniuse.com/mdn-api_popstateevent_hasuavisualtransition). Older versions say
nothing, so silence counts as "already animated".

**Tested**: By faking all three answers. The screen didn't slide for "yes" or for no answer, and did
for "no". The app's own back button still slid in each case tried.

**Still to check**: that a real iPhone reports the swipe as expected in the installed app.

## 4. Telling an older phone

**Decision**: Compare the screen's size and pixel ratio with a short list of iPhone screens that were
never used on a model from 2022 or later.

| Screen | Pixel ratio | Models |
|---|---|---|
| 320 × 568 | 2 | iPhone 5, 5s, SE (1st) |
| 375 × 812 | 3 | X, XS, 11 Pro, 12 mini, 13 mini |
| 414 × 736 | 3 | 6s Plus, 7 Plus, 8 Plus |
| 414 × 896 | 2 | XR, 11 |
| 414 × 896 | 3 | XS Max, 11 Pro Max |

**Why**: An iPhone gives a web app no model name. These sizes can't be told apart from newer phones,
so they start with full motion:

- 375 × 667: 6s, 7, 8 and SE (2nd), but also the 2022 SE
- 390 × 844: 12 and 13, but also the 14 and 16e
- 428 × 926: 12 and 13 Pro Max, but also the 14 Plus

**Sources**: sizes from [Screen Size Checker](https://screensizechecker.com/devices/iphone-viewport-sizes)
and [YesViz](https://yesviz.com/iphones.php). They disagree on the 12 and 13 mini (375 or 360 wide),
which are older phones either way. Release years are from general knowledge, not those pages.

**Limits**: The Display Zoom setting changes the reported size, so a newer phone may get the fade.
Android phones and iPads aren't on the list and rely on the choppiness check.

## 5. Noticing choppy slides

**Decision**: Time the frames during each slide, leaving out the first. A slide is choppy if three or
more frames take over 50 ms. After three choppy slides in a row, reduce motion and remember it.

**Why**: One slow moment shouldn't change anything, so it takes three in a row. The 50 ms line matters
because an iPhone in Low Power Mode
[draws at 30 frames a second on purpose](https://bugs.webkit.org/show_bug.cgi?id=215745). That is
33 ms a frame, steady, and shouldn't count as choppy.

**Tested**: The stack reports when each slide starts and ends. The limits themselves are a starting
point and may need adjusting on real phones.

## 6. Tab press

**Decision**: On touch, shrink the label to 88% in 60 ms. On release, spring back in 260 ms with a
slight overshoot. Use a Reanimated transition, and turn off the default 50 ms press delay. With
reduced motion, change the shade instead.

**Why**: The browser runs this kind of transition apart from the app's own work, so the tab should
spring back even while the next screen loads. Only the label changes size, so the bar can't shift.

**Tested**: With the processor slowed four times, the label was moving 24 to 30 ms after the touch.
It overshot to 102% and settled at its normal size, and the tab opened.

## 7. Double taps

**Decision**: Open child screens through one function that ignores another open within 400 ms.

**Why**: Today, two quick taps on an order open it twice, and she has to go back twice. A slide makes
this easier to hit, because the list is still showing. Expo Router's `navigate` stopped a repeat of the
same order, but tapping a second order 110 ms later still opened both.

## 8. Lists inside tabs can't scroll today

**Finding**: On the live site, before the fix below, a list longer than the screen inside a tab doesn't
scroll. With 20 active orders on an iPhone-sized screen, the later ones can't be reached. Past orders
scrolls, because it isn't inside a tab.

**Cause**: Expo Router's tab container is set never to shrink, so the list grows to its full length
and the page cuts it off.

**Fix**: Let it shrink, with `flexShrink: 1` on both `TabSlot`s in
[the tab layout](<../../app/(tabs)/_layout.tsx>). With that and the corrections in section 1, all four
tabs scrolled at iPhone and iPad size, and Orders kept its position after opening an order.

## 9. The shopping run

**Decision**: Slide it inside the Shopping tab. Don't make it a separate screen.

**Why**: Today she can leave a run to check an order and come back with her ticks still there. As a
separate screen it would cover the tabs, and leaving would lose the ticks.
