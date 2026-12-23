# BloomStock

Order and flower tracking for a small florist, built to run on an iPhone.

**[Open the live app](https://bloom-stock.vercel.app)**. It starts empty, and the orders and
stock you enter are saved only in your own browser.

<p>
  <img src="docs/screenshots/orders.png" width="260" alt="Orders list showing how much of each order's flowers are in hand">
  <img src="docs/screenshots/shopping-list.png" width="260" alt="Shopping list of flowers still short, with the order that needs each one">
  <img src="docs/screenshots/inventory.png" width="260" alt="Inventory showing stems on hand, stems promised to orders and stems free">
</p>

The orders shown are made-up samples.

## Why it exists

BloomStock is being built for a local florist who takes most orders over Instagram, usually a few
days ahead, and buys flowers the day before or the day of. Details get lost between messages, and
it's hard to tell which stems are already promised to someone. BloomStock answers two questions:
what is due next, and what still has to be bought for it?

## What it does

- **Orders:** customer, due date, pickup or delivery, payment status, notes, a reference photo and
  the flowers needed.
- **Stock matching:** flowers on hand go to the earliest due order first. Every change to an order
  or to stock recalculates it.
- **Shopping list:** what is still short, how many stems, and which orders need them.
- **Inventory:** stems on hand, promised and free, with a reason logged for each manual adjustment.
- **Receipts:** a history of flower purchases, with the receipt photo.
- **Search:** find an order by name, phone number or Instagram handle.
- **Installable:** adds to the iPhone Home Screen, with light and dark themes.

## How it's built

TypeScript, React Native and Expo Router, exported as a web app and hosted on Vercel. Using React
Native keeps an App Store version possible later without a rewrite.

| Where | What |
|---|---|
| [app/](app) | Screens and navigation |
| [components/](components) | Shared interface pieces |
| [lib/allocation.ts](lib/allocation.ts) | Stock matching and the shopping list, as pure functions |
| [lib/store.tsx](lib/store.tsx) | App state |
| [lib/storage.ts](lib/storage.ts) | Saving to the device, with versioned migrations |
| [__tests__/](__tests__) | Unit tests |

Features start as written specs, using Spec Kit:

- [Project principles](.specify/memory/constitution.md)
- [App overview](specs/001-app-overview/SPEC.md)
- [UI redesign](specs/002-ui-redesign/spec.md)
- [Flow redesign](specs/003-flow-redesign/spec.md)
- [Receipt photos without AI](specs/005-remove-ai-receipts/spec.md)
- [Target architecture](docs/architecture.md) and [data model](docs/data-model.md), with diagrams
- [CI/CD](docs/ci.md): lint, types and tests, plus secret, code and dependency scanning

## Status

The app works today for one person on one device, because data is stored in the browser. That is
its biggest limit, so the backend comes next.

1. Accounts and a Supabase backend, so data is saved, syncs between devices and still works offline
2. Itemized customer receipts
3. A public order form to link from Instagram
4. Price estimates that the florist reviews before anyone sees them

Smaller changes are in the [backlog](docs/backlog.md).

## Run it locally

You need Node.js. The version is in [.nvmrc](.nvmrc).

```bash
npm ci
npm run web
```

| Command | What it does |
|---|---|
| `npm test` | Unit tests |
| `npm run typecheck` | TypeScript checks |
| `npm run lint` | Lint |
| `npm run build:web` | Production web build into `dist/` |
