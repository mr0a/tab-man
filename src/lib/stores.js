/**
 * Svelte Stores for Tab Manager Extension
 * 
 * Workspace-based reactive stores and action functions.
 */

import { writable, derived, get } from 'svelte/store';
import { StorageManager } from './storage.js';
import { TabManager } from './tab-manager.js';

// ==================== WRITABLE STORES ====================

/** All workspaces */
export const workspaces = writable([]);

/** Active workspace ID */
export const activeWorkspaceId = writable(null);

/** Current tabs (from active workspace) */
export const currentTabs = writable([]);

/** Theme setting */
export const theme = writable('light');

/** Left sidebar collapsed state */
export const leftSidebarCollapsed = writable(false);

/** Right sidebar collapsed state */
export const rightSidebarCollapsed = writable(false);

/** Auto-sync enabled state */
export const autoSyncEnabled = writable(false);

/** Tab view mode: 'grouped' or 'flat' */
export const tabViewMode = writable('grouped');

// Legacy aliases for components that still reference the old names
export const spaces = workspaces;
export const activeSpaceId = activeWorkspaceId;
export const collections = writable([]);
export const activeCollectionId = writable(null);

// ==================== DERIVED STORES ====================

/** Active workspace object */
export const activeWorkspace = derived(
  [workspaces, activeWorkspaceId],
  ([$workspaces, $activeWorkspaceId]) => {
    if (!$activeWorkspaceId) return null;
    return $workspaces.find(w => w.id === $activeWorkspaceId) || null;
  }
);

// Legacy alias
export const activeSpace = activeWorkspace;

// Legacy derived stores (no-ops for compatibility)
export const activeCollection = derived(
  [collections, activeCollectionId],
  ([$collections, $activeCollectionId]) => {
    if (!$activeCollectionId) return null;
    return $collections.find(c => c.id === $activeCollectionId) || null;
  }
);

export const activeCollections = derived(
  [collections, activeWorkspaceId],
  ([$collections, $activeWorkspaceId]) => {
    if (!$activeWorkspaceId) return [];
    return $collections.filter(c => c.spaceId === $activeWorkspaceId);
  }
);

// ==================== STORE ACTION FUNCTIONS ====================

const storageManager = new StorageManager();
const tabManager = new TabManager();

// -------------------- INITIALIZATION --------------------

/**
 * Load all data from storage
 */
export async function loadAllData() {
  try {
    await Promise.all([
      loadWorkspaces(),
      loadActiveWorkspace(),
      loadTheme(),
      loadSidebarStates(),
      loadAutoSyncEnabled(),
      loadTabViewMode()
    ]);
  } catch (error) {
    console.error('Failed to load data:', error);
    throw error;
  }
}

export async function loadWorkspaces() {
  try {
    const allWorkspaces = await storageManager.getAllWorkspaces();
    workspaces.set(allWorkspaces);
  } catch (error) {
    console.error('Failed to load workspaces:', error);
    throw error;
  }
}

export async function loadActiveWorkspace() {
  try {
    const wsId = await storageManager.getActiveWorkspace();
    activeWorkspaceId.set(wsId);
    if (wsId) {
      const ws = await storageManager.getWorkspace(wsId);
      if (ws) {
        currentTabs.set(ws.tabs || []);
      }
    }
  } catch (error) {
    console.error('Failed to load active workspace:', error);
    throw error;
  }
}

export async function loadTheme() {
  try {
    const savedTheme = await storageManager.getTheme();
    theme.set(savedTheme || 'light');
  } catch (error) {
    console.error('Failed to load theme:', error);
    theme.set('light');
  }
}

export async function loadSidebarStates() {
  try {
    const states = await storageManager.getSidebarStates();
    leftSidebarCollapsed.set(states.leftCollapsed);
    rightSidebarCollapsed.set(states.rightCollapsed);
  } catch (error) {
    console.error('Failed to load sidebar states:', error);
    leftSidebarCollapsed.set(false);
    rightSidebarCollapsed.set(false);
  }
}

export async function loadAutoSyncEnabled() {
  try {
    const enabled = await storageManager.getAutoSyncEnabled();
    autoSyncEnabled.set(enabled);
  } catch (error) {
    console.error('Failed to load auto-sync setting:', error);
    autoSyncEnabled.set(false);
  }
}

/**
 * Load tab view mode from storage
 */
export async function loadTabViewMode() {
  try {
    const mode = await storageManager.getTabViewMode();
    tabViewMode.set(mode);
  } catch (error) {
    console.error('Failed to load tab view mode:', error);
    tabViewMode.set('grouped');
  }
}

/**
 * Set tab view mode and persist to storage
 * @param {string} mode - 'grouped' or 'flat'
 */
export async function setTabViewModeAction(mode) {
  await storageManager.setTabViewMode(mode);
  tabViewMode.set(mode);
}

/**
 * Toggle auto-sync and notify service worker
 */
export async function toggleAutoSync() {
  const current = get(autoSyncEnabled);
  const newValue = !current;
  await storageManager.setAutoSyncEnabled(newValue);
  autoSyncEnabled.set(newValue);

  // Notify service worker about the setting change
  try {
    await chrome.runtime.sendMessage({
      type: 'SET_AUTO_SYNC',
      enabled: newValue
    });
  } catch (e) {
    // Service worker may not be ready
  }
}

/**
 * Manually sync current tabs to workspace (one-shot)
 */
export async function syncNow() {
  const wsId = get(activeWorkspaceId);
  if (!wsId) throw new Error('No active workspace');

  const response = await chrome.runtime.sendMessage({ type: 'SYNC_NOW' });
  if (!response.success) {
    throw new Error(response.error || 'Sync failed');
  }
  // Reload workspaces to reflect updated tabs
  await loadWorkspaces();
  return response;
}

// -------------------- WORKSPACE ACTIONS --------------------

/**
 * Create a new workspace
 */
export async function createWorkspace(name, focusTopic = '') {
  try {
    const newWorkspace = await storageManager.createWorkspace(name, focusTopic);
    workspaces.update(w => [...w, newWorkspace]);

    // Set as active if it's the first one
    const current = get(workspaces);
    if (current.length === 1) {
      await setActiveWorkspace(newWorkspace.id);
    }

    return newWorkspace;
  } catch (error) {
    console.error('Failed to create workspace:', error);
    throw error;
  }
}

// Legacy alias
export const createSpace = createWorkspace;

/**
 * Update a workspace
 */
export async function updateWorkspace(id, updates) {
  try {
    const updated = await storageManager.updateWorkspace(id, updates);
    workspaces.update(w => w.map(ws => ws.id === id ? updated : ws));
    return updated;
  } catch (error) {
    console.error('Failed to update workspace:', error);
    throw error;
  }
}

// Legacy alias
export const updateSpace = updateWorkspace;

/**
 * Delete a workspace
 */
export async function deleteWorkspace(id) {
  try {
    await storageManager.deleteWorkspace(id);
    workspaces.update(w => w.filter(ws => ws.id !== id));

    const currentActiveId = get(activeWorkspaceId);
    if (currentActiveId === id) {
      activeWorkspaceId.set(null);
      currentTabs.set([]);
    }
  } catch (error) {
    console.error('Failed to delete workspace:', error);
    throw error;
  }
}

// Legacy alias
export const deleteSpace = deleteWorkspace;

/**
 * Set active workspace
 */
export async function setActiveWorkspace(id) {
  try {
    await storageManager.setActiveWorkspace(id);
    activeWorkspaceId.set(id);

    if (id) {
      const ws = get(workspaces).find(w => w.id === id);
      currentTabs.set(ws ? ws.tabs || [] : []);
    } else {
      currentTabs.set([]);
    }
  } catch (error) {
    console.error('Failed to set active workspace:', error);
    throw error;
  }
}

// Legacy alias
export const setActiveSpace = setActiveWorkspace;

/**
 * Activate a workspace — tells service worker to close old tabs and open workspace tabs
 */
export async function activateWorkspace(id) {
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'ACTIVATE_WORKSPACE',
      workspaceId: id
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to activate workspace');
    }

    activeWorkspaceId.set(id);
    workspaces.update(w => w.map(ws => ({
      ...ws,
      isActive: ws.id === id
    })));

    const ws = get(workspaces).find(w => w.id === id);
    currentTabs.set(ws ? ws.tabs || [] : []);
  } catch (error) {
    console.error('Failed to activate workspace:', error);
    throw error;
  }
}

/**
 * Deactivate the current workspace — stops sync, clears active state
 */
export async function deactivateWorkspace() {
  try {
    const response = await chrome.runtime.sendMessage({
      type: 'DEACTIVATE_WORKSPACE'
    });

    if (!response.success) {
      throw new Error(response.error || 'Failed to deactivate workspace');
    }

    activeWorkspaceId.set(null);
    workspaces.update(w => w.map(ws => ({ ...ws, isActive: false })));
    currentTabs.set([]);
  } catch (error) {
    console.error('Failed to deactivate workspace:', error);
    throw error;
  }
}

// -------------------- TAB ACTIONS --------------------

/**
 * Save current browser tabs to active workspace
 */
export async function saveCurrentTabs(options = {}) {
  try {
    const wsId = get(activeWorkspaceId);
    if (!wsId) {
      throw new Error('No active workspace selected');
    }

    const tabs = await tabManager.getCurrentTabs(options);
    if (tabs.length === 0) {
      throw new Error('No tabs to save');
    }

    const ws = await storageManager.getWorkspace(wsId);
    const existingTabs = ws ? ws.tabs || [] : [];
    const allTabs = [...existingTabs, ...tabs];

    const updated = await storageManager.updateWorkspaceTabs(wsId, allTabs);
    workspaces.update(w => w.map(workspace => workspace.id === wsId ? updated : workspace));
    currentTabs.set(updated.tabs || []);

    return { success: true, count: tabs.length, tabs: updated.tabs };
  } catch (error) {
    console.error('Failed to save current tabs:', error);
    throw error;
  }
}

/**
 * Restore tabs from active workspace
 */
export async function restoreTabs(options = {}) {
  try {
    const wsId = get(activeWorkspaceId);
    if (!wsId) {
      throw new Error('No active workspace selected');
    }

    const ws = get(workspaces).find(w => w.id === wsId);
    if (!ws || !ws.tabs || ws.tabs.length === 0) {
      throw new Error('No tabs to restore');
    }

    return await tabManager.restoreTabs(ws.tabs, options);
  } catch (error) {
    console.error('Failed to restore tabs:', error);
    throw error;
  }
}

/**
 * Remove a tab from the active workspace
 */
export async function removeTab(tabId) {
  try {
    const wsId = get(activeWorkspaceId);
    if (!wsId) {
      throw new Error('No active workspace selected');
    }

    const ws = get(workspaces).find(w => w.id === wsId);
    if (!ws) throw new Error('Workspace not found');

    const newTabs = (ws.tabs || []).filter(t => t.id !== tabId);
    const updated = await storageManager.updateWorkspaceTabs(wsId, newTabs);
    workspaces.update(w => w.map(workspace => workspace.id === wsId ? updated : workspace));
    currentTabs.set(updated.tabs || []);
  } catch (error) {
    console.error('Failed to remove tab:', error);
    throw error;
  }
}

// -------------------- THEME ACTIONS --------------------

export async function toggleTheme() {
  try {
    const currentTheme = get(theme);
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    await storageManager.setTheme(newTheme);
    theme.set(newTheme);
    return newTheme;
  } catch (error) {
    console.error('Failed to toggle theme:', error);
    throw error;
  }
}

export async function setTheme(newTheme) {
  try {
    await storageManager.setTheme(newTheme);
    theme.set(newTheme);
  } catch (error) {
    console.error('Failed to set theme:', error);
    throw error;
  }
}

// -------------------- SIDEBAR ACTIONS --------------------

export async function toggleLeftSidebar() {
  try {
    const current = get(leftSidebarCollapsed);
    const newState = !current;
    await storageManager.setSidebarState('left', newState);
    leftSidebarCollapsed.set(newState);
  } catch (error) {
    console.error('Failed to toggle left sidebar:', error);
    throw error;
  }
}

export async function toggleRightSidebar() {
  try {
    const current = get(rightSidebarCollapsed);
    const newState = !current;
    await storageManager.setSidebarState('right', newState);
    rightSidebarCollapsed.set(newState);
  } catch (error) {
    console.error('Failed to toggle right sidebar:', error);
    throw error;
  }
}

// -------------------- LEGACY STUBS --------------------
// These are no-op stubs for components that still reference collection-based APIs.
// They will be removed when components are migrated to the workspace model.

export async function createCollection() {
  console.warn('createCollection is deprecated, use createWorkspace');
  return null;
}

export async function updateCollection() {
  console.warn('updateCollection is deprecated, use updateWorkspace');
  return null;
}

export async function deleteCollection() {
  console.warn('deleteCollection is deprecated, use deleteWorkspace');
}

export async function setActiveCollection() {
  console.warn('setActiveCollection is deprecated, use setActiveWorkspace');
}

export async function addTabToCollection() {
  console.warn('addTabToCollection is deprecated');
}

export async function reorderTabs() {
  console.warn('reorderTabs is deprecated');
}

export async function loadSpaces() {
  return loadWorkspaces();
}

export async function loadCollections() {
  // No-op: collections no longer exist
}

export async function loadActiveSpace() {
  return loadActiveWorkspace();
}

export async function loadActiveCollection() {
  // No-op: collections no longer exist
}

// -------------------- SYNC BROADCAST LISTENER --------------------

/**
 * Listen for messages from the service worker (sync updates, tab changes)
 */
if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
  chrome.runtime.onMessage.addListener((message) => {
    switch (message.type) {
      case 'WORKSPACE_SYNCED':
        if (message.workspaceId === get(activeWorkspaceId)) {
          loadWorkspaces();
          loadActiveWorkspace();
        }
        break;

      case 'TABS_CHANGED':
        if (message.workspaceId === get(activeWorkspaceId)) {
          loadWorkspaces();
          loadActiveWorkspace();
        }
        break;

      case 'WORKSPACE_ACTIVATED':
        activeWorkspaceId.set(message.workspaceId);
        loadWorkspaces();
        loadActiveWorkspace();
        break;

      case 'WORKSPACE_DEACTIVATED':
        activeWorkspaceId.set(null);
        currentTabs.set([]);
        loadWorkspaces();
        break;

      case 'STORAGE_CHANGED':
        loadWorkspaces();
        loadActiveWorkspace();
        break;
    }
  });
}
