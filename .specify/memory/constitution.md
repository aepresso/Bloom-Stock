<!-- SYNC IMPACT REPORT
Version change: 1.0.0 → 2.0.0 (MAJOR)
Rationale: Principle IV is redefined. The device is no longer the source of truth and the
"no backend" constraint is removed, to support external order intake (web order form),
multi-device use, per-user accounts, and an optional Salesforce integration.

Modified principles:
- I. Type Safety First: boundary list extended (backend responses, form submissions, push payloads)
- II. Multi-User Ready → II. Multi-User Enforced: ownerId is now the authenticated user id;
  row-level security required
- III. Responsive Design by Default: target restated as iPhone/iPad Home Screen PWA
- IV. Local-First Storage with Audit Trail → IV. Server Source of Truth, Offline-Capable Client
  (redefined)
- V. API Contract Clarity: widened from Claude receipt parsing to every external contract;
  "AI suggests, florist confirms" rule added; provider corrected to OpenRouter

Added principles:
- VI. Secrets Stay Server-Side
- VII. Platform Adapters

Added sections: none (Technology Stack & Constraints, Development Workflow and Governance updated)
Removed sections: none
Removed stack items: "iOS only for v1", "AsyncStorage for persistence" as source of truth,
"Vision framework for on-device OCR" (no longer matched the code)

Templates:
- ✅ .specify/templates/plan-template.md: no change needed (Constitution Check gates are derived
  from this file at plan time)
- ✅ .specify/templates/spec-template.md: no change needed
- ✅ .specify/templates/tasks-template.md: test note updated; tests are mandatory where this
  constitution requires them
- ✅ .specify/templates/constitution-template.md: untouched (template)
- ⚠ specs/001-app-overview/{plan.md,research.md,data-model.md,tasks.md,contracts/}: written
  against v1.0.0 local-first storage; review before reuse
- ⚠ specs/002-ui-redesign: review for storage assumptions
- ⚠ lib/storage.ts, lib/allocation.ts: comments cite old Principle IV
- ⚠ lib/claude.ts, app.config.ts, .env.example: OpenRouter key is shipped in the client bundle
  (EXPO_PUBLIC_*), which violates new Principle VI

Follow-up TODOs:
- Move the OpenRouter call behind a server function and rotate the key (Principle VI)
- Write a feature spec for the backend + auth migration (Principles II, IV)
-->

# BloomStock Constitution

## Core Principles

### I. Type Safety First
Every piece of shared data (types, API contracts, state shapes, database rows) MUST be defined in
TypeScript. No `any` types in non-legacy code. Runtime validation at every system boundary is
non-negotiable. Boundaries include: backend/database responses, public order-form submissions,
AI model responses, push notification payloads, local cache deserialization, and any third-party
integration payload (e.g. Salesforce). This keeps the codebase navigable as it grows.

### II. Multi-User Enforced
Every persisted record MUST carry an `ownerId` equal to the authenticated user's id. No hardcoded
user state at the top level and no shared default owner in new code. Every table MUST have
row-level security so the database itself prevents one user from reading or writing another
user's rows; client-side filtering alone does not satisfy this principle. v1 serves one florist,
but access isolation is enforced from day one so that adding shops is an onboarding change, not a
data migration.

### III. Responsive Design by Default
Layouts MUST function identically on iPhone and iPad, running as a Home Screen PWA. Use responsive
grid breakpoints (2-col iPhone, 3-col iPad) and test both form factors before shipping.
Screen-specific logic is acceptable only for true platform differences (Safe Area handling,
keyboard interactions). Layouts MUST NOT depend on browser-only behavior, so a native build stays
possible (see Principle VII).

### IV. Server Source of Truth, Offline-Capable Client
The backend database is the source of truth for all persisted data. The device keeps a local
cache so the app stays readable and usable offline; local changes sync to the backend when the app
is online. Rules:
- Every write carries `createdAt` and `updatedAt` timestamps.
- Any feature that introduces or changes sync MUST state its conflict rule explicitly in its spec.
  A sync failure MUST be visible to the user; a local change MUST NOT be discarded without the
  user seeing it.
- Externally submitted orders (order form, integrations) land in a pending inbox on the backend.
  They MUST NOT change inventory until the florist accepts them in the app.
- Schema changes go through versioned database migrations; the local cache carries its own schema
  version. Migrations MUST be reversible where possible.

Rationale: device-only storage cannot receive external orders, cannot sync between her iPhone and
iPad, and is erased when Safari clears site storage.

### V. API Contract Clarity
Every external contract MUST be defined in code with typed requests and responses: AI model calls
(receipt parsing, order estimates), the public order-form endpoint, push notifications, and any
CRM integration. Error handling MUST distinguish transport errors (network, rate limits, non-2xx)
from content errors (malformed or unparseable response, ambiguous flower names). Prompts are
stored as documented constants in one module per integration, not scattered strings.

AI output is a suggestion: an AI-produced stem list, price, or receipt parse MUST be confirmed by
the florist before it changes inventory, an order, or a price shown to a customer.

Integrations such as Salesforce are optional peers: the app MUST be fully usable with no CRM
connected, and no core flow may require one.

### VI. Secrets Stay Server-Side
API keys and service credentials MUST NOT be shipped in the client bundle (no secrets in
`EXPO_PUBLIC_*` variables). Calls that need a secret (AI models, CRM, push sending) go through
server functions. Public endpoints (order form, AI estimate) MUST be rate limited and validate
input before any paid API is called. The client holds only the user's session and public
configuration.

### VII. Platform Adapters
Device capabilities (local storage, notifications, camera/photo picking, file access) MUST be
accessed through adapter modules using Expo platform files (`*.web.ts` / `*.native.ts`). Shared
code MUST NOT call browser-only APIs (`window`, `localStorage`, service workers) directly.
v1 implements the web adapters; native adapters MAY be stubs, and a stub MUST throw a clear
"not implemented" error rather than silently doing nothing. This keeps an App Store build a
configuration change rather than a rewrite.

## Technology Stack & Constraints

**Language & Typing**: TypeScript (strict mode). No JavaScript outside of tooling.
**Runtime**: React Native via Expo, shipped as an installable PWA for iPhone and iPad. Native iOS
via EAS is deferred, not abandoned (Principle VII).
**Hosting**: Vercel for the PWA, the public order form, and server functions.
**Backend**: Supabase: Postgres (source of truth), Auth (passwordless email link or one-time code),
Storage (reference photos and receipt images), row-level security on every table.
**State Management**: React Context + `useReducer` for app state, backed by the local cache and
backend sync.
**UI Components**: React Native built-ins + Expo components. Third-party UI libs require team
consensus.
**External APIs**: A Claude model via OpenRouter for receipt parsing and order estimates, called
only from server functions. The model ID is defined in code, not here.
**Integrations (optional)**: Salesforce (Developer Edition org) reading from and writing to the
backend. Never a dependency of the app (Principle V).
**Testing**: Jest for unit tests. React Native Testing Library for component tests. Backend
access rules and server functions are tested automatically against a local or test database.

## Development Workflow

**Feature Branches**: Create feature branches from `main` following `feat/feature-name` naming.
**Code Review**: All PRs require review before merge. Linting and type checking must pass.
**Testing Gates**: Automated tests are required for: data models, allocation logic, sync and
conflict handling, row-level security (a test MUST show user A cannot read or write user B's
rows), and every server function and public endpoint. Manual testing of UI-only changes remains
acceptable.
**Commit Hygiene**: Descriptive commit messages. Squash multi-commit PRs into logical chunks before
merge.
**Documentation**: Types are self-documenting. Complex business logic (allocation, sync, pricing,
receipt parsing) requires inline comments explaining the *why*, not the *what*.

## Governance

All decisions regarding scope, architecture, and quality standards defer to this constitution.
Amendments require explicit justification and a Sync Impact Report listing affected templates and
specs. Every plan's Constitution Check MUST pass, or record a justified violation in its
Complexity Tracking section, before implementation starts.

Version increments follow semantic rules:
- **MAJOR**: Backward-incompatible governance changes or principle removals or redefinitions.
- **MINOR**: New principle, new section, or materially expanded guidance.
- **PATCH**: Clarifications, wording, typo fixes, non-semantic refinements.

**Version**: 2.0.0 | **Ratified**: 2026-06-20 | **Last Amended**: 2026-12-18
