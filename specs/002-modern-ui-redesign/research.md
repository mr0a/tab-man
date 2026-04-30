# Research: Modern UI with Domain-Grouped Tabs

## Decision 1: Tab Grouping Strategy

**Decision**: Group tabs by hostname (domain) extracted from URL using `new URL(url).hostname`

**Rationale**: 
- Hostname is the most natural grouping — users think in terms of "my GitHub tabs" or "my docs tabs"
- Simple extraction with no external dependencies
- Handles subdomains naturally (mail.google.com vs docs.google.com are separate groups)

**Alternatives Considered**:
- Group by base domain (google.com combines all Google services) — too broad
- Group by path pattern — too complex, no clear UX benefit
- Manual tagging — adds user friction

## Decision 2: Stacked Visual Implementation

**Decision**: CSS-only stacked card effect using `::before`/`::after` pseudo-elements with offset transforms

**Rationale**:
- Zero JavaScript overhead for the visual effect
- Smooth CSS transitions for expand/collapse
- Works with Tailwind's utility classes via `@apply` in a small component style block

**Alternatives Considered**:
- Actual overlapping DOM elements — more complex layout, harder to animate
- Canvas-based preview thumbnails — heavy, overkill for this use case
- Simple count badge without visual stacking — less intuitive

## Decision 3: View Mode Persistence

**Decision**: Store view preference in existing `settings` object in chrome.storage.local

**Rationale**:
- Consistent with existing pattern (theme, sidebar states stored the same way)
- Single read on page load, minimal storage overhead
- Default to 'grouped' for new users (the feature's value prop)

## Decision 4: Animation Approach

**Decision**: Svelte built-in `slide` and `fade` transitions + CSS `transition` property for hover/transform

**Rationale**:
- Svelte transitions handle DOM insertion/removal smoothly
- CSS transitions handle continuous states (hover, active) with GPU acceleration
- No additional libraries needed
- 150-200ms duration feels responsive without being jarring

## Decision 5: Component Extraction

**Decision**: Extract `TabCard.svelte` as a shared component used by both flat grid and domain groups

**Rationale**:
- DRY — same card styling in both views
- Allows independent iteration on card design
- Props-based: receives tab data, emits events (remove, click)
- Keeps DomainGroup focused on grouping/stacking logic
