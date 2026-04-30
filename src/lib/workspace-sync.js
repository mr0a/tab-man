/**
 * Workspace Sync Engine
 * 
 * Manages real-time synchronization of browser tabs with the active workspace.
 * Uses debounced writes (1s) with pause/resume lock during workspace switches.
 */

import { StorageManager } from './storage.js';
import { createWorkspaceTab, validateTabURL } from './data-models.js';

const DEBOUNCE_DELAY = 1000;

export class WorkspaceSync {
  constructor() {
    this.storageManager = new StorageManager();
    this._activeWorkspaceId = null;
    this._paused = false;
    this._debounceTimer = null;
    this._pendingSync = false;
    this._activationGracePeriod = null;
  }

  /**
   * Start syncing tabs for a workspace
   * @param {string} workspaceId
   */
  start(workspaceId) {
    this._activeWorkspaceId = workspaceId;
    this._paused = false;
    this._pendingSync = false;
    // Skip syncs for a short period after activation to let tabs load
    this._activationGracePeriod = Date.now() + 3000;
    console.log('[WorkspaceSync] Started for workspace:', workspaceId);
  }

  /**
   * Stop syncing entirely
   */
  stop() {
    this._activeWorkspaceId = null;
    this._paused = false;
    this._pendingSync = false;
    if (this._debounceTimer) {
      clearTimeout(this._debounceTimer);
      this._debounceTimer = null;
    }
    console.log('[WorkspaceSync] Stopped');
  }

  /**
   * Pause sync (during workspace activation to prevent sync loops)
   */
  pause() {
    this._paused = true;
    if (this._debounceTimer) {
      clearTimeout(this._debounceTimer);
      this._debounceTimer = null;
    }
    console.log('[WorkspaceSync] Paused');
  }

  /**
   * Resume sync after activation completes
   */
  resume() {
    this._paused = false;
    if (this._pendingSync) {
      this._pendingSync = false;
      this._scheduleSync();
    }
    console.log('[WorkspaceSync] Resumed');
  }

  /**
   * Whether sync is currently active
   */
  isActive() {
    return this._activeWorkspaceId !== null;
  }

  /**
   * Schedule a debounced sync
   */
  scheduleSync() {
    if (!this._activeWorkspaceId) return;

    if (this._paused) {
      this._pendingSync = true;
      return;
    }

    this._scheduleSync();
  }

  /**
   * Force an immediate sync flush
   * @returns {Promise<{tabCount: number}>}
   */
  async forceSync() {
    if (this._debounceTimer) {
      clearTimeout(this._debounceTimer);
      this._debounceTimer = null;
    }
    return this._doSync();
  }

  /** @private */
  _scheduleSync() {
    if (this._debounceTimer) {
      clearTimeout(this._debounceTimer);
    }
    this._debounceTimer = setTimeout(() => {
      this._debounceTimer = null;
      this._doSync().catch(err => {
        console.error('[WorkspaceSync] Sync error:', err);
      });
    }, DEBOUNCE_DELAY);
  }

  /**
   * Perform the actual sync: capture current browser tabs and save to workspace
   * @private
   * @returns {Promise<{tabCount: number}>}
   */
  async _doSync() {
    const workspaceId = this._activeWorkspaceId;
    if (!workspaceId || this._paused) {
      return { tabCount: 0 };
    }

    // Don't sync during activation grace period (tabs still loading)
    if (this._activationGracePeriod && Date.now() < this._activationGracePeriod) {
      console.log('[WorkspaceSync] Skipping sync during grace period');
      return { tabCount: 0 };
    }
    this._activationGracePeriod = null;

    try {
      const focusedWindow = await chrome.windows.getLastFocused();
      const chromeTabs = await chrome.tabs.query({ windowId: focusedWindow.id });

      const tabs = [];
      for (let i = 0; i < chromeTabs.length; i++) {
        const tab = chromeTabs[i];
        if (!tab.url) continue;

        const url = tab.url.toLowerCase();
        if (url.startsWith('chrome://') ||
            url.startsWith('chrome-extension://') ||
            url.startsWith('edge://') ||
            url.startsWith('about:')) {
          continue;
        }

        const validation = validateTabURL(tab.url);
        if (!validation.valid) continue;

        try {
          tabs.push(createWorkspaceTab(
            tab.url,
            tab.title || 'Untitled',
            tab.favIconUrl || '',
            i
          ));
        } catch (e) {
          // Skip invalid tabs
        }
      }

      await this.storageManager.updateWorkspaceTabs(workspaceId, tabs);
      console.log(`[WorkspaceSync] Synced ${tabs.length} tabs to workspace ${workspaceId}`);
      return { tabCount: tabs.length };
    } catch (error) {
      console.error('[WorkspaceSync] Failed to sync:', error);
      throw error;
    }
  }
}
