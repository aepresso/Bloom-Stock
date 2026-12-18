# BloomStock Architecture (v2 target)

This is the target architecture from [constitution v2.0.0](../.specify/memory/constitution.md).
Most of it is **not built yet**. Dashed boxes are planned; solid boxes exist in the code today.
The entities these components store are in [data-model.md](data-model.md).

## Components

```mermaid
flowchart LR
    Customer(["Customer"])
    Florist(["Florist"])

    subgraph Client["Florist app: Expo PWA on iPhone and iPad"]
        Screens["Screens: orders, inventory, stock, shopping list, archive"]
        Store["App state + allocation"]
        Cache["Local cache"]
        Adapters["Platform adapters: storage, notifications, camera"]
        Sync["Sync engine"]
    end

    subgraph Public["Public web"]
        OrderForm["Order form, linked from Instagram bio"]
    end

    subgraph Vercel["Vercel server functions"]
        IntakeFn["Intake endpoint: validate, rate limit"]
        AiFn["AI functions: receipt parse, order estimate"]
        PushFn["Push sender"]
    end

    subgraph Supabase["Supabase"]
        Auth["Auth: email link or code"]
        DB[("Postgres with row-level security")]
        Files[("Storage: reference photos, receipts")]
    end

    OpenRouter["OpenRouter: Claude model"]
    Salesforce["Salesforce Developer org (optional)"]

    Florist --> Screens
    Screens --> Store
    Store --> Cache
    Cache --> Adapters
    Store --> Sync
    Sync <--> DB
    Screens --> Auth
    Screens --> AiFn
    Customer --> OrderForm
    OrderForm --> IntakeFn
    IntakeFn --> DB
    IntakeFn --> Files
    IntakeFn --> PushFn
    PushFn --> Screens
    AiFn --> OpenRouter
    Salesforce <-.-> DB

    classDef planned stroke-dasharray: 5 5
    class Cache,Adapters,Sync,OrderForm,IntakeFn,AiFn,PushFn,Auth,DB,Files,Salesforce planned
```

| Box | Status | Spec / rule | Code |
|---|---|---|---|
| Screens | exists | [001 plan](../specs/001-app-overview/plan.md), [002 UI redesign](../specs/002-ui-redesign/spec.md) | [orders](<../app/(tabs)/orders.tsx>), [inventory](<../app/(tabs)/inventory.tsx>), [stock](<../app/(tabs)/stock.tsx>), [shopping list](<../app/(tabs)/shopping-list.tsx>), [archive](<../app/(tabs)/archive.tsx>), [new order](../app/order/new.tsx), [order detail](<../app/order/[id].tsx>) |
| App state + allocation | exists | [001 data model](../specs/001-app-overview/data-model.md) | [store.tsx](../lib/store.tsx), [allocation.ts](../lib/allocation.ts), [hooks/useOrders.ts](../hooks/useOrders.ts), [hooks/useInventory.ts](../hooks/useInventory.ts) |
| Local cache | planned: today this is the only storage | Constitution IV | [storage.ts](../lib/storage.ts) (current AsyncStorage layer) |
| Platform adapters | planned | Constitution VII | none yet |
| Sync engine | planned | Constitution IV (conflict rule required in its spec) | none yet |
| Order form | planned | Constitution I, IV, VI | none yet |
| Intake endpoint | planned | Constitution I, IV, VI | none yet |
| AI functions | planned: today the call runs in the browser | Constitution V, VI; [receipt contract](../specs/001-app-overview/contracts/claude-receipt-parsing.md) | [claude.ts](../lib/claude.ts) (moves server-side) |
| Push sender | planned | Constitution V, VI | none yet |
| Auth, Postgres, Storage | planned | Constitution II, IV | none yet |
| OpenRouter | exists | Constitution V | [claude.ts](../lib/claude.ts) |
| Salesforce | planned, optional | Constitution V | none yet |

## Order intake flow

How an order gets from a customer to allocated stems. Every step is planned.

```mermaid
sequenceDiagram
    actor Customer
    participant Form as Order form
    participant Intake as Intake endpoint
    participant DB as Supabase
    participant App as Florist app
    participant AI as AI estimate function
    actor Florist

    Customer->>Form: Date, budget, photos, pickup or delivery, contact
    Form->>Intake: Submit
    Intake->>Intake: Validate input and rate limit
    Intake->>DB: Insert intake submission (status pending)
    Intake-->>App: Push notification
    Florist->>App: Open the pending submission
    App->>AI: Request estimate from photos
    AI-->>App: Draft stem list and price (a suggestion)
    Florist->>App: Adjust stems and price, then confirm
    App->>DB: Save AI draft next to the final price
    Florist->>Customer: Send price and deposit request (outside the app)
    alt Deposit paid
        Florist->>App: Accept and mark deposit paid
        App->>DB: Create order, mark submission accepted
        App->>App: Allocate stems from inventory
    else Customer declines
        Florist->>App: Reject
        App->>DB: Mark submission rejected
    end
```

| Step | Rule it enforces |
|---|---|
| Validate and rate limit | Constitution I and VI: public input is untrusted and must not reach a paid API unchecked |
| Insert as pending | Constitution IV: external orders never touch inventory until accepted |
| AI draft, florist confirms | Constitution V: AI output is a suggestion |
| Save AI draft next to final price | Tracks estimate accuracy before any customer-facing estimate ships ([AiEstimate](data-model.md)) |
| Allocate after deposit | Deposit paid is the commitment point (Salesforce Closed Won) |

Related: [data model](data-model.md), [CI/CD](ci.md),
[constitution](../.specify/memory/constitution.md), [types/index.ts](../types/index.ts).
