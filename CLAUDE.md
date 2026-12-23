<!-- SPECKIT START -->
For additional context about technologies to be used, project structure,
shell commands, and other important information, read the current plan:
specs/007-flower-prices/plan.md
<!-- SPECKIT END -->

## Documentation must link to related files

Whenever you create or change a documentation file (anything in `docs/`, `specs/`,
`.specify/memory/`, or any other `.md` file in the repo), the change MUST include links to every
file it relates to: other docs, specs, diagrams, and the code files it describes. Obsidian's graph
view and graphify build the project's relationship map from these links, so an unlinked mention of
a file is a missing relationship.

- Use relative Markdown links with the real path, e.g.
  `[order intake spec](../specs/003-order-intake/spec.md)` or `[allocation](../lib/allocation.ts)`.
  Don't use `[[wikilinks]]`: GitHub doesn't render them, and Obsidian reads Markdown links too.
- Link specs to their diagrams and diagrams back to their specs.
- Every Mermaid diagram gets a table directly below it mapping each box to its spec and code paths.
- Before finishing, check that every link you added or touched points to a file that exists.
  A broken link is a bug, not a style issue.
- Every Mermaid diagram you add or change MUST render with the Mermaid CLI before the work is done:
  run `mmdc -i <file>.md -o /tmp/mmdc-check.md` and confirm every chart reports ✅. A diagram that
  fails to render is a bug, the same as a broken link.
