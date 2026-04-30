# Tasks: Modern UI with Domain-Grouped Tabs

**Input**: Design documents from `/specs/002-modern-ui-redesign/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Extract reusable components and add view mode setting to storage/stores

- [X] T001 Extract TabCard.svelte component from existing inline tab card markup in src/newtab/components/TabCard.svelte
- [X] T002 [P] Add tabViewMode setting ('grouped' | 'flat', default: 'grouped') to DEFAULT_SETTINGS and implement getTabViewMode/setTabViewMode methods in src/lib/storage.js
- [X] T003 [P] Add tabViewMode writable store, loadTabViewMode, and setTabViewMode action to src/lib/stores.js

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core grouping logic that domain group UI depends on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T004 Implement groupByDomain(tabs) utility function that groups WorkspaceTab[] by hostname, returns DomainGroup[] sorted by tab count descending, in src/newtab/components/TabList.svelte (module-level script or extracted helper)
- [X] T005 Ensure loadAllData() in src/lib/stores.js calls loadTabViewMode() on initialization

**Checkpoint**: Foundation ready — grouping utility and view mode persistence are operational

---

## Phase 3: User Story 1 - View Tabs Grouped by Domain (Priority: P1) 🎯 MVP

**Goal**: Tabs are visually grouped by domain with stacked card UI, expand/collapse, and clear domain headers showing favicon + count.

**Independent Test**: Activate a workspace with tabs from multiple domains → verify grouped display with domain headers, tab counts, and stacked visual.

### Implementation for User Story 1

- [X] T006 [US1] Create DomainGroup.svelte component with domain header (favicon, domain name, tab count), stacked visual (CSS pseudo-elements for depth effect), and expand/collapse toggle in src/newtab/components/DomainGroup.svelte
- [X] T007 [US1] Implement expand/collapse state and Svelte slide transition for showing/hiding individual tabs within DomainGroup in src/newtab/components/DomainGroup.svelte
- [X] T008 [US1] Render TabCard.svelte for each tab inside expanded DomainGroup in src/newtab/components/DomainGroup.svelte
- [X] T009 [US1] Handle single-tab domains: display as standalone TabCard without stacking in src/newtab/components/DomainGroup.svelte
- [X] T010 [US1] Integrate DomainGroup rendering into TabList.svelte — replace flat grid with grouped view using groupByDomain() output in src/newtab/components/TabList.svelte

**Checkpoint**: User Story 1 complete — tabs display grouped by domain with stacked visuals

---

## Phase 4: User Story 2 - Toggle Between Grouped and Flat View (Priority: P2)

**Goal**: Users can switch between grouped domain view and flat grid view, with preference persisted.

**Independent Test**: Toggle from grouped → flat view → verify all tabs display in flat grid. Reload → verify preference persists.

### Implementation for User Story 2

- [X] T011 [US2] Create ViewModeToggle.svelte segmented control component with 'Grouped' and 'All' options in src/newtab/components/ViewModeToggle.svelte
- [X] T012 [US2] Wire ViewModeToggle to tabViewMode store (read + write on toggle) in src/newtab/components/ViewModeToggle.svelte
- [X] T013 [US2] Add ViewModeToggle to TabList header area and conditionally render grouped vs flat view based on $tabViewMode in src/newtab/components/TabList.svelte
- [X] T014 [US2] Ensure flat view uses extracted TabCard.svelte (same styling as before) in src/newtab/components/TabList.svelte

**Checkpoint**: User Story 2 complete — users can toggle view modes with persistence

---

## Phase 5: User Story 3 - Modern Visual Design (Priority: P1)

**Goal**: Improved card hover states, smooth animations, better typography, and polished visual language across all tab components.

**Independent Test**: Hover over tab cards → verify smooth scale/shadow animation. Expand/collapse domain groups → verify transition animations.

### Implementation for User Story 3

- [X] T015 [P] [US3] Add hover animation (scale transform + shadow elevation) to TabCard.svelte using CSS transitions (150-200ms) in src/newtab/components/TabCard.svelte
- [X] T016 [P] [US3] Style DomainGroup header with prominent favicon, clear typography hierarchy (domain name bold, tab count muted), and hover state in src/newtab/components/DomainGroup.svelte
- [X] T017 [US3] Add CSS stacked-cards effect using ::before/::after pseudo-elements with offset transforms on collapsed DomainGroup in src/newtab/components/DomainGroup.svelte
- [X] T018 [US3] Add Svelte fade transition when switching between grouped and flat views in src/newtab/components/TabList.svelte

**Checkpoint**: User Story 3 complete — modern, polished visual design with animations

---

## Phase 6: User Story 4 - Quick Actions on Domain Groups (Priority: P2)

**Goal**: Users can perform bulk actions on domain groups: open all tabs or remove entire group.

**Independent Test**: Hover domain group header → click "Open All" → verify all tabs in group open in browser. Click remove → verify confirmation dialog → tabs removed.

### Implementation for User Story 4

- [X] T019 [US4] Add "Open All" action button to DomainGroup header (visible on hover) that opens all group tabs via chrome.tabs.create in src/newtab/components/DomainGroup.svelte
- [X] T020 [US4] Add "Remove Group" action button to DomainGroup header with confirmation dialog that removes all tabs in group from workspace in src/newtab/components/DomainGroup.svelte
- [X] T021 [US4] Implement removeTabsByDomain action in stores (removes all tabs matching a domain from active workspace) in src/lib/stores.js
- [X] T022 [US4] Implement openTabsByDomain action in stores (calls chrome.tabs.create for each tab in domain group) in src/lib/stores.js

**Checkpoint**: User Story 4 complete — bulk domain group actions work

---

## Phase 7: Polish & Cross-Cutting Concerns

**Purpose**: Responsive behavior, edge cases, and final cleanup

- [X] T023 [P] Ensure DomainGroup and TabCard are responsive — graceful display from full 3-column layout to collapsed single-column in src/newtab/components/DomainGroup.svelte and src/newtab/components/TabCard.svelte
- [X] T024 [P] Handle edge case: workspace with 0 tabs shows empty state (existing behavior preserved) in src/newtab/components/TabList.svelte
- [X] T025 [P] Handle edge case: tab with invalid/malformed URL doesn't break grouping logic in src/newtab/components/TabList.svelte
- [X] T026 Verify build succeeds with all new components (npm run build) and test in Chrome extension

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 (T001 for TabCard, T002-T003 for viewMode store)
- **US1 (Phase 3)**: Depends on Phase 2 (needs groupByDomain + TabCard)
- **US2 (Phase 4)**: Depends on Phase 2 (needs viewMode store) and Phase 3 (needs grouped view to toggle from)
- **US3 (Phase 5)**: Can start after Phase 3 (needs components to exist for styling)
- **US4 (Phase 6)**: Depends on Phase 3 (needs DomainGroup component)
- **Polish (Phase 7)**: Depends on all user stories

### User Story Dependencies

- **US1 (P1)**: Can start after Foundational — core feature
- **US2 (P2)**: Depends on US1 being complete (needs both views to toggle between)
- **US3 (P1)**: Can start in parallel with US2 after US1 is done (styling independent of toggle logic)
- **US4 (P2)**: Can start after US1 (needs DomainGroup to add actions to)

### Parallel Opportunities

- Phase 1: T002 and T003 can run in parallel (storage vs stores, different files)
- Phase 5: T015 and T016 can run in parallel (different components)
- Phase 7: T023, T024, T025 can all run in parallel

---

## Parallel Example: Phase 1

```bash
# T002 and T003 can run simultaneously:
Task: "Add tabViewMode to storage in src/lib/storage.js"
Task: "Add tabViewMode store in src/lib/stores.js"
```

## Parallel Example: User Story 3

```bash
# T015 and T016 can run simultaneously:
Task: "Add hover animation to TabCard.svelte"
Task: "Style DomainGroup header"
```

---

## Implementation Strategy

### MVP First (User Story 1 + 3)

1. Complete Phase 1: Setup (extract TabCard, add viewMode setting)
2. Complete Phase 2: Foundational (groupByDomain utility)
3. Complete Phase 3: User Story 1 (domain-grouped view)
4. Complete Phase 5: User Story 3 (visual polish)
5. **STOP and VALIDATE**: Grouped view works with modern styling
6. Deploy/demo — core value delivered

### Incremental Delivery

1. Setup + Foundational → Shared components ready
2. US1 → Domain grouping works (MVP!)
3. US3 → Looks polished and modern
4. US2 → Toggle for users who prefer flat view
5. US4 → Power user bulk actions
6. Polish → Edge cases handled, responsive verified

---

## Notes

- This is a **UI-only feature** — no service worker, storage schema, or sync changes
- All work is in `src/newtab/components/` and `src/lib/stores.js` + `src/lib/storage.js`
- TabCard.svelte is extracted from existing TabList.svelte markup (not created from scratch)
- DomainGroup computed structure is in-memory only, never persisted
- Animations use Svelte transitions + CSS — no new dependencies
- [P] tasks = different files, no dependencies
- Commit after each phase for clean git history
