# Research: Focused Workspaces

**Date**: 2026-05-01  
**Feature**: 001-focused-workspaces

## Research Questions & Findings

### R1: How to manage tab lifecycle during workspace switch?

**Decision**: Use `chrome.tabs.remove()` to close previous workspace tabs, then `chrome.tabs.create()` to open new workspace tabs sequentially.

**Rationale**: Chrome Extension Manifest V3 provides reliable tab CRUD APIs. Closing then opening ensures clean state. Sequential creation preserves tab order.

**Alternatives considered**:
- Batch creation via `chrome.windows.create()` with URLs — rejected because it creates a new window rather than replacing tabs in the current one.
- Using `chrome.tabs.update()` to navigate existing tabs — rejected because tab count mismatch between workspaces makes this complex and fragile.

### R2: How to implement real-time tab sync without excessive storage writes?

**Decision**: Debounced sync with 1-second delay. Listen to `chrome.tabs.onCreated`, `chrome.tabs.onRemoved`, `chrome.tabs.onUpdated` (URL changes), and `chrome.tabs.onMoved`. Buffer changes and flush to storage after debounce period.

**Rationale**: Chrome fires many rapid tab events (e.g., during workspace activation itself). Debouncing prevents write storms and avoids syncing intermediate states during batch operations.

**Alternatives considered**:
- Immediate write on every event — rejected due to storage write storms during workspace switch (20+ writes in <1s).
- Manual save button — rejected as it defeats the auto-sync value proposition.
- Periodic polling (e.g., every 5s) — rejected as too slow for user expectations (SC-003 requires <2s sync).

### R3: How to prevent sync loops during workspace activation?

**Decision**: Introduce a `syncing` lock flag. Set it before workspace activation (close/open tabs), release it after activation completes. While locked, tab event listeners buffer but do not flush to storage.

**Rationale**: When activating a workspace, the system closes and opens many tabs. Without a lock, the sync engine would try to update the workspace being deactivated with the closing tabs and the activating workspace with partial tab state.

**Alternatives considered**:
- Disabling listeners entirely during switch — rejected because it risks missing user actions that happen during the brief switch window.
- Comparing tab URLs to expected workspace state — adds complexity without clear benefit over a simple lock.

### R4: How to handle the "unsaved tabs" prompt (FR-011)?

**Decision**: Before activating a new workspace, query current tabs. If there is no active workspace (orphan tabs), prompt the user to either save them to a new workspace, discard them, or cancel the switch. If a workspace is already active, auto-save is handled by sync.

**Rationale**: The prompt is only needed for the cold-start case (browser opened without workspace active) or when user manually opened tabs outside any workspace context. When switching between workspaces, auto-save already captures the state.

**Alternatives considered**:
- Always prompt — rejected as annoying for the common workspace-to-workspace switch case.
- Never prompt, always discard — rejected as it could cause data loss.

### R5: Storage schema migration from Spaces/Collections to Workspaces

**Decision**: Implement a migration function that runs once on extension update. Convert each Space's Collections into individual Workspaces. Preserve tab data. Mark migration complete in storage settings.

**Rationale**: Existing users have data in the Spaces/Collections format. A one-time migration preserves their saved tabs while transitioning to the new model.

**Alternatives considered**:
- Clean slate (delete old data) — rejected as it loses user data.
- Dual support (both models) — rejected as it doubles complexity for a temporary state.

### R6: Service worker lifecycle in Manifest V3

**Decision**: Service worker can be terminated by Chrome after ~30s of inactivity. Tab event listeners are re-registered on service worker wake. Active workspace state is persisted in storage (not in-memory), so it survives restarts.

**Rationale**: MV3 service workers are ephemeral. All state must be in chrome.storage, not in JS variables. Event listeners declared at top level are automatically re-registered.

**Alternatives considered**:
- Keep-alive via periodic alarms — rejected as an anti-pattern and may be rejected by Chrome Web Store review.
