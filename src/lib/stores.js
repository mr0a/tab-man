/**
 * Svelte Stores for Tab Manager Extension
 * 
 * This module provides:
 * - Writable stores for reactive state management
 * - Derived stores for computed values
 * - Store action functions for data operations
 * - Integration with StorageManager and TabManager
 */

import { writable, derived, get } from 'svelte/store';
import { StorageManager } from './storage.js';
import { TabManager } from './tab-manager.js';

// ==================== WRITABLE STORES ====================

/**
 * Store for all spaces
 * @type {import('svelte/store').Writable<Array>}
 */
export const spaces = writable([]);

/**
 * Store for all collections
 * @type {import('svelte/store').Writable<Array>}
 */
export const collections = writable([]);

/**
 * Store for active space ID
 * @type {import('svelte/store').Writable<string|null>}
 */
export const activeSpaceId = writable(null);

/**
 * Store for active collection ID
 * @type {import('svelte/store').Writable<string|null>}
 */
export const activeCollectionId = writable(null);

/**
 * Store for current tabs (tabs being viewed/managed)
 * @type {import('svelte/store').Writable<Array>}
 */
export const currentTabs = writable([]);

/**
 * Store for theme setting
 * @type {import('svelte/store').Writable<string>}
 */
export const theme = writable('light');

/**
 * Store for left sidebar collapsed state
 * @type {import('svelte/store').Writable<boolean>}
 */
export const leftSidebarCollapsed = writable(false);

/**
 * Store for right sidebar collapsed state
 * @type {import('svelte/store').Writable<boolean>}
 */
export const rightSidebarCollapsed = writable(false);

// ==================== DERIVED STORES ====================

/**
 * Derived store for the active space object
 * @type {import('svelte/store').Readable<Object|null>}
 */
export const activeSpace = derived(
  [spaces, activeSpaceId],
  ([$spaces, $activeSpaceId]) => {
    if (!$activeSpaceId) return null;
    return $spaces.find(s => s.id === $activeSpaceId) || null;
  }
);

/**
 * Derived store for the active collection object
 * @type {import('svelte/store').Readable<Object|null>}
 */
export const activeCollection = derived(
  [collections, activeCollectionId],
  ([$collections, $activeCollectionId]) => {
    if (!$activeCollectionId) return null;
    return $collections.find(c => c.id === $activeCollectionId) || null;
  }
);

/**
 * Derived store for collections belonging to the active space
 * @type {import('svelte/store').Readable<Array>}
 */
export const activeCollections = derived(
  [collections, activeSpaceId],
  ([$collections, $activeSpaceId]) => {
    if (!$activeSpaceId) return [];
    return $collections.filter(c => c.spaceId === $activeSpaceId);
  }
);

// ==================== STORE ACTION FUNCTIONS ====================

// Create singleton instances
const storageManager = new StorageManager();
const tabManager = new TabManager();

// -------------------- INITIALIZATION --------------------

/**
 * Load all data from storage
 * @returns {Promise<void>}
 */
export async function loadAllData() {
  try {
    await Promise.all([
      loadSpaces(),
      loadCollections(),
      loadActiveSpace(),
      loadActiveCollection(),
      loadTheme(),
      loadSidebarStates()
    ]);
  } catch (error) {
    console.error('Failed to load data:', error);
    throw error;
  }
}

/**
 * Load spaces from storage
 * @returns {Promise<void>}
 */
export async function loadSpaces() {
  try {
    const allSpaces = await storageManager.getAllSpaces();
    spaces.set(allSpaces);
  } catch (error) {
    console.error('Failed to load spaces:', error);
    throw error;
  }
}

/**
 * Load collections from storage
 * @returns {Promise<void>}
 */
export async function loadCollections() {
  try {
    // Get all collections by fetching storage directly
    const data = await storageManager._get('collections');
    const collectionsObj = data.collections || {};
    const allCollections = Object.values(collectionsObj);
    collections.set(allCollections);
  } catch (error) {
    console.error('Failed to load collections:', error);
    throw error;
  }
}

/**
 * Load active space ID from storage
 * @returns {Promise<void>}
 */
export async function loadActiveSpace() {
  try {
    const spaceId = await storageManager.getActiveSpace();
    activeSpaceId.set(spaceId);
  } catch (error) {
    console.error('Failed to load active space:', error);
    throw error;
  }
}

/**
 * Load active collection ID from storage
 * @returns {Promise<void>}
 */
export async function loadActiveCollection() {
  try {
    const collectionId = await storageManager.getActiveCollection();
    activeCollectionId.set(collectionId);
  } catch (error) {
    console.error('Failed to load active collection:', error);
    throw error;
  }
}

/**
 * Load theme from storage
 * @returns {Promise<void>}
 */
export async function loadTheme() {
  try {
    const savedTheme = await storageManager.getTheme();
    theme.set(savedTheme || 'light'); // Default to 'light' if not set
  } catch (error) {
    console.error('Failed to load theme:', error);
    theme.set('light'); // Fallback to light theme on error
  }
}

/**
 * Load sidebar states from storage
 * @returns {Promise<void>}
 */
export async function loadSidebarStates() {
  try {
    const states = await storageManager.getSidebarStates();
    leftSidebarCollapsed.set(states.leftCollapsed);
    rightSidebarCollapsed.set(states.rightCollapsed);
  } catch (error) {
    console.error('Failed to load sidebar states:', error);
    // Fallback to default states (both expanded)
    leftSidebarCollapsed.set(false);
    rightSidebarCollapsed.set(false);
  }
}

// -------------------- SPACE ACTIONS --------------------

/**
 * Create a new space
 * @param {string} name - Space name
 * @returns {Promise<Object>} Created space object
 */
export async function createSpace(name) {
  try {
    const newSpace = await storageManager.createSpace(name);
    spaces.update(s => [...s, newSpace]);
    
    // Set as active space if it's the first one
    const currentSpaces = get(spaces);
    if (currentSpaces.length === 1) {
      await setActiveSpace(newSpace.id);
    }
    
    return newSpace;
  } catch (error) {
    console.error('Failed to create space:', error);
    throw error;
  }
}

/**
 * Update a space
 * @param {string} spaceId - Space ID
 * @param {Object} updates - Fields to update
 * @returns {Promise<Object>} Updated space object
 */
export async function updateSpace(spaceId, updates) {
  try {
    const updatedSpace = await storageManager.updateSpace(spaceId, updates);
    spaces.update(s => s.map(space => 
      space.id === spaceId ? updatedSpace : space
    ));
    return updatedSpace;
  } catch (error) {
    console.error('Failed to update space:', error);
    throw error;
  }
}

/**
 * Delete a space
 * @param {string} spaceId - Space ID
 * @returns {Promise<void>}
 */
export async function deleteSpace(spaceId) {
  try {
    await storageManager.deleteSpace(spaceId);
    
    // Update stores
    spaces.update(s => s.filter(space => space.id !== spaceId));
    collections.update(c => c.filter(col => col.spaceId !== spaceId));
    
    // Clear active space if it was deleted
    const currentActiveSpaceId = get(activeSpaceId);
    if (currentActiveSpaceId === spaceId) {
      activeSpaceId.set(null);
      activeCollectionId.set(null);
    }
  } catch (error) {
    console.error('Failed to delete space:', error);
    throw error;
  }
}

/**
 * Set active space
 * @param {string|null} spaceId - Space ID or null
 * @returns {Promise<void>}
 */
export async function setActiveSpace(spaceId) {
  try {
    await storageManager.setActiveSpace(spaceId);
    activeSpaceId.set(spaceId);
    
    // Clear active collection when changing space
    if (spaceId === null) {
      activeCollectionId.set(null);
    }
  } catch (error) {
    console.error('Failed to set active space:', error);
    throw error;
  }
}

// -------------------- COLLECTION ACTIONS --------------------

/**
 * Create a new collection
 * @param {string} spaceId - Parent space ID
 * @param {string} name - Collection name
 * @returns {Promise<Object>} Created collection object
 */
export async function createCollection(spaceId, name) {
  try {
    const newCollection = await storageManager.createCollection(spaceId, name);
    collections.update(c => [...c, newCollection]);
    
    // Update the space's collections array in the store
    spaces.update(s => s.map(space => {
      if (space.id === spaceId) {
        return {
          ...space,
          collections: [...(space.collections || []), newCollection.id],
          updatedAt: Date.now()
        };
      }
      return space;
    }));
    
    // Set as active collection if it's the first one in the active space
    const currentActiveSpaceId = get(activeSpaceId);
    if (currentActiveSpaceId === spaceId) {
      const activeColls = get(activeCollections);
      if (activeColls.length === 1) {
        await setActiveCollection(newCollection.id);
      }
    }
    
    return newCollection;
  } catch (error) {
    console.error('Failed to create collection:', error);
    throw error;
  }
}

/**
 * Update a collection
 * @param {string} collectionId - Collection ID
 * @param {Object} updates - Fields to update
 * @returns {Promise<Object>} Updated collection object
 */
export async function updateCollection(collectionId, updates) {
  try {
    const updatedCollection = await storageManager.updateCollection(collectionId, updates);
    collections.update(c => c.map(col => 
      col.id === collectionId ? updatedCollection : col
    ));
    return updatedCollection;
  } catch (error) {
    console.error('Failed to update collection:', error);
    throw error;
  }
}

/**
 * Delete a collection
 * @param {string} collectionId - Collection ID
 * @returns {Promise<void>}
 */
export async function deleteCollection(collectionId) {
  try {
    // Get the collection to find its space
    const collection = get(collections).find(c => c.id === collectionId);
    if (!collection) {
      throw new Error('Collection not found');
    }
    
    await storageManager.deleteCollection(collectionId);
    
    // Update stores
    collections.update(c => c.filter(col => col.id !== collectionId));
    
    // Update the space's collections array in the store
    spaces.update(s => s.map(space => {
      if (space.id === collection.spaceId) {
        return {
          ...space,
          collections: (space.collections || []).filter(id => id !== collectionId),
          updatedAt: Date.now()
        };
      }
      return space;
    }));
    
    // Clear active collection if it was deleted
    const currentActiveCollectionId = get(activeCollectionId);
    if (currentActiveCollectionId === collectionId) {
      activeCollectionId.set(null);
    }
  } catch (error) {
    console.error('Failed to delete collection:', error);
    throw error;
  }
}

/**
 * Set active collection
 * @param {string|null} collectionId - Collection ID or null
 * @returns {Promise<void>}
 */
export async function setActiveCollection(collectionId) {
  try {
    await storageManager.setActiveCollection(collectionId);
    activeCollectionId.set(collectionId);
    
    // Load tabs for the active collection
    if (collectionId) {
      const collection = get(collections).find(c => c.id === collectionId);
      if (collection) {
        currentTabs.set(collection.tabs || []);
      }
    } else {
      currentTabs.set([]);
    }
  } catch (error) {
    console.error('Failed to set active collection:', error);
    throw error;
  }
}

// -------------------- TAB ACTIONS --------------------

/**
 * Save current browser tabs to the active collection
 * @param {Object} options - Options for tab capture
 * @returns {Promise<Object>} Result object with saved tabs
 */
export async function saveCurrentTabs(options = {}) {
  try {
    const collectionId = get(activeCollectionId);
    if (!collectionId) {
      throw new Error('No active collection selected');
    }
    
    // Capture current tabs from browser
    const tabs = await tabManager.getCurrentTabs(options);
    
    if (tabs.length === 0) {
      throw new Error('No tabs to save');
    }
    
    // Add tabs to collection
    const updatedCollection = await storageManager.addTabsToCollection(collectionId, tabs);
    
    // Update collections store
    collections.update(c => c.map(col => 
      col.id === collectionId ? updatedCollection : col
    ));
    
    // Update current tabs
    currentTabs.set(updatedCollection.tabs || []);
    
    return {
      success: true,
      count: tabs.length,
      tabs: updatedCollection.tabs
    };
  } catch (error) {
    console.error('Failed to save current tabs:', error);
    throw error;
  }
}

/**
 * Restore tabs from the active collection
 * @param {Object} options - Options for tab restoration
 * @returns {Promise<Object>} Result object with restoration details
 */
export async function restoreTabs(options = {}) {
  try {
    const collectionId = get(activeCollectionId);
    if (!collectionId) {
      throw new Error('No active collection selected');
    }
    
    const collection = get(collections).find(c => c.id === collectionId);
    if (!collection || !collection.tabs || collection.tabs.length === 0) {
      throw new Error('No tabs to restore');
    }
    
    // Restore tabs in browser
    const result = await tabManager.restoreTabs(collection.tabs, options);
    
    return result;
  } catch (error) {
    console.error('Failed to restore tabs:', error);
    throw error;
  }
}

/**
 * Add a tab from Chrome to the active collection
 * @param {Object} chromeTab - Chrome tab object
 * @returns {Promise<void>}
 */
export async function addTabToCollection(chromeTab) {
  try {
    const collectionId = get(activeCollectionId);
    if (!collectionId) {
      throw new Error('No active collection selected');
    }
    
    // Create tab data model from Chrome tab
    const tabData = {
      url: chromeTab.url,
      title: chromeTab.title,
      favIconUrl: chromeTab.favIconUrl
    };
    
    // Add to storage
    const updatedCollection = await storageManager.addTabsToCollection(collectionId, [tabData]);
    
    // Update collections store
    collections.update(c => c.map(col => 
      col.id === collectionId ? updatedCollection : col
    ));
    
    // Update current tabs
    currentTabs.set(updatedCollection.tabs || []);
  } catch (error) {
    console.error('Failed to add tab to collection:', error);
    throw error;
  }
}

/**
 * Remove a tab from the active collection
 * @param {string} tabId - Tab ID to remove
 * @returns {Promise<void>}
 */
export async function removeTab(tabId) {
  try {
    const collectionId = get(activeCollectionId);
    if (!collectionId) {
      throw new Error('No active collection selected');
    }
    
    const updatedCollection = await storageManager.removeTabFromCollection(collectionId, tabId);
    
    // Update collections store
    collections.update(c => c.map(col => 
      col.id === collectionId ? updatedCollection : col
    ));
    
    // Update current tabs
    currentTabs.set(updatedCollection.tabs || []);
  } catch (error) {
    console.error('Failed to remove tab:', error);
    throw error;
  }
}

/**
 * Reorder tabs in the active collection
 * @param {string[]} tabIds - Array of tab IDs in new order
 * @returns {Promise<void>}
 */
export async function reorderTabs(tabIds) {
  try {
    const collectionId = get(activeCollectionId);
    if (!collectionId) {
      throw new Error('No active collection selected');
    }
    
    const updatedCollection = await storageManager.reorderTabs(collectionId, tabIds);
    
    // Update collections store
    collections.update(c => c.map(col => 
      col.id === collectionId ? updatedCollection : col
    ));
    
    // Update current tabs
    currentTabs.set(updatedCollection.tabs || []);
  } catch (error) {
    console.error('Failed to reorder tabs:', error);
    throw error;
  }
}

// -------------------- THEME ACTIONS --------------------

/**
 * Toggle theme between light and dark
 * @returns {Promise<string>} New theme value
 */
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

/**
 * Set theme
 * @param {string} newTheme - Theme value ('light' or 'dark')
 * @returns {Promise<void>}
 */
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

/**
 * Toggle left sidebar collapsed state
 * @returns {Promise<void>}
 */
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

/**
 * Toggle right sidebar collapsed state
 * @returns {Promise<void>}
 */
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
