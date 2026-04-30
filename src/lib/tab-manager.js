/**
 * Tab Manager for Chrome Extension
 * 
 * This module provides utilities for managing browser tabs:
 * - Capturing current open tabs
 * - Restoring tabs from saved collections
 * - Tab information retrieval
 * - Error handling for permissions and invalid URLs
 */

import { createWorkspaceTab, validateTabURL } from './data-models.js';

/**
 * TabManager class for handling browser tab operations
 */
export class TabManager {
  /**
   * Get information about a specific tab
   * @param {number} tabId - Chrome tab ID
   * @returns {Promise<Object|null>} Tab information or null if not found
   */
  async getTabInfo(tabId) {
    try {
      const tab = await chrome.tabs.get(tabId);
      return {
        id: tab.id,
        url: tab.url,
        title: tab.title,
        faviconUrl: tab.favIconUrl || '',
        windowId: tab.windowId,
        index: tab.index
      };
    } catch (error) {
      console.error(`Failed to get tab info for tab ${tabId}:`, error);
      return null;
    }
  }

  /**
   * Get all tabs in the current window
   * @param {Object} options - Options for tab capture
   * @param {boolean} options.currentWindowOnly - Only capture tabs from current window (default: true)
   * @param {boolean} options.includeSpecialUrls - Include chrome:// and other special URLs (default: false)
   * @returns {Promise<Array>} Array of tab objects
   */
  async getCurrentTabs(options = {}) {
    const {
      currentWindowOnly = true,
      includeSpecialUrls = false
    } = options;

    try {
      // Query tabs based on options
      const queryInfo = currentWindowOnly ? { currentWindow: true } : {};
      const chromeTabs = await chrome.tabs.query(queryInfo);

      // Filter and transform tabs
      const tabs = [];
      
      for (let i = 0; i < chromeTabs.length; i++) {
        const tab = chromeTabs[i];
        
        // Skip tabs without URLs (shouldn't happen, but be safe)
        if (!tab.url) {
          continue;
        }

        // Filter special URLs if requested
        if (!includeSpecialUrls) {
          const url = tab.url.toLowerCase();
          if (url.startsWith('chrome://') || 
              url.startsWith('chrome-extension://') ||
              url.startsWith('edge://') ||
              url.startsWith('about:')) {
            continue;
          }
        }

        // Validate URL
        const validation = validateTabURL(tab.url);
        if (!validation.valid) {
          console.warn(`Skipping invalid URL: ${tab.url}`, validation.error);
          continue;
        }

        // Create tab object with order preserved
        try {
          const tabObj = createWorkspaceTab(
            tab.url,
            tab.title || 'Untitled',
            tab.favIconUrl || '',
            i
          );
          tabs.push(tabObj);
        } catch (error) {
          console.error(`Failed to create tab object for ${tab.url}:`, error);
          continue;
        }
      }

      return tabs;
    } catch (error) {
      // Handle permission errors
      if (error.message && error.message.includes('permission')) {
        throw new Error('Permission denied: Unable to access tabs. Please ensure the extension has the "tabs" permission.');
      }
      
      console.error('Failed to get current tabs:', error);
      throw new Error(`Failed to capture tabs: ${error.message}`);
    }
  }

  /**
   * Capture current tabs (alias for getCurrentTabs for backward compatibility)
   * @param {Object} options - Options for tab capture
   * @returns {Promise<Array>} Array of tab objects
   */
  async captureCurrentTabs(options = {}) {
    return this.getCurrentTabs(options);
  }

  /**
   * Restore tabs from a saved collection
   * @param {Array} tabs - Array of tab objects to restore
   * @param {Object} options - Options for tab restoration
   * @param {boolean} options.inNewWindow - Open tabs in a new window (default: false)
   * @param {boolean} options.focusFirst - Focus the first restored tab (default: true)
   * @param {boolean} options.closeCurrentTab - Close the current tab after restoring (default: false)
   * @returns {Promise<Object>} Result object with success count and errors
   */
  async restoreTabs(tabs, options = {}) {
    const {
      inNewWindow = false,
      focusFirst = true,
      closeCurrentTab = false
    } = options;

    if (!Array.isArray(tabs) || tabs.length === 0) {
      throw new Error('No tabs to restore');
    }

    const result = {
      successCount: 0,
      failedCount: 0,
      errors: [],
      createdTabIds: []
    };

    try {
      // Sort tabs by order to preserve original sequence
      const sortedTabs = [...tabs].sort((a, b) => (a.order || 0) - (b.order || 0));

      // Create window if requested
      let windowId = null;
      if (inNewWindow) {
        const newWindow = await chrome.windows.create({ focused: true });
        windowId = newWindow.id;
        
        // Close the default new tab that gets created
        if (newWindow.tabs && newWindow.tabs.length > 0) {
          await chrome.tabs.remove(newWindow.tabs[0].id);
        }
      }

      // Restore each tab
      for (let i = 0; i < sortedTabs.length; i++) {
        const tab = sortedTabs[i];
        
        try {
          // Validate URL before attempting to open
          const validation = validateTabURL(tab.url);
          if (!validation.valid) {
            result.failedCount++;
            result.errors.push({
              url: tab.url,
              error: validation.error
            });
            continue;
          }

          // Create tab options
          const createOptions = {
            url: tab.url,
            active: focusFirst && i === 0
          };

          if (windowId) {
            createOptions.windowId = windowId;
          }

          // Create the tab
          const createdTab = await chrome.tabs.create(createOptions);
          result.createdTabIds.push(createdTab.id);
          result.successCount++;

          // Discard non-active tabs to put them in sleep state
          if (!(focusFirst && i === 0)) {
            try {
              await chrome.tabs.discard(createdTab.id);
            } catch (e) {
              // Tab may not be discardable yet
            }
          }

        } catch (error) {
          result.failedCount++;
          result.errors.push({
            url: tab.url,
            error: error.message
          });
          console.error(`Failed to restore tab ${tab.url}:`, error);
        }
      }

      // Close current tab if requested and restoration was successful
      if (closeCurrentTab && result.successCount > 0) {
        try {
          const currentTab = await chrome.tabs.query({ active: true, currentWindow: true });
          if (currentTab.length > 0) {
            await chrome.tabs.remove(currentTab[0].id);
          }
        } catch (error) {
          console.warn('Failed to close current tab:', error);
        }
      }

      return result;

    } catch (error) {
      // Handle permission errors
      if (error.message && error.message.includes('permission')) {
        throw new Error('Permission denied: Unable to create tabs. Please ensure the extension has the "tabs" permission.');
      }
      
      console.error('Failed to restore tabs:', error);
      throw new Error(`Failed to restore tabs: ${error.message}`);
    }
  }

  /**
   * Close multiple tabs by their IDs
   * @param {Array<number>} tabIds - Array of Chrome tab IDs to close
   * @returns {Promise<Object>} Result object with success and failure counts
   */
  async closeTabs(tabIds) {
    if (!Array.isArray(tabIds) || tabIds.length === 0) {
      return { successCount: 0, failedCount: 0 };
    }

    try {
      await chrome.tabs.remove(tabIds);
      return { successCount: tabIds.length, failedCount: 0 };
    } catch (error) {
      console.error('Failed to close tabs:', error);
      return { successCount: 0, failedCount: tabIds.length, error: error.message };
    }
  }

  /**
   * Focus a specific tab
   * @param {number} tabId - Chrome tab ID to focus
   * @returns {Promise<boolean>} True if successful, false otherwise
   */
  async focusTab(tabId) {
    try {
      await chrome.tabs.update(tabId, { active: true });
      const tab = await chrome.tabs.get(tabId);
      await chrome.windows.update(tab.windowId, { focused: true });
      return true;
    } catch (error) {
      console.error(`Failed to focus tab ${tabId}:`, error);
      return false;
    }
  }
}

// Export a singleton instance for convenience
export const tabManager = new TabManager();
