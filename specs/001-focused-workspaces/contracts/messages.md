# Contracts: Focused Workspaces

**Date**: 2026-05-01  
**Feature**: 001-focused-workspaces

## Internal Message Protocol (Service Worker ↔ UI)

The extension communicates between the new tab page UI and the background service worker via `chrome.runtime.sendMessage`. These are the message contracts:

### Messages: UI → Service Worker

#### ACTIVATE_WORKSPACE
```json
{
  "type": "ACTIVATE_WORKSPACE",
  "workspaceId": "<string: workspace UUID>"
}
```
**Response**: `{ "success": true }` or `{ "success": false, "error": "<message>" }`

#### DEACTIVATE_WORKSPACE
```json
{
  "type": "DEACTIVATE_WORKSPACE"
}
```
**Response**: `{ "success": true }`

#### SYNC_NOW
Force immediate sync of current tabs to active workspace.
```json
{
  "type": "SYNC_NOW"
}
```
**Response**: `{ "success": true, "tabCount": <number> }`

### Messages: Service Worker → UI (Broadcast)

#### WORKSPACE_ACTIVATED
```json
{
  "type": "WORKSPACE_ACTIVATED",
  "workspaceId": "<string>",
  "tabCount": <number>
}
```

#### WORKSPACE_SYNCED
```json
{
  "type": "WORKSPACE_SYNCED",
  "workspaceId": "<string>",
  "tabs": [{ "id": "...", "url": "...", "title": "...", "order": 0 }]
}
```

#### TABS_CHANGED
```json
{
  "type": "TABS_CHANGED",
  "action": "added" | "removed" | "updated" | "reordered",
  "workspaceId": "<string>",
  "tabId": "<string | null>",
  "tabs": [/* current workspace tabs */]
}
```

## Storage Interface Contract

### WorkspaceStorage API

| Method | Input | Output | Description |
|--------|-------|--------|-------------|
| `getAllWorkspaces()` | — | `Workspace[]` | Get all workspaces |
| `getWorkspace(id)` | string | `Workspace \| null` | Get single workspace |
| `createWorkspace(name, focusTopic?)` | string, string? | `Workspace` | Create new workspace |
| `updateWorkspace(id, updates)` | string, Partial<Workspace> | `Workspace` | Update workspace fields |
| `deleteWorkspace(id)` | string | `void` | Delete workspace and its tabs |
| `getActiveWorkspace()` | — | `Workspace \| null` | Get currently active workspace |
| `setActiveWorkspace(id \| null)` | string? | `void` | Set active workspace |
| `updateWorkspaceTabs(id, tabs)` | string, WorkspaceTab[] | `Workspace` | Replace workspace tabs |
| `migrateFromLegacy()` | — | `{ workspaceCount, tabCount }` | One-time migration |

## Sync Engine Contract

### WorkspaceSync API

| Method | Input | Output | Description |
|--------|-------|--------|-------------|
| `start(workspaceId)` | string | void | Begin syncing tabs for workspace |
| `stop()` | — | void | Stop syncing |
| `pause()` | — | void | Pause sync (during activation) |
| `resume()` | — | void | Resume sync after activation |
| `isActive()` | — | boolean | Whether sync is running |
| `forceSync()` | — | Promise<void> | Immediate sync flush |
