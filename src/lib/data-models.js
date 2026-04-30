/**
 * Data Models and Validation for Tab Manager Extension
 * 
 * Workspace-based data models for Focused Workspaces feature.
 * - Workspace: a focused collection of tabs around a topic
 * - WorkspaceTab: a saved tab within a workspace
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
 * Validate Workspace name
 * @param {string} name - Workspace name to validate
 * @returns {{valid: boolean, error?: string}} Validation result
 */
export function validateWorkspaceName(name) {
  if (!name || typeof name !== 'string') {
    return { valid: false, error: 'Workspace name is required' };
  }

  const trimmed = name.trim();

  if (trimmed.length === 0) {
    return { valid: false, error: 'Workspace name cannot be empty' };
  }

  if (trimmed.length > 100) {
    return { valid: false, error: 'Workspace name must be 100 characters or less' };
  }

  return { valid: true };
}

/**
 * Validate focus topic (optional field)
 * @param {string} topic - Focus topic to validate
 * @returns {{valid: boolean, error?: string}} Validation result
 */
export function validateFocusTopic(topic) {
  if (topic === undefined || topic === null || topic === '') {
    return { valid: true };
  }

  if (typeof topic !== 'string') {
    return { valid: false, error: 'Focus topic must be a string' };
  }

  if (topic.length > 500) {
    return { valid: false, error: 'Focus topic must be 500 characters or less' };
  }

  return { valid: true };
}

/**
 * Check if a URL should be filtered out from workspace sync.
 * Excludes chrome://, chrome-extension://, edge://, about: URLs.
 * @param {string} url - URL to check
 * @returns {boolean} True if the URL should be excluded
 */
export function isFilteredUrl(url) {
  if (!url || typeof url !== 'string') return true;
  const lower = url.toLowerCase();
  return (
    lower.startsWith('chrome://') ||
    lower.startsWith('chrome-extension://') ||
    lower.startsWith('edge://') ||
    lower.startsWith('about:') ||
    lower.startsWith('brave://') ||
    lower.startsWith('vivaldi://')
  );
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

  try {
    const urlObj = new URL(trimmed);

    const allowedProtocols = ['http:', 'https:', 'file:'];
    if (!allowedProtocols.includes(urlObj.protocol)) {
      return { valid: false, error: 'URL must use http, https, or file protocol' };
    }

    return { valid: true };
  } catch (e) {
    return { valid: false, error: 'Invalid URL format' };
  }
}

/**
 * Create a new Workspace object
 * @param {string} name - Workspace name
 * @param {string} [focusTopic=''] - Optional focus topic
 * @returns {Object} Workspace object
 */
export function createWorkspace(name, focusTopic = '') {
  const nameValidation = validateWorkspaceName(name);
  if (!nameValidation.valid) {
    throw new Error(nameValidation.error);
  }

  const topicValidation = validateFocusTopic(focusTopic);
  if (!topicValidation.valid) {
    throw new Error(topicValidation.error);
  }

  const now = Date.now();

  return {
    id: generateUUID(),
    name: name.trim(),
    focusTopic: (focusTopic || '').trim(),
    tabs: [],
    isActive: false,
    createdAt: now,
    updatedAt: now,
    tabCount: 0
  };
}

/**
 * Create a new WorkspaceTab object
 * @param {string} url - Tab URL
 * @param {string} title - Tab title
 * @param {string} [faviconUrl=''] - Favicon URL
 * @param {number} [order=0] - Tab order in workspace
 * @returns {Object} WorkspaceTab object
 */
export function createWorkspaceTab(url, title, faviconUrl = '', order = 0) {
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
    order: order,
    savedAt: Date.now()
  };
}
