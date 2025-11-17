/**
 * Storage Manager for Tab Manager Extension
 * 
 * Provides abstraction layer over Chrome storage API with:
 * - Space CRUD operations
 * - Collection CRUD operations with Space relationship handling
 * - Tab operations (add, remove, reorder)
 * - Settings operations (activeSpaceId, activeCollectionId, theme)
 * - Error handling for storage quota limits and sync failures
 */

import { createSpace, createCollection, createTab } from './data-models.js';

/**
 * StorageManager class for managing extension data
 */
export class StorageManager {
  constructor() {
    // Use chrome.storage.local for large data (tabs with metadata)
    // chrome.storage.sync has 8KB per item limit which is too small for tab collections
    this.storage = chrome.storage.local;
    
    // Use sync for small settings that should sync across devices
    this.syncStorage = chrome.storage.sync;
  }

  /**
   * Get data from storage
   * @private
   * @param {string|string[]|null} keys - Keys to retrieve
   * @returns {Promise<Object>} Storage data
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
   * Set data in storage
   * @private
   * @param {Object} items - Items to store
   * @returns {Promise<void>}
   */
  async _set(items) {
    try {
      await this.storage.set(items);
    } catch (error) {
      console.error('Storage set error:', error);
      
      // Check for quota exceeded error
      if (error.message && error.message.includes('QUOTA_BYTES')) {
        throw new Error('Storage quota exceeded. Please delete some spaces or collections to free up space.');
      }
      
      throw new Error(`Failed to save data to storage: ${error.message}`);
    }
  }

  /**
   * Remove data from storage
   * @private
   * @param {string|string[]} keys - Keys to remove
   * @returns {Promise<void>}
   */
  async _remove(keys) {
    try {
      await this.storage.remove(keys);
    } catch (error) {
      console.error('Storage remove error:', error);
      throw new Error(`Failed to remove data from storage: ${error.message}`);
    }
  }

  // ==================== SPACE OPERATIONS ====================

  /**
   * Create a new Space
   * @param {string} name - Space name
   * @returns {Promise<Object>} Created space object
   */
  async createSpace(name) {
    const space = createSpace(name);
    
    const data = await this._get('spaces');
    const spaces = data.spaces || {};
    
    spaces[space.id] = space;
    
    await this._set({ spaces });
    
    return space;
  }

  /**
   * Get a Space by ID
   * @param {string} spaceId - Space ID
   * @returns {Promise<Object|null>} Space object or null if not found
   */
  async getSpace(spaceId) {
    if (!spaceId) {
      throw new Error('Space ID is required');
    }
    
    const data = await this._get('spaces');
    const spaces = data.spaces || {};
    
    return spaces[spaceId] || null;
  }

  /**
   * Get all Spaces
   * @returns {Promise<Object[]>} Array of space objects
   */
  async getAllSpaces() {
    const data = await this._get('spaces');
    const spaces = data.spaces || {};
    
    return Object.values(spaces);
  }

  /**
   * Update a Space
   * @param {string} spaceId - Space ID
   * @param {Object} updates - Fields to update
   * @returns {Promise<Object>} Updated space object
   */
  async updateSpace(spaceId, updates) {
    if (!spaceId) {
      throw new Error('Space ID is required');
    }
    
    const data = await this._get('spaces');
    const spaces = data.spaces || {};
    
    const space = spaces[spaceId];
    if (!space) {
      throw new Error(`Space with ID ${spaceId} not found`);
    }
    
    // Update allowed fields
    const updatedSpace = {
      ...space,
      ...updates,
      id: space.id, // Prevent ID change
      createdAt: space.createdAt, // Prevent createdAt change
      updatedAt: Date.now()
    };
    
    spaces[spaceId] = updatedSpace;
    
    await this._set({ spaces });
    
    return updatedSpace;
  }

  /**
   * Delete a Space and all its Collections
   * @param {string} spaceId - Space ID
   * @returns {Promise<void>}
   */
  async deleteSpace(spaceId) {
    if (!spaceId) {
      throw new Error('Space ID is required');
    }
    
    const data = await this._get(['spaces', 'collections', 'settings']);
    const spaces = data.spaces || {};
    const collections = data.collections || {};
    const settings = data.settings || {};
    
    if (!spaces[spaceId]) {
      throw new Error(`Space with ID ${spaceId} not found`);
    }
    
    // Delete all collections belonging to this space
    const collectionIds = Object.keys(collections).filter(
      id => collections[id].spaceId === spaceId
    );
    
    collectionIds.forEach(id => {
      delete collections[id];
    });
    
    // Delete the space
    delete spaces[spaceId];
    
    // Clear active space if it was deleted
    if (settings.activeSpaceId === spaceId) {
      settings.activeSpaceId = null;
      settings.activeCollectionId = null;
    }
    
    await this._set({ spaces, collections, settings });
  }

  // ==================== COLLECTION OPERATIONS ====================

  /**
   * Create a new Collection
   * @param {string} spaceId - Parent space ID
   * @param {string} name - Collection name
   * @returns {Promise<Object>} Created collection object
   */
  async createCollection(spaceId, name) {
    if (!spaceId) {
      throw new Error('Space ID is required');
    }
    
    // Verify space exists
    const space = await this.getSpace(spaceId);
    if (!space) {
      throw new Error(`Space with ID ${spaceId} not found`);
    }
    
    const collection = createCollection(name, spaceId);
    
    const data = await this._get(['collections', 'spaces']);
    const collections = data.collections || {};
    const spaces = data.spaces || {};
    
    collections[collection.id] = collection;
    
    // Add collection ID to space's collections array
    if (spaces[spaceId]) {
      spaces[spaceId].collections = spaces[spaceId].collections || [];
      spaces[spaceId].collections.push(collection.id);
      spaces[spaceId].updatedAt = Date.now();
    }
    
    await this._set({ collections, spaces });
    
    return collection;
  }

  /**
   * Get a Collection by ID
   * @param {string} collectionId - Collection ID
   * @returns {Promise<Object|null>} Collection object or null if not found
   */
  async getCollection(collectionId) {
    if (!collectionId) {
      throw new Error('Collection ID is required');
    }
    
    const data = await this._get('collections');
    const collections = data.collections || {};
    
    return collections[collectionId] || null;
  }

  /**
   * Get all Collections for a Space
   * @param {string} spaceId - Space ID
   * @returns {Promise<Object[]>} Array of collection objects
   */
  async getCollectionsBySpace(spaceId) {
    if (!spaceId) {
      throw new Error('Space ID is required');
    }
    
    const data = await this._get('collections');
    const collections = data.collections || {};
    
    return Object.values(collections).filter(
      collection => collection.spaceId === spaceId
    );
  }

  /**
   * Update a Collection
   * @param {string} collectionId - Collection ID
   * @param {Object} updates - Fields to update
   * @returns {Promise<Object>} Updated collection object
   */
  async updateCollection(collectionId, updates) {
    if (!collectionId) {
      throw new Error('Collection ID is required');
    }
    
    const data = await this._get('collections');
    const collections = data.collections || {};
    
    const collection = collections[collectionId];
    if (!collection) {
      throw new Error(`Collection with ID ${collectionId} not found`);
    }
    
    // Update allowed fields
    const updatedCollection = {
      ...collection,
      ...updates,
      id: collection.id, // Prevent ID change
      spaceId: collection.spaceId, // Prevent spaceId change
      createdAt: collection.createdAt, // Prevent createdAt change
      updatedAt: Date.now()
    };
    
    collections[collectionId] = updatedCollection;
    
    await this._set({ collections });
    
    return updatedCollection;
  }

  /**
   * Delete a Collection
   * @param {string} collectionId - Collection ID
   * @returns {Promise<void>}
   */
  async deleteCollection(collectionId) {
    if (!collectionId) {
      throw new Error('Collection ID is required');
    }
    
    const data = await this._get(['collections', 'spaces', 'settings']);
    const collections = data.collections || {};
    const spaces = data.spaces || {};
    const settings = data.settings || {};
    
    const collection = collections[collectionId];
    if (!collection) {
      throw new Error(`Collection with ID ${collectionId} not found`);
    }
    
    // Remove collection ID from space's collections array
    const spaceId = collection.spaceId;
    if (spaces[spaceId]) {
      spaces[spaceId].collections = (spaces[spaceId].collections || []).filter(
        id => id !== collectionId
      );
      spaces[spaceId].updatedAt = Date.now();
    }
    
    // Delete the collection
    delete collections[collectionId];
    
    // Clear active collection if it was deleted
    if (settings.activeCollectionId === collectionId) {
      settings.activeCollectionId = null;
    }
    
    await this._set({ collections, spaces, settings });
  }

  // ==================== TAB OPERATIONS ====================

  /**
   * Add tabs to a Collection
   * @param {string} collectionId - Collection ID
   * @param {Object[]} tabs - Array of tab objects {url, title, faviconUrl}
   * @returns {Promise<Object>} Updated collection object
   */
  async addTabsToCollection(collectionId, tabs) {
    if (!collectionId) {
      throw new Error('Collection ID is required');
    }
    
    if (!Array.isArray(tabs) || tabs.length === 0) {
      throw new Error('Tabs array is required and must not be empty');
    }
    
    const data = await this._get('collections');
    const collections = data.collections || {};
    
    const collection = collections[collectionId];
    if (!collection) {
      throw new Error(`Collection with ID ${collectionId} not found`);
    }
    
    // Get current max order
    const currentTabs = collection.tabs || [];
    const maxOrder = currentTabs.length > 0 
      ? Math.max(...currentTabs.map(t => t.order))
      : -1;
    
    // Create tab objects with incremental order
    const newTabs = tabs.map((tab, index) => 
      createTab(tab.url, tab.title, tab.faviconUrl, maxOrder + index + 1)
    );
    
    // Add new tabs to collection
    collection.tabs = [...currentTabs, ...newTabs];
    collection.updatedAt = Date.now();
    
    collections[collectionId] = collection;
    
    await this._set({ collections });
    
    return collection;
  }

  /**
   * Remove a tab from a Collection
   * @param {string} collectionId - Collection ID
   * @param {string} tabId - Tab ID
   * @returns {Promise<Object>} Updated collection object
   */
  async removeTabFromCollection(collectionId, tabId) {
    if (!collectionId) {
      throw new Error('Collection ID is required');
    }
    
    if (!tabId) {
      throw new Error('Tab ID is required');
    }
    
    const data = await this._get('collections');
    const collections = data.collections || {};
    
    const collection = collections[collectionId];
    if (!collection) {
      throw new Error(`Collection with ID ${collectionId} not found`);
    }
    
    // Remove tab from collection
    collection.tabs = (collection.tabs || []).filter(tab => tab.id !== tabId);
    collection.updatedAt = Date.now();
    
    collections[collectionId] = collection;
    
    await this._set({ collections });
    
    return collection;
  }

  /**
   * Reorder tabs in a Collection
   * @param {string} collectionId - Collection ID
   * @param {string[]} tabIds - Array of tab IDs in new order
   * @returns {Promise<Object>} Updated collection object
   */
  async reorderTabs(collectionId, tabIds) {
    if (!collectionId) {
      throw new Error('Collection ID is required');
    }
    
    if (!Array.isArray(tabIds)) {
      throw new Error('Tab IDs array is required');
    }
    
    const data = await this._get('collections');
    const collections = data.collections || {};
    
    const collection = collections[collectionId];
    if (!collection) {
      throw new Error(`Collection with ID ${collectionId} not found`);
    }
    
    const currentTabs = collection.tabs || [];
    
    // Create a map of tab ID to tab object
    const tabMap = new Map(currentTabs.map(tab => [tab.id, tab]));
    
    // Reorder tabs based on tabIds array
    const reorderedTabs = tabIds
      .map(id => tabMap.get(id))
      .filter(tab => tab !== undefined)
      .map((tab, index) => ({
        ...tab,
        order: index
      }));
    
    collection.tabs = reorderedTabs;
    collection.updatedAt = Date.now();
    
    collections[collectionId] = collection;
    
    await this._set({ collections });
    
    return collection;
  }

  // ==================== SETTINGS OPERATIONS ====================

  /**
   * Get active Space ID
   * @returns {Promise<string|null>} Active space ID or null
   */
  async getActiveSpace() {
    const data = await this._get('settings');
    const settings = data.settings || {};
    
    return settings.activeSpaceId || null;
  }

  /**
   * Set active Space ID
   * @param {string|null} spaceId - Space ID or null
   * @returns {Promise<void>}
   */
  async setActiveSpace(spaceId) {
    const data = await this._get('settings');
    const settings = data.settings || {};
    
    settings.activeSpaceId = spaceId;
    
    // Clear active collection when changing space
    if (spaceId === null) {
      settings.activeCollectionId = null;
    }
    
    await this._set({ settings });
  }

  /**
   * Get active Collection ID
   * @returns {Promise<string|null>} Active collection ID or null
   */
  async getActiveCollection() {
    const data = await this._get('settings');
    const settings = data.settings || {};
    
    return settings.activeCollectionId || null;
  }

  /**
   * Set active Collection ID
   * @param {string|null} collectionId - Collection ID or null
   * @returns {Promise<void>}
   */
  async setActiveCollection(collectionId) {
    const data = await this._get('settings');
    const settings = data.settings || {};
    
    settings.activeCollectionId = collectionId;
    
    await this._set({ settings });
  }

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
    const settings = data.settings || {};
    
    settings.theme = theme;
    
    await this._set({ settings });
  }

  /**
   * Get sidebar states
   * @returns {Promise<Object>} Object with leftCollapsed and rightCollapsed properties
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
   * @param {string} side - Sidebar side ('left' or 'right')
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
    const settings = data.settings || {};
    
    if (side === 'left') {
      settings.leftSidebarCollapsed = collapsed;
    } else if (side === 'right') {
      settings.rightSidebarCollapsed = collapsed;
    }
    
    await this._set({ settings });
  }

  /**
   * Initialize storage with default structure
   * @returns {Promise<void>}
   */
  async initialize() {
    const data = await this._get(['spaces', 'collections', 'settings']);
    
    const updates = {};
    
    if (!data.spaces) {
      updates.spaces = {};
    }
    
    if (!data.collections) {
      updates.collections = {};
    }
    
    if (!data.settings) {
      updates.settings = {
        activeSpaceId: null,
        activeCollectionId: null,
        theme: 'light',
        leftSidebarCollapsed: false,
        rightSidebarCollapsed: false
      };
    }
    
    if (Object.keys(updates).length > 0) {
      await this._set(updates);
    }
  }
}
