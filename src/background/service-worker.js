/**
 * Background Service Worker for Tab Manager Extension
 * 
 * Responsibilities:
 * - Initialize extension on install
 * - Handle communication from new tab pages
 * - Broadcast storage changes to all open new tab pages
 * - Manage extension lifecycle events
 */

// ==================== INSTALLATION & INITIALIZATION ====================

/**
 * Initialize extension on install or update
 */
chrome.runtime.onInstalled.addListener(async (details) => {
  console.log('Tab Manager Extension installed/updated:', details.reason);
  
  try {
    // Initialize default storage structure on first install
    const data = await chrome.storage.sync.get(['spaces', 'collections', 'settings']);
    
    const updates = {};
    
    // Initialize spaces if not present
    if (!data.spaces) {
      updates.spaces = {};
      console.log('Initializing spaces storage');
    }
    
    // Initialize collections if not present
    if (!data.collections) {
      updates.collections = {};
      console.log('Initializing collections storage');
    }
    
    // Initialize settings with default theme if not present
    if (!data.settings) {
      updates.settings = {
        activeSpaceId: null,
        activeCollectionId: null,
        theme: 'light'
      };
      console.log('Initializing settings with default theme: light');
    }
    
    // Save initialization data if needed
    if (Object.keys(updates).length > 0) {
      await chrome.storage.sync.set(updates);
      console.log('Default storage structure initialized');
    }
    
    // Log installation reason
    if (details.reason === 'install') {
      console.log('Extension installed for the first time');
    } else if (details.reason === 'update') {
      console.log('Extension updated from version:', details.previousVersion);
    }
  } catch (error) {
    console.error('Error during extension initialization:', error);
  }
});

// ==================== MESSAGE HANDLING ====================

/**
 * Handle messages from new tab pages and other extension components
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Received message:', message.type, 'from:', sender.tab?.id || 'extension');
  
  // Handle async operations
  (async () => {
    try {
      switch (message.type) {
        case 'GET_STORAGE':
          // Retrieve storage data
          const keys = message.keys || null;
          const data = await chrome.storage.sync.get(keys);
          sendResponse({ success: true, data });
          break;
          
        case 'SET_STORAGE':
          // Update storage data
          if (message.data) {
            await chrome.storage.sync.set(message.data);
            
            // Broadcast change to all new tab pages
            broadcastToNewTabPages({
              type: 'STORAGE_UPDATED',
              keys: Object.keys(message.data)
            });
            
            sendResponse({ success: true });
          } else {
            sendResponse({ success: false, error: 'No data provided' });
          }
          break;
          
        case 'CLEAR_STORAGE':
          // Clear all storage (for debugging/reset)
          await chrome.storage.sync.clear();
          
          // Reinitialize default structure
          await chrome.storage.sync.set({
            spaces: {},
            collections: {},
            settings: {
              activeSpaceId: null,
              activeCollectionId: null,
              theme: 'light'
            }
          });
          
          // Broadcast to all new tab pages
          broadcastToNewTabPages({
            type: 'STORAGE_CLEARED'
          });
          
          sendResponse({ success: true });
          break;
          
        case 'PING':
          // Health check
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
  
  // Return true to indicate async response
  return true;
});

// ==================== STORAGE CHANGE LISTENER ====================

/**
 * Listen for storage changes and broadcast to all new tab pages
 */
chrome.storage.onChanged.addListener((changes, areaName) => {
  console.log('Storage changed in area:', areaName, 'Changes:', Object.keys(changes));
  
  // Only handle sync storage changes
  if (areaName === 'sync') {
    // Broadcast changes to all new tab pages for real-time sync
    broadcastToNewTabPages({
      type: 'STORAGE_CHANGED',
      changes: changes,
      areaName: areaName
    });
  }
});

// ==================== TAB UPDATE LISTENER ====================

/**
 * Listen for tab updates to keep UI in sync
 * This helps detect when tabs are opened/closed/modified
 */
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  // Only broadcast when tab is fully loaded
  if (changeInfo.status === 'complete') {
    console.log('Tab updated:', tabId, tab.title);
    
    // Notify new tab pages that tabs have changed
    broadcastToNewTabPages({
      type: 'TAB_UPDATED',
      tabId: tabId,
      url: tab.url,
      title: tab.title
    });
  }
});

/**
 * Listen for tab creation
 */
chrome.tabs.onCreated.addListener((tab) => {
  console.log('Tab created:', tab.id);
  
  broadcastToNewTabPages({
    type: 'TAB_CREATED',
    tabId: tab.id
  });
});

/**
 * Listen for tab removal
 */
chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
  console.log('Tab removed:', tabId);
  
  broadcastToNewTabPages({
    type: 'TAB_REMOVED',
    tabId: tabId
  });
});

// ==================== EXTENSION LIFECYCLE ====================

/**
 * Handle extension startup
 */
chrome.runtime.onStartup.addListener(() => {
  console.log('Browser started, Tab Manager Extension active');
});

/**
 * Handle extension suspension (for cleanup if needed)
 */
chrome.runtime.onSuspend.addListener(() => {
  console.log('Extension suspending, performing cleanup');
  // Perform any necessary cleanup here
});

// ==================== UTILITY FUNCTIONS ====================

/**
 * Broadcast a message to all open new tab pages
 * @param {Object} message - Message to broadcast
 */
async function broadcastToNewTabPages(message) {
  try {
    // Get all tabs
    const tabs = await chrome.tabs.query({});
    
    // Filter for new tab pages (chrome-extension:// URLs with newtab.html)
    const newTabPages = tabs.filter(tab => 
      tab.url && tab.url.includes('newtab.html')
    );
    
    console.log(`Broadcasting to ${newTabPages.length} new tab page(s)`);
    
    // Send message to each new tab page
    for (const tab of newTabPages) {
      try {
        await chrome.tabs.sendMessage(tab.id, message);
      } catch (error) {
        // Tab might be closed or not ready, ignore error
        console.debug('Could not send message to tab:', tab.id, error.message);
      }
    }
  } catch (error) {
    console.error('Error broadcasting to new tab pages:', error);
  }
}

// ==================== ERROR HANDLING ====================

/**
 * Global error handler for unhandled errors
 */
self.addEventListener('error', (event) => {
  console.error('Unhandled error in service worker:', event.error);
});

/**
 * Global handler for unhandled promise rejections
 */
self.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection in service worker:', event.reason);
});

console.log('Tab Manager Service Worker loaded');
