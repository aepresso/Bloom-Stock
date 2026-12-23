# BloomStock Data Model (v2 target)

This is the target data model for [constitution v2.0.0](../.specify/memory/constitution.md). Each class
is marked `exists` (unchanged from today's [types/index.ts](../types/index.ts)), `changes` (exists,
but v2 adds or moves fields), or `planned` (new). The v1 field-level rules are in
[specs/001 data-model](../specs/001-app-overview/data-model.md). How these entities move between
systems is in [architecture.md](architecture.md).

This is a draft for the backend spec, not a final schema. Open questions are listed at the end.

```mermaid
classDiagram
    class Profile {
        <<planned>>
        +uuid id
        +string shopName
        +number markupMultiplier
        +datetime createdAt
    }
    class Customer {
        <<planned>>
        +uuid id
        +uuid ownerId
        +string name
        +string instagramHandle
        +string phoneNumber
        +string notes
        +datetime createdAt
        +datetime updatedAt
    }
    class Order {
        <<changes>>
        +uuid id
        +uuid ownerId
        +uuid customerId
        +OrderSource source
        +string externalId
        +date dueDate
        +DeliveryType deliveryType
        +string deliveryAddress
        +number deliveryFee
        +number depositAmount
        +PaymentStatus paymentStatus
        +number quotedPrice
        +number priceOverride
        +string[] referencePhotoPaths
        +string notes
        +OrderStatus status
        +datetime createdAt
        +datetime updatedAt
    }
    class OrderLine {
        <<changes>>
        +LineKind kind
        +string flowerId
        +string description
        +number quantity
        +number fulfilledQuantity
        +number unitCost
        +number unitPrice
    }
    class Flower {
        <<exists>>
        +string id
        +string name
        +string imageUri
        +string category
    }
    class InventoryItem {
        <<changes>>
        +string flowerId
        +uuid ownerId
        +number totalStock
        +number allocatedStock
        +number lastPrice
        +PriceUnit lastPriceUnit
        +number stemsPerBunch
        +number buyLeadDays
        +date lastReceiptDate
        +datetime updatedAt
    }
    class InventoryAdjustment {
        <<exists>>
        +uuid id
        +uuid ownerId
        +string flowerId
        +number delta
        +string reason
        +datetime createdAt
    }
    class StockingReceipt {
        <<changes>>
        +uuid id
        +uuid ownerId
        +datetime submittedAt
        +string imagePath
        +boolean confirmed
    }
    class ParsedReceiptItem {
        <<exists>>
        +string rawText
        +string matchedFlowerId
        +number quantity
        +number price
        +PriceUnit priceUnit
        +number stemsPerBunch
        +boolean confirmed
    }
    class IntakeSubmission {
        <<planned>>
        +uuid id
        +uuid ownerId
        +string customerName
        +string instagramHandle
        +string phoneNumber
        +date dueDate
        +number budget
        +DeliveryType deliveryType
        +string deliveryAddress
        +string[] photoPaths
        +string notes
        +IntakeStatus status
        +uuid orderId
        +datetime createdAt
    }
    class AiEstimate {
        <<planned>>
        +uuid id
        +uuid ownerId
        +uuid intakeId
        +uuid orderId
        +json suggestedLines
        +number suggestedPrice
        +number finalPrice
        +string model
        +datetime createdAt
    }
    class LineKind {
        <<enumeration>>
        stem
        addon
    }
    class OrderSource {
        <<enumeration>>
        app
        form
        salesforce
    }
    class IntakeStatus {
        <<enumeration>>
        pending
        accepted
        rejected
    }

    Profile "1" --> "*" Customer : owns
    Profile "1" --> "*" Order : owns
    Profile "1" --> "*" InventoryItem : owns
    Profile "1" --> "*" IntakeSubmission : receives
    Profile "1" --> "*" StockingReceipt : owns
    Customer "1" --> "*" Order : places
    Order "1" *-- "1..*" OrderLine : contains
    OrderLine "*" --> "0..1" Flower : stem of
    OrderLine ..> LineKind
    Order ..> OrderSource
    InventoryItem "*" --> "1" Flower : stock of
    InventoryAdjustment "*" --> "1" Flower : adjusts
    StockingReceipt "1" *-- "*" ParsedReceiptItem : contains
    IntakeSubmission "0..1" --> "0..1" Order : accepted as
    IntakeSubmission ..> IntakeStatus
    AiEstimate "*" --> "0..1" IntakeSubmission : estimates
    AiEstimate "*" --> "0..1" Order : finalized in
```

## What changes from v1

| Class | Status | Change | Today |
|---|---|---|---|
| Profile | planned | One row per signed-in florist; its `id` is the Supabase Auth user id and becomes every record's `ownerId` (Constitution II). `markupMultiplier` defaults to 2 | `DEFAULT_OWNER_ID` in [types/index.ts](../types/index.ts) |
| Customer | planned | Customer details move out of Order so repeat customers have a history (R10) | `customerName`, `instagramHandle`, `phoneNumber` on Order |
| Order | changes | Adds `customerId`, `source`, `externalId` (Salesforce id), delivery address and fee, deposit, quoted price and override, several photos, `updatedAt` | `Order` in [types/index.ts](../types/index.ts) |
| OrderLine | changes | Replaces `OrderFlower`. `kind` is `stem` or `addon`; add-on lines use `description` and skip allocation. Costs and prices are stored per line | `OrderFlower` in [types/index.ts](../types/index.ts), allocated by [allocation.ts](../lib/allocation.ts) |
| InventoryItem | changes | Adds `stemsPerBunch` (turns a bunch price into a stem cost) and `buyLeadDays` (lilies are bought days early) for the shopping list | [useInventory.ts](../hooks/useInventory.ts), [shopping list tab](<../app/(tabs)/shopping-list.tsx>) |
| StockingReceipt | changes | `imageUri` becomes a Supabase Storage path | [useReceipts.ts](../hooks/useReceipts.ts) |
| ParsedReceiptItem | exists | Gains an optional per-line `stemsPerBunch` override | [stock-in.tsx](../app/stock-in.tsx), [receipts.ts](../lib/receipts.ts) |
| IntakeSubmission | planned | The pending inbox for order-form orders. Never touches inventory until accepted (Constitution IV) | none |
| AiEstimate | planned | Stores the AI's draft next to her final price to measure accuracy | none |
| Flower | exists | Static catalog, not persisted | [data/flowers.ts](../data/flowers.ts) |
| InventoryAdjustment | exists | Unchanged | [types/index.ts](../types/index.ts) |

How a price moves from a receipt to a flower (rules in [receipts.ts](../lib/receipts.ts), decided in the
[flower prices spec](../specs/007-flower-prices/spec.md)):

- `quantity` is always stems, even when `price` is per bunch. A price never changes stock.
- `lastPrice`, `lastPriceUnit` and `lastReceiptDate` change together, and only when a price was entered.
- Prices are never converted between stems and bunches.

`DraftOrder` stays a device-only autosave and is not synced, so it is left out of the diagram.

## Salesforce mapping (optional integration)

| BloomStock | Salesforce |
|---|---|
| Customer | Contact (with Account) |
| IntakeSubmission | Lead |
| Order | Opportunity; deposit paid = Closed Won |
| OrderLine | OpportunityLineItem / QuoteLineItem |
| Flower | Product2 with a PricebookEntry |
| `quotedPrice` | Quote total |

## Open questions

- **Bunch size:** is `stemsPerBunch` fixed per flower, or does it vary by supplier? Until this is
  answered, stem cost (and therefore every price) is unreliable for flowers bought by the bunch.
- **Flower catalog:** stays static in [data/flowers.ts](../data/flowers.ts) for now. Multiple shops
  may need a per-owner catalog later.
- **Add-ons:** out of scope for v1. The `addon` line kind is in place so they can be added without a
  migration.
- **Sync conflict rule:** must be defined in the backend spec (Constitution IV).
