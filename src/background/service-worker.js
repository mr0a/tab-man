/**
 * Background Service Worker for Tab Manager Extension
 * 
 * Responsibilities:
 * - Initialize extension and run migration on install/update
 * - Handle workspace messages (ACTIVATE, DEACTIVATE, SYNC_NOW)
 * - Sync browser tabs to active workspace via WorkspaceSync engine
 * - Broadcast workspace changes to UI
 */

import { StorageManager } from '../lib/storage.js';
import { WorkspaceSync } from '../lib/workspace-sync.js';

const storageManager = new StorageManager();
const workspaceSync = new WorkspaceSync();
let autoSyncEnabled = false;

// Load auto-sync setting on init
storageManager.getAutoSyncEnabled().then(enabled => {
  autoSyncEnabled = enabled;
}).catch(() => {});

// ==================== INSTALLATION & INITIALIZATION ====================

chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('Tab Manager installed/updated:', details.reason);

  try {
    // Run migration from legacy spaces/collections if needed
    await storageManager.migrateFromLegacy();

    // Ensure default storage structure exists
    await storageManager.initialize();

    // Resume sync if there was an active workspace
    const activeId = await storageManager.getActiveWorkspace();
    if (activeId) {
      workspaceSync.start(activeId);
    }

    console.log('Extension initialization complete');
  } catch (error) {
    console.error('Error during extension initialization:', error);
  }
});

// ==================== STARTUP ====================

chrome.runtime.onStartup.addListener(async () => {
  console.log('Browser started, restoring workspace sync');

  try {
    await storageManager.initialize();
    const activeId = await storageManager.getActiveWorkspace();
    if (activeId) {
      workspaceSync.start(activeId);
    }
  } catch (error) {
    console.error('Error during startup:', error);
  }
});

// ==================== MESSAGE HANDLING ====================

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Received message:', message.type);

  (async () => {
    try {
      switch (message.type) {
        case 'ACTIVATE_WORKSPACE':
          await handleActivateWorkspace(message.workspaceId, sendResponse);
          break;

        case 'DEACTIVATE_WORKSPACE':
          await handleDeactivateWorkspace(sendResponse);
          break;

        case 'SYNC_NOW':
          await handleSyncNow(sendResponse);
          break;

        case 'SET_AUTO_SYNC':
          await handleSetAutoSync(message.enabled, sendResponse);
          break;

        case 'PING':
          sendResponse({ success: true, message: 'pong' });
          break;

        default:
          console.warn('Unknown message type:', message.type);
          sendResponse({ success: false, error: 'Unknown message type' });
      }
    } catch (error) {
      console.error('Error handling message:', error);
      sendResponse({ success: false, error: error.message });
    }
  })();

  return true;
});

// ==================== MESSAGE HANDLERS ====================

async function handleActivateWorkspace(workspaceId, sendResponse) {
  if (!workspaceId) {
    sendResponse({ success: false, error: 'Workspace ID is required' });
    return;
  }

  const workspace = await storageManager.getWorkspace(workspaceId);
  if (!workspace) {
    sendResponse({ success: false, error: 'Workspace not found' });
    return;
  }

  // Pause sync to prevent loops during tab close/open
  workspaceSync.pause();

  try {
    // Save current tabs to the currently active workspace before switching
    if (workspaceSync.isActive()) {
      await workspaceSync.forceSync();
    }

    // Set new active workspace in storage
    await storageManager.setActiveWorkspace(workspaceId);

    // Get the last focused window to operate on
    const focusedWindow = await chrome.windows.getLastFocused();
    const targetWindowId = focusedWindow.id;

    // Close existing non-extension tabs in target window
    const currentTabs = await chrome.tabs.query({ windowId: targetWindowId });
    const tabsToClose = currentTabs.filter(t =>
      t.url &&
      !t.url.startsWith('chrome://') &&
      !t.url.startsWith('chrome-extension://') &&
      t.url !== 'about:blank'
    );

    // Open workspace tabs first (so window doesn't close when all tabs removed)
    const workspaceTabs = workspace.tabs || [];
    const sortedTabs = [...workspaceTabs]
      .filter(t => t.url && t.url !== 'about:blank' && !t.url.startsWith('chrome://'))
      .sort((a, b) => (a.order || 0) - (b.order || 0));

    for (let i = 0; i < sortedTabs.length; i++) {
      try {
        await chrome.tabs.create({
          url: sortedTabs[i].url,
          active: i === 0,
          windowId: targetWindowId
        });
      } catch (e) {
        console.warn('Failed to create tab:', sortedTabs[i].url, e.message);
      }
    }

    // Now close old tabs (after new ones are created to prevent window from closing)
    if (tabsToClose.length > 0) {
      await chrome.tabs.remove(tabsToClose.map(t => t.id));
    }

    // Start sync for new workspace and resume
    workspaceSync.start(workspaceId);
    workspaceSync.resume();

    // Broadcast activation
    broadcastToNewTabPages({
      type: 'WORKSPACE_ACTIVATED',
      workspaceId,
      tabCount: sortedTabs.length
    });

    sendResponse({ success: true });
  } catch (error) {
    workspaceSync.resume();
    throw error;
  }
}

async function handleDeactivateWorkspace(sendResponse) {
  if (workspaceSync.isActive()) {
    await workspaceSync.forceSync();
  }

  workspaceSync.stop();
  await storageManager.setActiveWorkspace(null);

  broadcastToNewTabPages({ type: 'WORKSPACE_DEACTIVATED' });
  sendResponse({ success: true });
}

async function handleSyncNow(sendResponse) {
  if (!workspaceSync.isActive()) {
    sendResponse({ success: false, error: 'No active workspace' });
    return;
  }

  const result = await workspaceSync.forceSync();

  broadcastToNewTabPages({
    type: 'WORKSPACE_SYNCED',
    workspaceId: workspaceSync._activeWorkspaceId,
    tabCount: result.tabCount
  });

  sendResponse({ success: true, tabCount: result.tabCount });
}

async function handleSetAutoSync(enabled, sendResponse) {
  autoSyncEnabled = !!enabled;
  console.log('[ServiceWorker] Auto-sync set to:', autoSyncEnabled);
  sendResponse({ success: true });
}

// ==================== TAB EVENT LISTENERS ====================

chrome.tabs.onCreated.addListener((tab) => {
  if (workspaceSync.isActive()) {
    workspaceSync.scheduleSync();
    broadcastToNewTabPages({
      type: 'TABS_CHANGED',
      action: 'added',
      workspaceId: workspaceSync._activeWorkspaceId,
      tabId: tab.id ? String(tab.id) : null
    });
  }
});

chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
  if (workspaceSync.isActive()) {
    workspaceSync.scheduleSync();
    broadcastToNewTabPages({
      type: 'TABS_CHANGED',
      action: 'removed',
      workspaceId: workspaceSync._activeWorkspaceId,
      tabId: String(tabId)
    });
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && workspaceSync.isActive()) {
    workspaceSync.scheduleSync();
    broadcastToNewTabPages({
      type: 'TABS_CHANGED',
      action: 'updated',
      workspaceId: workspaceSync._activeWorkspaceId,
      tabId: String(tabId)
    });
  }
});

chrome.tabs.onMoved.addListener((tabId, moveInfo) => {
  if (workspaceSync.isActive()) {
    workspaceSync.scheduleSync();
    broadcastToNewTabPages({
      type: 'TABS_CHANGED',
      action: 'reordered',
      workspaceId: workspaceSync._activeWorkspaceId,
      tabId: String(tabId)
    });
  }
});

// ==================== STORAGE CHANGE LISTENER ====================

chrome.storage.onChanged.addListener((changes, areaName) => {
  if (areaName === 'local') {
    broadcastToNewTabPages({
      type: 'STORAGE_CHANGED',
      changes,
      areaName
    });
  }
});

// ==================== LIFECYCLE ====================

chrome.runtime.onSuspend.addListener(() => {
  console.log('Service worker suspending');
  // Force sync before suspension if active
  if (workspaceSync.isActive()) {
    workspaceSync.forceSync().catch(err =>
      console.error('Sync on suspend failed:', err)
    );
  }
});

// ==================== UTILITY FUNCTIONS ====================

async function broadcastToNewTabPages(message) {
  try {
    const tabs = await chrome.tabs.query({});
    const newTabPages = tabs.filter(tab =>
      tab.url && tab.url.includes('newtab.html')
    );

    for (const tab of newTabPages) {
      try {
        await chrome.tabs.sendMessage(tab.id, message);
      } catch (error) {
        // Tab might be closed or not ready
      }
    }
  } catch (error) {
    console.error('Error broadcasting:', error);
  }
}

// ==================== ERROR HANDLING ====================

self.addEventListener('error', (event) => {
  console.error('Unhandled error in service worker:', event.error);
});

self.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
});

console.log('Tab Manager Service Worker loaded');

