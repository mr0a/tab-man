# Implementation Plan: Modern UI with Domain-Grouped Tabs

**Feature**: 002-modern-ui-redesign  
**Branch**: `002-modern-ui-redesign`  
**Created**: 2026-05-01

## Technical Context

| Aspect | Value |
|--------|-------|
| Framework | Svelte 5 (mix of stores and $state runes) |
| Styling | Tailwind CSS 4 with PostCSS |
| Build Tool | Vite 6 |
| Extension Type | Chrome MV3 New Tab Override |
| Current Layout | 3-column: Left sidebar (workspaces) · Center (tab grid) · Right sidebar (browser tabs + sync) |

## Architecture

### Overview

This is a **UI-only** feature. No changes to service workers, storage layer, or data models. The work is contained within the `src/newtab/components/` directory.

### Component Architecture

```
TabList.svelte (refactored)
├── ViewModeToggle.svelte (grouped/flat switch)
├── DomainGroup.svelte (stacked domain header + expandable tabs)
│   └── TabCard.svelte (individual tab card — extracted)
└── TabCard.svelte (flat view reuse)
```

### Data Flow

```
currentTabs (store) → groupByDomain(tabs) → DomainGroup[] → render
                    → flat view → TabCard[] → render
```

### Grouping Logic

```js
function groupByDomain(tabs) {
  const groups = {};
  for (const tab of tabs) {
    const domain = new URL(tab.url).hostname;
    if (!groups[domain]) groups[domain] = { domain, favicon: tab.faviconUrl, tabs: [] };
    groups[domain].tabs.push(tab);
  }
  return Object.values(groups).sort((a, b) => b.tabs.length - a.tabs.length);
}
```

Groups are sorted by tab count (largest groups first), giving visual weight to heavily-used domains.

### View Mode Persistence

- New setting: `tabViewMode: 'grouped' | 'flat'` (default: `'grouped'`)
- Stored in chrome.storage.local settings object
- Loaded in `loadAllData()`, exposed as a writable store

## File Changes

| File | Action | Description |
|------|--------|-------------|
| `src/newtab/components/TabCard.svelte` | **Create** | Extracted tab card component with modern styling |
| `src/newtab/components/DomainGroup.svelte` | **Create** | Domain group with stacked UI, expand/collapse, bulk actions |
| `src/newtab/components/ViewModeToggle.svelte` | **Create** | Segmented control for grouped/flat toggle |
| `src/newtab/components/TabList.svelte` | **Modify** | Integrate grouping logic, view toggle, use new components |
| `src/lib/stores.js` | **Modify** | Add `tabViewMode` store + load/set actions |
| `src/lib/storage.js` | **Modify** | Add `tabViewMode` to settings, getter/setter |

## Design Decisions

1. **Stacked visual**: Domain groups with 2+ tabs show a "stack" effect — the top card is fully visible with 2-3px offset shadows behind it suggesting depth. Clicking expands to show all tabs.

2. **Animation**: Use Svelte `slide` transition for expand/collapse and CSS transforms for hover effects. Keep animations under 200ms for snappy feel.

3. **No new dependencies**: All styling via Tailwind, all animation via Svelte built-in transitions + CSS.

4. **Extracted TabCard**: The individual tab card is extracted from the current inline markup in TabList.svelte into its own component for reuse in both grouped and flat views.

## Phases

### Phase 1: Foundation (TabCard extraction + ViewMode store)
- Extract TabCard.svelte from existing TabList markup
- Add viewMode setting to storage + store
- Create ViewModeToggle component

### Phase 2: Domain Grouping (DomainGroup component)
- Create DomainGroup.svelte with stacked visual
- Implement expand/collapse with Svelte transitions
- Add bulk actions (open all, remove group)

### Phase 3: Integration + Polish
- Refactor TabList.svelte to use new components
- Add view mode switching logic
- Polish animations, hover states, responsive behavior
