# Quickstart: Focused Workspaces

**Date**: 2026-05-01  
**Feature**: 001-focused-workspaces

## Prerequisites

- Node.js (for build tooling)
- Chrome browser (for extension loading)
- Extension loaded in developer mode

## Development Setup

```bash
# Install dependencies
npm install

# Start dev mode (auto-rebuild on changes)
npm run dev

# Build for production
npm run build
```

## Loading the Extension

1. Run `npm run build`
2. Open `chrome://extensions/`
3. Enable "Developer mode"
4. Click "Load unpacked" → select the `dist/` folder
5. Open a new tab to see the Tab Manager UI

## Key Development Workflows

### Adding a new Workspace feature

1. **Data layer**: Update `src/lib/data-models.js` for model changes
2. **Storage layer**: Update `src/lib/storage.js` for persistence
3. **Store layer**: Update `src/lib/stores.js` for reactive state
4. **UI layer**: Update/create Svelte components in `src/newtab/components/`
5. **Background**: Update `src/background/service-worker.js` for tab events

### Testing workspace activation

1. Build and reload extension
2. Open new tab → create a workspace
3. Open some tabs, verify they appear in the workspace
4. Create a second workspace, activate it
5. Verify previous tabs close and new workspace tabs open (or empty state shows)
6. Switch back — verify tabs are restored

### Testing tab sync

1. Activate a workspace
2. Open a new tab and navigate somewhere
3. Check the workspace tab list updates within 2 seconds
4. Close a tab — verify it's removed from workspace list
5. Reload the new tab page — verify persisted state matches

## Architecture Overview

```
┌─────────────────────────────────────────────┐
│                New Tab Page UI               │
│  (Svelte components + stores)               │
├─────────────────────────────────────────────┤
│  Stores Layer (stores.js)                   │
│  - Reactive workspace/tab state             │
│  - Action functions (create, activate, etc) │
├─────────────────────────────────────────────┤
│  Storage Layer (storage.js)                 │
│  - Chrome storage CRUD                      │
│  - Migration logic                          │
├─────────────────────────────────────────────┤
│  Service Worker (background)                │
│  - Tab event listeners                      │
│  - Workspace sync engine                    │
│  - Message broker (UI ↔ background)         │
├─────────────────────────────────────────────┤
│  Chrome APIs                                │
│  - chrome.tabs.*                            │
│  - chrome.storage.*                         │
│  - chrome.runtime.sendMessage               │
└─────────────────────────────────────────────┘
```

## File Responsibility Map

| File | Responsibility |
|------|---------------|
| `src/lib/data-models.js` | Workspace/Tab factory functions, validation |
| `src/lib/storage.js` | Storage CRUD, migration |
| `src/lib/stores.js` | Svelte stores, action functions |
| `src/lib/workspace-sync.js` | Tab sync engine (debounce, lock) |
| `src/background/service-worker.js` | Event listeners, message handling, sync orchestration |
| `src/newtab/components/WorkspaceList.svelte` | Workspace sidebar list |
| `src/newtab/components/WorkspaceCard.svelte` | Individual workspace item |
| `src/newtab/components/TabList.svelte` | Tab list for active workspace |
