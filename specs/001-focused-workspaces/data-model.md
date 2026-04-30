# Data Model: Focused Workspaces

**Date**: 2026-05-01  
**Feature**: 001-focused-workspaces

## Entities

### Workspace

Represents a focused project or topic container that manages a set of browser tabs.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string (UUID) | Yes | Unique identifier |
| name | string | Yes | User-defined workspace name (1-100 chars) |
| focusTopic | string | No | Optional description of the workspace's focus area (0-500 chars) |
| tabs | WorkspaceTab[] | Yes | Ordered list of tabs in this workspace (default: []) |
| isActive | boolean | Yes | Whether this workspace is currently driving the browser (default: false) |
| createdAt | number (timestamp) | Yes | Creation timestamp |
| updatedAt | number (timestamp) | Yes | Last modification timestamp |
| tabCount | number | Yes | Cached count of tabs (derived, for list display performance) |

**Validation Rules**:
- `name` must be non-empty and ≤100 characters after trimming
- `focusTopic` must be ≤500 characters if provided
- Only one workspace can have `isActive: true` at any time (enforced at storage layer)

**State Transitions**:
```
[Created] → inactive (isActive: false)
inactive → active (user activates workspace)
active → inactive (user activates different workspace OR deactivates)
any → [Deleted] (user deletes workspace)
```

### WorkspaceTab

A reference to a browser tab stored within a workspace.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| id | string (UUID) | Yes | Unique identifier within the workspace |
| url | string | Yes | Tab URL (validated, no special chrome:// pages) |
| title | string | Yes | Tab title at time of capture |
| faviconUrl | string | No | Favicon URL (default: '') |
| order | number | Yes | Position in the workspace's tab list |
| savedAt | number (timestamp) | Yes | When this tab was added to the workspace |

**Validation Rules**:
- `url` must be a valid http/https/file URL (not chrome://, chrome-extension://, about:)
- `title` must be non-empty
- `order` values are sequential integers starting at 0

### Settings (Singleton)

Global extension settings persisted in chrome.storage.

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| activeWorkspaceId | string | null | No | ID of the currently active workspace |
| theme | string | Yes | 'light' or 'dark' (default: 'light') |
| leftSidebarCollapsed | boolean | Yes | Left sidebar state (default: false) |
| rightSidebarCollapsed | boolean | Yes | Right sidebar state (default: false) |
| migrationComplete | boolean | Yes | Whether Spaces→Workspaces migration has run (default: false) |

## Relationships

```
Settings 1──────1 Workspace (via activeWorkspaceId)
Workspace 1──────* WorkspaceTab (embedded array, ordered)
```

## Storage Schema

```javascript
// chrome.storage.local
{
  "workspaces": {
    "<workspace-id>": { /* Workspace object */ },
    "<workspace-id>": { /* Workspace object */ }
  },
  "settings": {
    "activeWorkspaceId": "<workspace-id>" | null,
    "theme": "light" | "dark",
    "leftSidebarCollapsed": false,
    "rightSidebarCollapsed": false,
    "migrationComplete": true
  }
}
```

## Migration from Existing Schema

The existing schema stores:
- `spaces: { <id>: { id, name, collections[], ... } }`
- `collections: { <id>: { id, name, spaceId, tabs[], ... } }`
- `settings: { activeSpaceId, activeCollectionId, theme }`

**Migration strategy**:
1. Each Collection becomes a Workspace (name = "Space Name / Collection Name")
2. Collection tabs are copied to Workspace tabs (format is compatible)
3. If a Space has no Collections, create an empty Workspace with the Space name
4. Active collection → active workspace
5. Set `migrationComplete: true`
6. Old keys (`spaces`, `collections`) are removed after successful migration
