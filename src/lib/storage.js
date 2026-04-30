/**
 * Storage Manager for Tab Manager Extension
 * 
 * Provides abstraction layer over Chrome storage API with:
 * - Workspace CRUD operations
 * - Tab operations within workspaces
 * - Settings operations (activeWorkspaceId, theme, sidebar states)
 * - Export/import and legacy migration
 */

import { createWorkspace, createWorkspaceTab } from './data-models.js';

const DEFAULT_SETTINGS = {
  activeWorkspaceId: null,
  theme: 'light',
  leftSidebarCollapsed: false,
  rightSidebarCollapsed: false,
  migrationComplete: false,
  autoSyncEnabled: true,
  tabViewMode: 'grouped'
};

/**
 * StorageManager class for managing extension data
 */
export class StorageManager {
  constructor() {
    this.storage = chrome.storage.local;
  }

  /**
   * @private
   */
  async _get(keys) {
    try {
      return await this.storage.get(keys);
    } catch (error) {
      console.error('Storage get error:', error);
      throw new Error(`Failed to retrieve data from storage: ${error.message}`);
    }
  }

  /**
   * @private
   */
  async _set(items) {
    try {
      await this.storage.set(items);
    } catch (error) {
      console.error('Storage set error:', error);
      if (error.message && error.message.includes('QUOTA_BYTES')) {
        throw new Error('Storage quota exceeded. Please delete some workspaces to free up space.');
      }
      throw new Error(`Failed to save data to storage: ${error.message}`);
    }
  }

  /**
   * @private
   */
  async _remove(keys) {
    try {
      await this.storage.remove(keys);
    } catch (error) {
      console.error('Storage remove error:', error);
      throw new Error(`Failed to remove data from storage: ${error.message}`);
    }
  }

  // ==================== WORKSPACE OPERATIONS ====================

  /**
   * Get all workspaces
   * @returns {Promise<Object[]>} Array of workspace objects
   */
  async getAllWorkspaces() {
    const data = await this._get('workspaces');
    const workspaces = data.workspaces || {};
    return Object.values(workspaces);
  }

  /**
   * Get a workspace by ID
   * @param {string} id - Workspace ID
   * @returns {Promise<Object|null>} Workspace object or null
   */
  async getWorkspace(id) {
    if (!id) {
      throw new Error('Workspace ID is required');
    }
    const data = await this._get('workspaces');
    const workspaces = data.workspaces || {};
    return workspaces[id] || null;
  }

  /**
   * Create a new workspace
   * @param {string} name - Workspace name
   * @param {string} [focusTopic=''] - Optional focus topic
   * @returns {Promise<Object>} Created workspace object
   */
  async createWorkspace(name, focusTopic = '') {
    const workspace = createWorkspace(name, focusTopic);

    const data = await this._get('workspaces');
    const workspaces = data.workspaces || {};

    workspaces[workspace.id] = workspace;
    await this._set({ workspaces });

    return workspace;
  }

  /**
   * Partial update of a workspace
   * @param {string} id - Workspace ID
   * @param {Object} updates - Fields to update
   * @returns {Promise<Object>} Updated workspace object
   */
  async updateWorkspace(id, updates) {
    if (!id) {
      throw new Error('Workspace ID is required');
    }

    const data = await this._get('workspaces');
    const workspaces = data.workspaces || {};

    const workspace = workspaces[id];
    if (!workspace) {
      throw new Error(`Workspace with ID ${id} not found`);
    }

    const updatedWorkspace = {
      ...workspace,
      ...updates,
      id: workspace.id,
      createdAt: workspace.createdAt,
      updatedAt: Date.now()
    };

    workspaces[id] = updatedWorkspace;
    await this._set({ workspaces });

    return updatedWorkspace;
  }

  /**
   * Delete a workspace
   * @param {string} id - Workspace ID
   * @returns {Promise<void>}
   */
  async deleteWorkspace(id) {
    if (!id) {
      throw new Error('Workspace ID is required');
    }

    const data = await this._get(['workspaces', 'settings']);
    const workspaces = data.workspaces || {};
    const settings = data.settings || { ...DEFAULT_SETTINGS };

    if (!workspaces[id]) {
      throw new Error(`Workspace with ID ${id} not found`);
    }

    delete workspaces[id];

    // Clear active workspace if it was deleted
    if (settings.activeWorkspaceId === id) {
      settings.activeWorkspaceId = null;
    }

    await this._set({ workspaces, settings });
  }

  // ==================== ACTIVE WORKSPACE ====================

  /**
   * Get active workspace ID
   * @returns {Promise<string|null>} Active workspace ID or null
   */
  async getActiveWorkspace() {
    const data = await this._get('settings');
    const settings = data.settings || {};
    return settings.activeWorkspaceId || null;
  }

  /**
   * Set active workspace ID and update isActive flags
   * @param {string|null} id - Workspace ID or null to deactivate
   * @returns {Promise<void>}
   */
  async setActiveWorkspace(id) {
    const data = await this._get(['workspaces', 'settings']);
    const workspaces = data.workspaces || {};
    const settings = data.settings || { ...DEFAULT_SETTINGS };

    // Clear isActive on all workspaces
    for (const ws of Object.values(workspaces)) {
      ws.isActive = false;
    }

    // Set the new active workspace
    if (id && workspaces[id]) {
      workspaces[id].isActive = true;
    }

    settings.activeWorkspaceId = id;
    await this._set({ workspaces, settings });
  }

  // ==================== TAB OPERATIONS ====================

  /**
   * Replace workspace tabs array
   * @param {string} id - Workspace ID
   * @param {Object[]} tabs - New tabs array
   * @returns {Promise<Object>} Updated workspace object
   */
  async updateWorkspaceTabs(id, tabs) {
    if (!id) {
      throw new Error('Workspace ID is required');
    }
    if (!Array.isArray(tabs)) {
      throw new Error('Tabs must be an array');
    }

    const data = await this._get('workspaces');
    const workspaces = data.workspaces || {};

    const workspace = workspaces[id];
    if (!workspace) {
      throw new Error(`Workspace with ID ${id} not found`);
    }

    workspace.tabs = tabs;
    workspace.tabCount = tabs.length;
    workspace.updatedAt = Date.now();

    workspaces[id] = workspace;
    await this._set({ workspaces });

    return workspace;
  }

  // ==================== SETTINGS OPERATIONS ====================

  /**
   * Get theme setting
   * @returns {Promise<string>} Theme ('light' or 'dark')
   */
  async getTheme() {
    const data = await this._get('settings');
    const settings = data.settings || {};
    return settings.theme || 'light';
  }

  /**
   * Set theme setting
   * @param {string} theme - Theme ('light' or 'dark')
   * @returns {Promise<void>}
   */
  async setTheme(theme) {
    if (theme !== 'light' && theme !== 'dark') {
      throw new Error('Theme must be "light" or "dark"');
    }
    const data = await this._get('settings');
    const settings = data.settings || { ...DEFAULT_SETTINGS };
    settings.theme = theme;
    await this._set({ settings });
  }

  /**
   * Get sidebar states
   * @returns {Promise<Object>} { leftCollapsed, rightCollapsed }
   */
  async getSidebarStates() {
    const data = await this._get('settings');
    const settings = data.settings || {};
    return {
      leftCollapsed: settings.leftSidebarCollapsed || false,
      rightCollapsed: settings.rightSidebarCollapsed || false
    };
  }

  /**
   * Set sidebar state
   * @param {string} side - 'left' or 'right'
   * @param {boolean} collapsed - Collapsed state
   * @returns {Promise<void>}
   */
  async setSidebarState(side, collapsed) {
    if (side !== 'left' && side !== 'right') {
      throw new Error('Side must be "left" or "right"');
    }
    if (typeof collapsed !== 'boolean') {
      throw new Error('Collapsed must be a boolean');
    }

    const data = await this._get('settings');
    const settings = data.settings || { ...DEFAULT_SETTINGS };

    if (side === 'left') {
      settings.leftSidebarCollapsed = collapsed;
    } else {
      settings.rightSidebarCollapsed = collapsed;
    }

    await this._set({ settings });
  }

  /**
   * Get auto-sync enabled state
   * @returns {Promise<boolean>}
   */
  async getAutoSyncEnabled() {
    const data = await this._get('settings');
    const settings = data.settings || {};
    return settings.autoSyncEnabled || false;
  }

  /**
   * Set auto-sync enabled state
   * @param {boolean} enabled
   * @returns {Promise<void>}
   */
  async setAutoSyncEnabled(enabled) {
    const data = await this._get('settings');
    const settings = data.settings || { ...DEFAULT_SETTINGS };
    settings.autoSyncEnabled = !!enabled;
    await this._set({ settings });
  }

  /**
   * Get tab view mode preference
   * @returns {Promise<string>} 'grouped' or 'flat'
   */
  async getTabViewMode() {
    const data = await this._get('settings');
    const settings = data.settings || {};
    return settings.tabViewMode || 'grouped';
  }

  /**
   * Set tab view mode preference
   * @param {string} mode - 'grouped' or 'flat'
   * @returns {Promise<void>}
   */
  async setTabViewMode(mode) {
    if (mode !== 'grouped' && mode !== 'flat') {
      throw new Error('Tab view mode must be "grouped" or "flat"');
    }
    const data = await this._get('settings');
    const settings = data.settings || { ...DEFAULT_SETTINGS };
    settings.tabViewMode = mode;
    await this._set({ settings });
  }

  // ==================== EXPORT / IMPORT ====================

  /**
   * Export all workspace data as JSON string
   * @returns {Promise<string>} JSON string
   */
  async exportData() {
    const data = await this._get(['workspaces', 'settings']);
    const exportPayload = {
      version: 2,
      type: 'TabManagerExport',
      workspaces: data.workspaces || {},
      settings: data.settings || { ...DEFAULT_SETTINGS }
    };
    return JSON.stringify(exportPayload, null, 2);
  }

  /**
   * Import workspace data from JSON string, merging by workspace name
   * @param {string} jsonString - JSON string to import
   * @returns {Promise<Object>} Import statistics { workspaces, tabs }
   */
  async importData(jsonString) {
    let parsed;
    try {
      parsed = JSON.parse(jsonString);
    } catch (e) {
      throw new Error('Invalid JSON format.');
    }

    if (parsed.type !== 'TabManagerExport') {
      throw new Error('Invalid Tab Manager export file.');
    }

    const stats = { workspaces: 0, tabs: 0 };

    // Handle v2 workspace-based format
    if (parsed.version === 2 && parsed.workspaces) {
      const existingData = await this._get('workspaces');
      const existingWorkspaces = existingData.workspaces || {};
      const existingByName = {};
      for (const ws of Object.values(existingWorkspaces)) {
        existingByName[ws.name] = ws;
      }

      for (const importWs of Object.values(parsed.workspaces)) {
        if (!importWs.name) continue;

        const existing = existingByName[importWs.name];
        if (!existing) {
          // New workspace — add directly
          const ws = createWorkspace(importWs.name, importWs.focusTopic || '');
          const importTabs = (importWs.tabs || []).map((t, i) =>
            createWorkspaceTab(t.url, t.title, t.faviconUrl || '', i)
          );
          ws.tabs = importTabs;
          ws.tabCount = importTabs.length;
          existingWorkspaces[ws.id] = ws;
          stats.workspaces++;
          stats.tabs += importTabs.length;
        } else {
          // Merge tabs by URL
          const existingUrls = new Set((existing.tabs || []).map(t => t.url));
          const newTabs = [];
          for (const tab of (importWs.tabs || [])) {
            if (tab.url && !existingUrls.has(tab.url)) {
              newTabs.push(createWorkspaceTab(
                tab.url, tab.title, tab.faviconUrl || '', existing.tabs.length + newTabs.length
              ));
              existingUrls.add(tab.url);
              stats.tabs++;
            }
          }
          if (newTabs.length > 0) {
            existing.tabs = [...(existing.tabs || []), ...newTabs];
            existing.tabCount = existing.tabs.length;
            existing.updatedAt = Date.now();
          }
        }
      }

      await this._set({ workspaces: existingWorkspaces });
      return stats;
    }

    // Handle v1 legacy space/collection format
    if (Array.isArray(parsed.spaces)) {
      const existingWorkspaces = (await this._get('workspaces')).workspaces || {};
      const existingByName = {};
      for (const ws of Object.values(existingWorkspaces)) {
        existingByName[ws.name] = ws;
      }

      for (const importSpace of parsed.spaces) {
        if (!importSpace.name) continue;
        const collections = Array.isArray(importSpace.collections) ? importSpace.collections : [];

        if (collections.length === 0) {
          if (!existingByName[importSpace.name]) {
            const ws = createWorkspace(importSpace.name);
            existingWorkspaces[ws.id] = ws;
            existingByName[ws.name] = ws;
            stats.workspaces++;
          }
          continue;
        }

        for (const col of collections) {
          if (!col.name) continue;
          const wsName = `${importSpace.name} / ${col.name}`;
          const existing = existingByName[wsName];

          if (!existing) {
            const ws = createWorkspace(wsName);
            const tabs = (col.tabs || []).filter(t => t.url).map((t, i) =>
              createWorkspaceTab(t.url, t.title || t.url, t.faviconUrl || '', i)
            );
            ws.tabs = tabs;
            ws.tabCount = tabs.length;
            existingWorkspaces[ws.id] = ws;
            existingByName[wsName] = ws;
            stats.workspaces++;
            stats.tabs += tabs.length;
          } else {
            const existingUrls = new Set((existing.tabs || []).map(t => t.url));
            const newTabs = [];
            for (const tab of (col.tabs || [])) {
              if (tab.url && !existingUrls.has(tab.url)) {
                newTabs.push(createWorkspaceTab(
                  tab.url, tab.title || tab.url, tab.faviconUrl || '',
                  existing.tabs.length + newTabs.length
                ));
                existingUrls.add(tab.url);
                stats.tabs++;
              }
            }
            if (newTabs.length > 0) {
              existing.tabs = [...(existing.tabs || []), ...newTabs];
              existing.tabCount = existing.tabs.length;
              existing.updatedAt = Date.now();
            }
          }
        }
      }

      await this._set({ workspaces: existingWorkspaces });
      return stats;
    }

    throw new Error('Invalid Tab Manager export file.');
  }

  // ==================== MIGRATION ====================

  /**
   * One-time migration from legacy spaces+collections to workspaces
   * @returns {Promise<void>}
   */
  async migrateFromLegacy() {
    const data = await this._get(['spaces', 'collections', 'settings', 'workspaces']);
    const settings = data.settings || { ...DEFAULT_SETTINGS };

    // Skip if already migrated
    if (settings.migrationComplete) {
      return;
    }

    const spaces = data.spaces || {};
    const collections = data.collections || {};
    const workspaces = data.workspaces || {};

    for (const space of Object.values(spaces)) {
      const spaceCollectionIds = space.collections || [];
      const spaceCollections = spaceCollectionIds
        .map(cid => collections[cid])
        .filter(Boolean);

      if (spaceCollections.length === 0) {
        // Space with no collections → empty workspace
        const ws = createWorkspace(space.name);
        workspaces[ws.id] = ws;
      } else {
        for (const col of spaceCollections) {
          const wsName = `${space.name} / ${col.name}`;
          const ws = createWorkspace(wsName);
          const tabs = (col.tabs || []).filter(t => t.url).map((t, i) =>
            createWorkspaceTab(t.url, t.title || t.url, t.faviconUrl || '', i)
          );
          ws.tabs = tabs;
          ws.tabCount = tabs.length;
          workspaces[ws.id] = ws;
        }
      }
    }

    settings.migrationComplete = true;
    settings.activeWorkspaceId = null;

    await this._set({ workspaces, settings });
    await this._remove(['spaces', 'collections']);
  }

  // ==================== INITIALIZATION ====================

  /**
   * Initialize storage with default structure
   * @returns {Promise<void>}
   */
  async initialize() {
    const data = await this._get(['workspaces', 'settings']);

    const updates = {};

    if (!data.workspaces) {
      updates.workspaces = {};
    }

    if (!data.settings) {
      updates.settings = { ...DEFAULT_SETTINGS };
    }

    if (Object.keys(updates).length > 0) {
      await this._set(updates);
    }
  }
}
