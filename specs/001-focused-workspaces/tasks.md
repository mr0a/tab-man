# Tasks: Focused Workspaces

**Input**: Design documents from `specs/001-focused-workspaces/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

---

## Phase 1: Setup

**Purpose**: Project initialization and data layer foundation

- [x] T001 Update data models to replace Space/Collection with Workspace/WorkspaceTab in src/lib/data-models.js
- [x] T002 Add workspace storage migration function (Spaces/Collections → Workspaces) in src/lib/storage.js
- [x] T003 Update StorageManager with workspace CRUD operations (getAllWorkspaces, getWorkspace, createWorkspace, updateWorkspace, deleteWorkspace, getActiveWorkspace, setActiveWorkspace, updateWorkspaceTabs) in src/lib/storage.js

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before ANY user story can be implemented

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [x] T004 Create workspace-sync module with debounced sync engine (start, stop, pause, resume, forceSync) in src/lib/workspace-sync.js
- [x] T005 Rewrite Svelte stores to replace spaces/collections with workspaces (writable: workspaces, activeWorkspaceId; derived: activeWorkspace, activeWorkspaceTabs) in src/lib/stores.js
- [x] T006 Update service worker to handle workspace messages (ACTIVATE_WORKSPACE, DEACTIVATE_WORKSPACE, SYNC_NOW) and run migration on install/update in src/background/service-worker.js
- [x] T007 Update service worker tab event listeners (onCreated, onRemoved, onUpdated, onMoved) to integrate with workspace-sync engine in src/background/service-worker.js

**Checkpoint**: Foundation ready — workspace data layer, sync engine, stores, and service worker are operational

---

## Phase 3: User Story 1 - Create a Focused Workspace (Priority: P1) 🎯 MVP

**Goal**: Users can create workspaces with a name and optional focus topic, see them in a list

**Independent Test**: Create a workspace with name "React Learning" and focus topic "Frontend framework study" → verify it appears in the workspace list with correct details

### Implementation for User Story 1

- [x] T008 [US1] Create WorkspaceList component (displays all workspaces with name, focus topic, tab count, active indicator) in src/newtab/components/WorkspaceList.svelte
- [x] T009 [P] [US1] Create WorkspaceCard component (individual workspace item with name, topic, tab count badge, activate button) in src/newtab/components/WorkspaceCard.svelte
- [x] T010 [US1] Update CreateModal to support workspace creation (name field required, focus topic field optional, validation) in src/newtab/components/CreateModal.svelte
- [x] T011 [US1] Add store actions: createWorkspace, loadWorkspaces, loadAllData (initialize workspace data on mount) in src/lib/stores.js
- [x] T012 [US1] Update App.svelte layout to replace SpaceList+CollectionList with WorkspaceList in left sidebar in src/newtab/App.svelte

**Checkpoint**: User can create workspaces and see them listed — independently testable

---

## Phase 4: User Story 2 - Activate a Workspace to Focus (Priority: P1)

**Goal**: Users can activate a workspace to open its tabs and close unrelated tabs

**Independent Test**: Create a workspace with 3 saved tabs → activate it → verify those 3 tabs open and previous tabs close

### Implementation for User Story 2

- [x] T013 [US2] Implement activateWorkspace store action (pause sync, save current state, close old tabs, open workspace tabs, set active, resume sync) in src/lib/stores.js
- [x] T014 [US2] Implement deactivateWorkspace store action (stop sync, clear active state) in src/lib/stores.js
- [x] T015 [US2] Update TabManager.restoreTabs to support workspace activation options (close existing tabs first) in src/lib/tab-manager.js
- [x] T016 [US2] Add "unsaved tabs" prompt logic — detect orphan tabs and show ConfirmDialog before switching in src/lib/stores.js
- [x] T017 [US2] Add activate/deactivate button to WorkspaceCard component (visual state: active vs inactive) in src/newtab/components/WorkspaceCard.svelte
- [x] T018 [US2] Update App.svelte to show empty workspace message when active workspace has no tabs in src/newtab/App.svelte

**Checkpoint**: User can activate workspaces, browser tabs switch accordingly — independently testable

---

## Phase 5: User Story 3 - Sync Tabs Within Active Workspace (Priority: P1)

**Goal**: While a workspace is active, tab changes (open/close/reorder) auto-sync to the workspace

**Independent Test**: Activate a workspace → open 2 new tabs → close 1 tab → verify workspace tab list reflects all changes within 2 seconds

### Implementation for User Story 3

- [x] T019 [US3] Implement debounced tab capture in workspace-sync (listen to chrome tab events, buffer changes, flush after 1s debounce) in src/lib/workspace-sync.js
- [x] T020 [US3] Add sync lock mechanism (pause sync during workspace activation to prevent sync loops) in src/lib/workspace-sync.js
- [x] T021 [US3] Connect workspace-sync to service worker — start sync on workspace activation, stop on deactivation in src/background/service-worker.js
- [x] T022 [US3] Broadcast WORKSPACE_SYNCED and TABS_CHANGED messages to UI after sync flushes in src/background/service-worker.js
- [x] T023 [US3] Update stores to listen for sync broadcast messages and reactively update activeWorkspaceTabs in src/lib/stores.js
- [x] T024 [US3] Update TabList component to reactively display synced tabs for active workspace in src/newtab/components/TabList.svelte

**Checkpoint**: Tab sync works automatically — opening/closing tabs updates workspace in real-time

---

## Phase 6: User Story 4 - Manage Multiple Workspaces (Priority: P2)

**Goal**: Users can edit workspace details, delete workspaces, and view workspace summaries

**Independent Test**: Edit a workspace name → verify it updates. Delete a workspace → verify it's removed from the list.

### Implementation for User Story 4

- [x] T025 [P] [US4] Add updateWorkspace and deleteWorkspace store actions with ConfirmDialog integration in src/lib/stores.js
- [x] T026 [P] [US4] Add edit mode to WorkspaceCard (inline name/topic editing, save/cancel) in src/newtab/components/WorkspaceCard.svelte
- [x] T027 [US4] Add delete button to WorkspaceCard with danger confirmation dialog in src/newtab/components/WorkspaceCard.svelte
- [x] T028 [US4] Update RightSidebar to show active workspace details (name, topic, tab count, created date) in src/newtab/components/RightSidebar.svelte

**Checkpoint**: Full workspace CRUD is operational — users can manage their workspace collection

---

## Phase 7: User Story 5 - Quick Switch Between Workspaces (Priority: P2)

**Goal**: Users can seamlessly switch between workspaces with automatic save of current state

**Independent Test**: Activate Workspace A (3 tabs) → switch to Workspace B (4 tabs) → switch back to A → verify all 3 original tabs are restored

### Implementation for User Story 5

- [x] T029 [US5] Implement switchWorkspace store action (auto-save current → deactivate → activate target) in src/lib/stores.js
- [x] T030 [US5] Add visual switching state (loading indicator while tabs are closing/opening) to WorkspaceCard in src/newtab/components/WorkspaceCard.svelte
- [x] T031 [US5] Add keyboard shortcut support for workspace switching (Ctrl+1-9 for first 9 workspaces) in src/newtab/App.svelte

**Checkpoint**: Seamless workspace switching with state preservation works end-to-end

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that affect multiple user stories

- [x] T032 [P] Update settings page export/import to use workspace data format in src/settings/App.svelte
- [x] T033 [P] Add error handling for tab restoration failures (skip unreachable URLs, show notification) in src/lib/tab-manager.js
- [x] T034 [P] Filter chrome://, chrome-extension://, about: URLs from sync capture in src/lib/workspace-sync.js
- [x] T035 Remove legacy Space/Collection components (SpaceList.svelte, CollectionList.svelte) and unused code
- [x] T036 Update manifest.json if any new permissions are needed (verify tabs + storage suffice)
- [ ] T037 Run full manual testing per quickstart.md validation scenarios

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 completion — BLOCKS all user stories
- **User Story 1 (Phase 3)**: Depends on Phase 2
- **User Story 2 (Phase 4)**: Depends on Phase 2 (and benefits from Phase 3 UI)
- **User Story 3 (Phase 5)**: Depends on Phase 2 (and Phase 4 activation logic)
- **User Story 4 (Phase 6)**: Depends on Phase 2 (independent of US2/US3)
- **User Story 5 (Phase 7)**: Depends on Phase 4 (activation) and Phase 5 (sync)
- **Polish (Phase 8)**: Depends on all user stories being complete

### User Story Dependencies

- **US1 (Create)**: Independent after foundational — can start first
- **US2 (Activate)**: Independent after foundational — can run parallel with US1
- **US3 (Sync)**: Best after US2 (sync relies on activation) but sync engine is foundational
- **US4 (Manage)**: Fully independent — can run parallel with US1-US3
- **US5 (Switch)**: Depends on US2 + US3 being complete

### Parallel Opportunities

- T008 and T009 (WorkspaceList + WorkspaceCard) can be built in parallel
- T025, T026, T027 (US4 management tasks) can run in parallel
- T032, T033, T034 (Polish tasks) can all run in parallel
- US1 and US4 can be developed simultaneously by different developers

---

## Parallel Example: User Story 1

```bash
# After foundational phase completes, launch in parallel:
Task T008: "Create WorkspaceList component in src/newtab/components/WorkspaceList.svelte"
Task T009: "Create WorkspaceCard component in src/newtab/components/WorkspaceCard.svelte"

# Then sequential (depends on both):
Task T012: "Update App.svelte layout to use new components"
```

---

## Implementation Strategy

### MVP First (User Stories 1 + 2 + 3)

1. Complete Phase 1: Setup (data models + storage)
2. Complete Phase 2: Foundational (sync engine + stores + service worker)
3. Complete Phase 3: US1 — Create Workspaces
4. Complete Phase 4: US2 — Activate Workspaces
5. Complete Phase 5: US3 — Tab Sync
6. **STOP and VALIDATE**: Test the create → activate → sync loop end-to-end
7. Deploy/demo if ready — this IS the core product

### Incremental Delivery

1. Setup + Foundational → Foundation ready
2. Add US1 (Create) → Can create workspaces (partial MVP)
3. Add US2 (Activate) → Can switch tab sets (functional MVP!)
4. Add US3 (Sync) → Auto-sync completes the core loop
5. Add US4 (Manage) → Edit/delete capabilities
6. Add US5 (Switch) → Seamless switching polish
7. Polish phase → Production-ready

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Commit after each task or logical group
- The existing Space/Collection code remains functional until US1 UI replaces it
- Migration runs once on extension update — test with existing saved data
