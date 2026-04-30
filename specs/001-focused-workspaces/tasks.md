# Tasks: Focused Workspaces

**Input**: Design documents from `/specs/001-focused-workspaces/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/messages.md, quickstart.md

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and workspace data model foundation

- [X] T001 Update Workspace and WorkspaceTab factory functions with full validation in src/lib/data-models.js
- [X] T002 [P] Add URL filtering utility (exclude chrome://, chrome-extension://, about: URLs) in src/lib/data-models.js
- [X] T003 [P] Update manifest.json permissions to include tabs, storage, and activeTab

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Storage layer and migration that ALL user stories depend on

**⚠️ CRITICAL**: No user story work can begin until this phase is complete

- [X] T004 Implement WorkspaceStorage API (getAllWorkspaces, getWorkspace, createWorkspace, updateWorkspace, deleteWorkspace) in src/lib/storage.js
- [X] T005 Implement getActiveWorkspace and setActiveWorkspace methods in src/lib/storage.js
- [X] T006 Implement updateWorkspaceTabs method in src/lib/storage.js
- [X] T007 Implement migrateFromLegacy function (Spaces/Collections → Workspaces) in src/lib/storage.js
- [X] T008 [P] Create Svelte writable stores for workspaces, activeWorkspace, and settings in src/lib/stores.js
- [X] T009 [P] Implement message protocol constants and helper functions (ACTIVATE_WORKSPACE, DEACTIVATE_WORKSPACE, SYNC_NOW, WORKSPACE_ACTIVATED, WORKSPACE_SYNCED, TABS_CHANGED) in src/lib/stores.js

**Checkpoint**: Foundation ready — storage, stores, and migration are operational

---

## Phase 3: User Story 1 - Create a Focused Workspace (Priority: P1) 🎯 MVP

**Goal**: Users can create a new workspace with a name and optional focus topic, and see it appear in the workspace list.

**Independent Test**: Create a workspace with a name → verify it appears in the workspace list with correct details.

### Implementation for User Story 1

- [X] T010 [US1] Implement createWorkspace action in src/lib/stores.js (calls storage, updates store, validates name)
- [X] T011 [US1] Build CreateWorkspaceModal component with name (required) and focus topic (optional) fields in src/newtab/components/CreateModal.svelte
- [X] T012 [US1] Build WorkspaceCard component displaying name, focus topic, tab count, and active indicator in src/newtab/components/WorkspaceCard.svelte
- [X] T013 [US1] Build WorkspaceList component rendering all workspaces with "Create Workspace" button in src/newtab/components/WorkspaceList.svelte
- [X] T014 [US1] Integrate WorkspaceList into left sidebar in src/newtab/App.svelte
- [X] T015 [US1] Implement store initialization (load workspaces from storage on mount, run migration if needed) in src/newtab/App.svelte

**Checkpoint**: User Story 1 complete — users can create workspaces and see them in a list

---

## Phase 4: User Story 2 - Activate a Workspace to Focus (Priority: P1)

**Goal**: Users can activate a workspace which opens its saved tabs and closes unrelated tabs, providing focused context switching.

**Independent Test**: Activate a workspace with saved tabs → verify browser opens exactly those tabs and closes others.

### Implementation for User Story 2

- [X] T016 [US2] Implement activateWorkspace action in src/lib/stores.js (sends ACTIVATE_WORKSPACE message to service worker)
- [X] T017 [US2] Implement ACTIVATE_WORKSPACE message handler in src/background/service-worker.js (close previous tabs, open workspace tabs, update active state)
- [X] T018 [US2] Implement deactivateWorkspace action in src/lib/stores.js (sends DEACTIVATE_WORKSPACE message)
- [X] T019 [US2] Implement unsaved tabs detection and prompt logic (FR-011) in src/newtab/components/ConfirmDialog.svelte
- [X] T020 [US2] Add active workspace visual indicator (highlight active WorkspaceCard) in src/newtab/components/WorkspaceCard.svelte
- [X] T021 [US2] Handle empty workspace activation (show message, keep new tab page) in src/background/service-worker.js
- [X] T022 [US2] Handle graceful tab restoration for unreachable URLs (skip failed, report errors) in src/background/service-worker.js

**Checkpoint**: User Story 2 complete — activating a workspace switches browser context to its tabs

---

## Phase 5: User Story 3 - Sync Tabs Within Active Workspace (Priority: P1)

**Goal**: While a workspace is active, opening/closing/reordering tabs automatically updates the workspace's saved tab list in real-time.

**Independent Test**: Activate a workspace → open a new tab → verify it appears in workspace tab list within 2 seconds. Close a tab → verify it's removed.

### Implementation for User Story 3

- [X] T023 [US3] Implement debounced sync engine with 1-second flush and syncing lock in src/lib/workspace-sync.js
- [X] T024 [US3] Register chrome.tabs.onCreated listener in src/background/service-worker.js (add new tab to active workspace)
- [X] T025 [US3] Register chrome.tabs.onRemoved listener in src/background/service-worker.js (remove tab from active workspace)
- [X] T026 [US3] Register chrome.tabs.onUpdated listener in src/background/service-worker.js (update URL/title changes)
- [X] T027 [US3] Register chrome.tabs.onMoved listener in src/background/service-worker.js (update tab order)
- [X] T028 [US3] Implement pause/resume sync during workspace activation to prevent sync loops in src/lib/workspace-sync.js
- [X] T029 [US3] Broadcast TABS_CHANGED and WORKSPACE_SYNCED messages to UI after sync flush in src/background/service-worker.js
- [X] T030 [US3] Listen for TABS_CHANGED messages in stores and update reactive workspace tab list in src/lib/stores.js
- [X] T031 [US3] Build TabList component showing live tabs for active workspace in src/newtab/components/TabList.svelte
- [X] T032 [US3] Filter out special URLs (chrome://, chrome-extension://, about:) from sync capture in src/lib/workspace-sync.js

**Checkpoint**: User Story 3 complete — tabs sync in real-time to the active workspace

---

## Phase 6: User Story 4 - Manage Multiple Workspaces (Priority: P2)

**Goal**: Users can view all workspaces with summaries, edit workspace details, and delete workspaces.

**Independent Test**: Edit a workspace name → verify change persists. Delete a workspace → verify it's removed from the list.

### Implementation for User Story 4

- [X] T033 [P] [US4] Implement editWorkspace action (update name, focusTopic) in src/lib/stores.js
- [X] T034 [P] [US4] Implement deleteWorkspace action with confirmation in src/lib/stores.js
- [X] T035 [US4] Build EditWorkspaceModal component with pre-filled name and focus topic in src/newtab/components/CreateModal.svelte (reuse with edit mode)
- [X] T036 [US4] Add edit and delete buttons to WorkspaceCard with action handlers in src/newtab/components/WorkspaceCard.svelte
- [X] T037 [US4] Add delete confirmation dialog using ConfirmDialog in src/newtab/components/ConfirmDialog.svelte
- [X] T038 [US4] Display tab count on each WorkspaceCard in src/newtab/components/WorkspaceCard.svelte

**Checkpoint**: User Story 4 complete — full workspace CRUD management

---

## Phase 7: User Story 5 - Quick Switch Between Workspaces (Priority: P2)

**Goal**: Users can seamlessly switch between workspaces, with the previous workspace's tabs auto-saved and the new workspace's tabs restored.

**Independent Test**: Switch from Workspace A (3 tabs) to Workspace B (4 tabs) and back → verify both sets of tabs are preserved.

### Implementation for User Story 5

- [X] T039 [US5] Implement switchWorkspace flow (auto-save current → deactivate → activate new) in src/lib/stores.js
- [X] T040 [US5] Ensure sync engine flushes pending changes before workspace switch in src/background/service-worker.js
- [X] T041 [US5] Add workspace switch UI (click on inactive workspace triggers switch with auto-save) in src/newtab/components/WorkspaceCard.svelte
- [X] T042 [US5] Handle edge case: switching when sync is still debouncing (force flush before switch) in src/lib/workspace-sync.js

**Checkpoint**: User Story 5 complete — seamless workspace switching with state preservation

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Quality improvements affecting multiple user stories

- [X] T043 [P] Ensure all workspace data persists across browser restarts (FR-010) — verify chrome.storage.local persistence in src/lib/storage.js
- [X] T044 [P] Handle service worker lifecycle (MV3 ephemeral workers): ensure state loads from storage on wake in src/background/service-worker.js
- [X] T045 [P] Add loading states and error handling UI for async operations in src/newtab/App.svelte
- [X] T046 Run quickstart.md validation (build, load extension, test create/activate/sync/switch workflow)
- [X] T047 [P] Remove legacy Spaces/Collections UI components (SpaceList.svelte, CollectionList.svelte) after migration is validated

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Phase 1 — BLOCKS all user stories
- **US1 (Phase 3)**: Depends on Phase 2
- **US2 (Phase 4)**: Depends on Phase 2 (and T010 from US1 for store patterns)
- **US3 (Phase 5)**: Depends on Phase 2 and US2 (needs activation to sync against)
- **US4 (Phase 6)**: Depends on Phase 2 (independent of US2/US3)
- **US5 (Phase 7)**: Depends on US2 and US3 (needs activation + sync to switch between)
- **Polish (Phase 8)**: Depends on all user stories complete

### User Story Dependencies

- **US1 (P1)**: Can start after Foundational — No dependencies on other stories
- **US2 (P1)**: Can start after Foundational — Independently testable
- **US3 (P1)**: Depends on US2 activation flow being in place
- **US4 (P2)**: Can start after Foundational — Independent CRUD operations
- **US5 (P2)**: Depends on US2 (activation) and US3 (sync) — integration story

### Within Each User Story

- Storage/store actions before UI components
- Service worker handlers before UI that depends on messages
- Core implementation before edge case handling

### Parallel Opportunities

- Phase 1: T002 and T003 can run in parallel
- Phase 2: T008 and T009 can run in parallel (different concerns in stores.js, but independent sections)
- Phase 3 + Phase 4: US1 UI work (T011-T013) can parallel with US2 store/SW work (T016-T017) if Phase 2 is done
- Phase 6: T033 and T034 can run in parallel (different store actions)
- Phase 8: T043, T044, T045, T047 can all run in parallel

---

## Parallel Example: User Story 1

```bash
# After T010 (createWorkspace action) is done, launch UI tasks together:
Task: "Build CreateWorkspaceModal in src/newtab/components/CreateModal.svelte"
Task: "Build WorkspaceCard in src/newtab/components/WorkspaceCard.svelte"
Task: "Build WorkspaceList in src/newtab/components/WorkspaceList.svelte"
```

## Parallel Example: User Story 3

```bash
# After T023 (sync engine) is done, launch all tab listeners together:
Task: "Register chrome.tabs.onCreated listener in src/background/service-worker.js"
Task: "Register chrome.tabs.onRemoved listener in src/background/service-worker.js"
Task: "Register chrome.tabs.onUpdated listener in src/background/service-worker.js"
Task: "Register chrome.tabs.onMoved listener in src/background/service-worker.js"
```

---

## Implementation Strategy

### MVP First (User Stories 1 + 2)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: User Story 1 (Create Workspaces)
4. Complete Phase 4: User Story 2 (Activate Workspaces)
5. **STOP and VALIDATE**: Can create and activate workspaces
6. Deploy/demo if ready — basic focused workspace switching works

### Incremental Delivery

1. Setup + Foundational → Storage and stores operational
2. US1 → Create workspaces, view in list (MVP start)
3. US2 → Activate workspace, context switching works (core value!)
4. US3 → Live tab sync makes it seamless
5. US4 → Edit/delete for management
6. US5 → Quick switch for power users
7. Polish → Production-ready

### Parallel Team Strategy

With multiple developers after Phase 2:

- Developer A: US1 (create) → US4 (manage)
- Developer B: US2 (activate) → US3 (sync) → US5 (switch)

---

## Notes

- [P] tasks = different files, no dependencies
- [Story] label maps task to specific user story for traceability
- Existing files (data-models.js, storage.js, stores.js, workspace-sync.js, service-worker.js) already exist with scaffolding — tasks update them
- UI components (WorkspaceList.svelte, WorkspaceCard.svelte, TabList.svelte) exist as scaffolds — tasks implement full functionality
- Legacy components (SpaceList.svelte, CollectionList.svelte) will be removed in Polish phase after migration validation
- Commit after each task or logical group
- Stop at any checkpoint to validate story independently
