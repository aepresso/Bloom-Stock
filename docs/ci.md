# CI/CD

How BloomStock checks and ships changes. The security workflows are adapted from the CS4612
secure pipeline; the rules they enforce come from the
[constitution](../.specify/memory/constitution.md). The system they deploy is described in
[architecture.md](architecture.md).

```mermaid
flowchart LR
    PR["Pull request"] --> Checks["GitHub Actions checks"]
    PR --> Preview["Vercel preview deploy"]
    Checks --> Merge{"All required checks green?"}
    Merge -->|yes| Main["Merge to main"]
    Main --> Prod["Vercel production deploy"]
    Main --> Migrate["Supabase migrations (Phase 2)"]

    classDef planned stroke-dasharray: 5 5
    class Migrate planned
```

| Box | Where |
|---|---|
| GitHub Actions checks | [ci.yml](../.github/workflows/ci.yml), [docs.yml](../.github/workflows/docs.yml), [gitleaks.yml](../.github/workflows/gitleaks.yml), [codeql.yml](../.github/workflows/codeql.yml), [trivy.yml](../.github/workflows/trivy.yml) |
| Vercel preview and production deploys | Vercel's GitHub integration, configured by [vercel.json](../vercel.json) |
| Supabase migrations | Planned with the backend spec (Phase 2) |

## Checks

| Workflow | Job | What fails it | Status today |
|---|---|---|---|
| [ci.yml](../.github/workflows/ci.yml) | Lint, typecheck, test | Lint errors, type errors, a failing Jest test | ✅ passing locally |
| [ci.yml](../.github/workflows/ci.yml) | No secrets in client bundle | A secret-named `EXPO_PUBLIC_*` variable, or a key format in the web build ([script](../scripts/check-client-secrets.mjs)) | ✅ passes since the AI receipt reader and its key were removed |
| [docs.yml](../.github/workflows/docs.yml) | Links and diagrams | A relative link to a missing file ([script](../scripts/check-doc-links.mjs)), or a Mermaid diagram that doesn't render | ✅ passing locally |
| [gitleaks.yml](../.github/workflows/gitleaks.yml) | Gitleaks | A secret anywhere in the git history | Unknown until the first run |
| [codeql.yml](../.github/workflows/codeql.yml) | CodeQL | Code-scanning alerts, shown in the Security tab | Unknown until the first run |
| [trivy.yml](../.github/workflows/trivy.yml) | Dependency scan | A HIGH or CRITICAL vulnerability with a fix available | ✅ expected to pass since the December 2026 updates, see [Pinned fixes](#pinned-fixes) |

Make a check **required** in branch protection only once it passes on `main`.

### Pinned fixes

Some fixed versions aren't picked up by Expo yet, so `overrides` in [package.json](../package.json)
sets them. Remove each one when Expo catches up.

| Package | Why |
|---|---|
| `metro`, `metro-config`, `metro-core` | One patched bundler version, which no longer uses the vulnerable `image-size` |
| `plist` | Fixed version. Only used when generating native iOS files |
| `decode-uri-component` | Fixed version, loaded through a [small adapter](../vendor/decode-uri-component/index.js) because Expo Router expects its older format |

[Dependabot](../.github/dependabot.yml) opens weekly grouped update PRs for packages that Expo doesn't
manage. It skips Expo, React, React Native, Jest, TypeScript and the other packages whose versions Expo
sets. Update those together with `npx expo install --fix`, and compare first with
`npx expo install --check`. ESLint stays on version 9 until Expo's lint setup supports 10. The skip
rules only cover routine updates. Dependabot's separate security updates are turned off in the repository
settings, so [Trivy](../.github/workflows/trivy.yml) is what reports vulnerable packages, on every PR and
once a week.

## Workflow rules

Every workflow follows the hardening from the CS4612 secure pipeline:

- `permissions: {}` at the top, with each job granted only what it needs
- third-party actions pinned to a commit SHA, with the version in a comment
- `persist-credentials: false` on checkout
- deploy secrets (Phase 2) live only in a protected `production` environment, never in pull
  request jobs

## Run the checks locally

```bash
npm run lint && npm run typecheck && npm test
npm run check:docs
npm run check:secrets
```

Diagram rendering uses the Mermaid CLI: `mmdc -i <file>.md -o /tmp/mmdc-check.md`.

## Node version

CI uses the version in [.nvmrc](../.nvmrc), the same one used for local development.

## Later phases

- **Phase 2 (backend spec):** staging and production Supabase projects, pgTAP row-level security
  tests in CI, and `supabase db push` on merge from the protected `production` environment.
- **Phase 3 (only if the project grows):** EAS Build for TestFlight, and a Salesforce CLI workflow
  that deploys to the Developer org and runs Apex tests.
