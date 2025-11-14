/**
 * Data Models and Validation for Tab Manager Extension
 * 
 * This module provides:
 * - Data model interfaces for Space, Collection, and Tab
 * - UUID generation utility
 * - Validation functions for names and URLs
 * - Factory functions for creating model instances
 */

/**
 * Generate a UUID v4
 * @returns {string} UUID string
 */
export function generateUUID() {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

/**
 * Validate Space name
 * @param {string} name - Space name to validate
 * @returns {{valid: boolean, error?: string}} Validation result
 */
export function validateSpaceName(name) {
  if (!name || typeof name !== 'string') {
    return { valid: false, error: 'Space name is required' };
  }
  
  const trimmed = name.trim();
  
  if (trimmed.length === 0) {
    return { valid: false, error: 'Space name cannot be empty' };
  }
  
  if (trimmed.length > 100) {
    return { valid: false, error: 'Space name must be 100 characters or less' };
  }
  
  return { valid: true };
}

/**
 * Validate Collection name
 * @param {string} name - Collection name to validate
 * @returns {{valid: boolean, error?: string}} Validation result
 */
export function validateCollectionName(name) {
  if (!name || typeof name !== 'string') {
    return { valid: false, error: 'Collection name is required' };
  }
  
  const trimmed = name.trim();
  
  if (trimmed.length === 0) {
    return { valid: false, error: 'Collection name cannot be empty' };
  }
  
  if (trimmed.length > 100) {
    return { valid: false, error: 'Collection name must be 100 characters or less' };
  }
  
  return { valid: true };
}

/**
 * Validate Tab URL
 * @param {string} url - URL to validate
 * @returns {{valid: boolean, error?: string}} Validation result
 */
export function validateTabURL(url) {
  if (!url || typeof url !== 'string') {
    return { valid: false, error: 'URL is required' };
  }
  
  const trimmed = url.trim();
  
  if (trimmed.length === 0) {
    return { valid: false, error: 'URL cannot be empty' };
  }
  
  // Check for valid URL format
  try {
    const urlObj = new URL(trimmed);
    
    // Allow http, https, and chrome extension protocols
    const validProtocols = ['http:', 'https:', 'chrome:', 'chrome-extension:'];
    if (!validProtocols.includes(urlObj.protocol)) {
      return { valid: false, error: 'URL must use http, https, chrome, or chrome-extension protocol' };
    }
    
    return { valid: true };
  } catch (e) {
    return { valid: false, error: 'Invalid URL format' };
  }
}

/**
 * Create a new Space object
 * @param {string} name - Space name
 * @returns {Object} Space object
 */
export function createSpace(name) {
  const validation = validateSpaceName(name);
  if (!validation.valid) {
    throw new Error(validation.error);
  }
  
  const now = Date.now();
  
  return {
    id: generateUUID(),
    name: name.trim(),
    createdAt: now,
    updatedAt: now,
    collections: []
  };
}

/**
 * Create a new Collection object
 * @param {string} name - Collection name
 * @param {string} spaceId - Parent space ID
 * @returns {Object} Collection object
 */
export function createCollection(name, spaceId) {
  const validation = validateCollectionName(name);
  if (!validation.valid) {
    throw new Error(validation.error);
  }
  
  if (!spaceId || typeof spaceId !== 'string') {
    throw new Error('Space ID is required');
  }
  
  const now = Date.now();
  
  return {
    id: generateUUID(),
    name: name.trim(),
    spaceId: spaceId,
    createdAt: now,
    updatedAt: now,
    tabs: []
  };
}

/**
 * Create a new Tab object
 * @param {string} url - Tab URL
 * @param {string} title - Tab title
 * @param {string} faviconUrl - Favicon URL (optional)
 * @param {number} order - Tab order in collection (optional)
 * @returns {Object} Tab object
 */
export function createTab(url, title, faviconUrl = '', order = 0) {
  const validation = validateTabURL(url);
  if (!validation.valid) {
    throw new Error(validation.error);
  }
  
  if (!title || typeof title !== 'string') {
    throw new Error('Tab title is required');
  }
  
  return {
    id: generateUUID(),
    url: url.trim(),
    title: title.trim(),
    faviconUrl: faviconUrl || '',
    savedAt: Date.now(),
    order: order
  };
}
