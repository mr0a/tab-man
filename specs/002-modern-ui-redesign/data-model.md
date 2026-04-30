# Data Model: Modern UI Domain Groups

## No New Persistent Entities

This feature adds **no new data models**. Domain groups are computed at render time from existing `WorkspaceTab[]` data.

## Computed Structures (In-Memory Only)

### DomainGroup

| Field | Type | Description |
|-------|------|-------------|
| domain | string | Hostname extracted from tab URL |
| favicon | string | Favicon URL from first tab in group |
| tabs | WorkspaceTab[] | All tabs belonging to this domain |
| isExpanded | boolean | UI state — whether group is expanded |

### View Mode Setting (Persisted)

Added to existing `settings` object in chrome.storage.local:

| Field | Type | Default | Description |
|-------|------|---------|-------------|
| tabViewMode | `'grouped' \| 'flat'` | `'grouped'` | User's preferred tab display mode |

## Existing WorkspaceTab Structure (Unchanged)

```js
{
  id: string,       // UUID
  url: string,      // Full URL
  title: string,    // Tab title
  faviconUrl: string, // Favicon URL
  order: number,    // Sort order
  savedAt: number   // Timestamp
}
```
