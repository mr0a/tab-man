<script>
  import { 
    activeCollection,
    activeCollectionId,
    currentTabs,
    saveCurrentTabs, 
    restoreTabs, 
    removeTab,
    reorderTabs
  } from '../../lib/stores.js';
  
  // Local state
  let isSaving = false;
  let isRestoring = false;
  let message = null;
  let messageType = 'success'; // 'success' or 'error'
  let draggedTabId = null;
  let dragOverTabId = null;
  
  // Handle save current tabs
  async function handleSaveCurrentTabs() {
    if (isSaving) return;
    
    try {
      isSaving = true;
      const result = await saveCurrentTabs();
      showMessage(`Successfully saved ${result.count} tab${result.count !== 1 ? 's' : ''}`, 'success');
    } catch (error) {
      console.error('Failed to save tabs:', error);
      showMessage(error.message || 'Failed to save tabs', 'error');
    } finally {
      isSaving = false;
    }
  }
  
  // Handle restore tabs
  async function handleRestoreTabs() {
    if (isRestoring) return;
    
    try {
      isRestoring = true;
      const result = await restoreTabs();
      const count = result.successCount || 0;
      if (count > 0) {
        showMessage(`Successfully restored ${count} tab${count !== 1 ? 's' : ''}`, 'success');
      } else {
        showMessage('No tabs were restored', 'error');
      }
    } catch (error) {
      console.error('Failed to restore tabs:', error);
      showMessage(error.message || 'Failed to restore tabs', 'error');
    } finally {
      isRestoring = false;
    }
  }
  
  // Handle remove tab
  async function handleRemoveTab(tabId) {
    try {
      await removeTab(tabId);
      showMessage('Tab removed', 'success');
    } catch (error) {
      console.error('Failed to remove tab:', error);
      showMessage('Failed to remove tab', 'error');
    }
  }
  
  // Show message with auto-hide
  function showMessage(text, type = 'success') {
    message = text;
    messageType = type;
    setTimeout(() => {
      message = null;
    }, 3000);
  }
  
  // Format timestamp
  function formatTimestamp(timestamp) {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    
    return date.toLocaleDateString();
  }
  
  // Drag and drop handlers
  function handleDragStart(event, tabId) {
    draggedTabId = tabId;
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', tabId);
  }
  
  function handleDragOver(event, tabId) {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    dragOverTabId = tabId;
  }
  
  function handleDragLeave() {
    dragOverTabId = null;
  }
  
  async function handleDrop(event, targetTabId) {
    event.preventDefault();
    
    if (!draggedTabId || draggedTabId === targetTabId) {
      draggedTabId = null;
      dragOverTabId = null;
      return;
    }
    
    try {
      // Get current tab order
      const tabs = $currentTabs;
      const draggedIndex = tabs.findIndex(t => t.id === draggedTabId);
      const targetIndex = tabs.findIndex(t => t.id === targetTabId);
      
      if (draggedIndex === -1 || targetIndex === -1) return;
      
      // Create new order
      const newTabs = [...tabs];
      const [draggedTab] = newTabs.splice(draggedIndex, 1);
      newTabs.splice(targetIndex, 0, draggedTab);
      
      // Update order in storage
      const newOrder = newTabs.map(t => t.id);
      await reorderTabs(newOrder);
      
      showMessage('Tab reordered', 'success');
    } catch (error) {
      console.error('Failed to reorder tabs:', error);
      showMessage('Failed to reorder tabs', 'error');
    } finally {
      draggedTabId = null;
      dragOverTabId = null;
    }
  }
  
  function handleDragEnd() {
    draggedTabId = null;
    dragOverTabId = null;
  }
  
  // Get favicon URL or fallback
  function getFaviconUrl(tab) {
    if (tab.faviconUrl && tab.faviconUrl !== '') {
      return tab.faviconUrl;
    }
    // Use a generic globe icon as fallback
    return 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';
  }
  
  // Extract domain from URL
  function getDomain(url) {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch {
      return url;
    }
  }
</script>

<div class="flex-1 h-full bg-white dark:bg-gray-900 flex flex-col">
  <!-- Header -->
  <div class="p-6 border-b border-gray-200 dark:border-gray-700">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-gray-900 dark:text-gray-100">
          {$activeCollection ? $activeCollection.name : 'Select a Collection'}
        </h1>
        {#if $activeCollection && $currentTabs.length > 0}
          <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {$currentTabs.length} tab{$currentTabs.length !== 1 ? 's' : ''} saved
          </p>
        {/if}
      </div>
      
      {#if $activeCollectionId}
        <div class="flex items-center gap-3">
          <button
            on:click={handleSaveCurrentTabs}
            disabled={isSaving}
            class="px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg font-medium transition-colors flex items-center gap-2 disabled:cursor-not-allowed"
            title="Save current browser tabs to this collection"
          >
            {#if isSaving}
              <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            {:else}
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
              </svg>
            {/if}
            Save Current Tabs
          </button>
          
          <button
            on:click={handleRestoreTabs}
            disabled={isRestoring || $currentTabs.length === 0}
            class="px-4 py-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 text-white rounded-lg font-medium transition-colors flex items-center gap-2 disabled:cursor-not-allowed"
            title="Restore all tabs from this collection"
          >
            {#if isRestoring}
              <svg class="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            {:else}
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            {/if}
            Restore All Tabs
          </button>
        </div>
      {/if}
    </div>
    
    <!-- Message Banner -->
    {#if message}
      <div 
        class="mt-4 px-4 py-3 rounded-lg animate-fadeIn {messageType === 'success' 
          ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300 border border-green-200 dark:border-green-800' 
          : 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-800'}"
      >
        <div class="flex items-center gap-2">
          {#if messageType === 'success'}
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          {:else}
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          {/if}
          <span class="text-sm font-medium">{message}</span>
        </div>
      </div>
    {/if}
  </div>
  
  <!-- Tab List -->
  <div class="flex-1 overflow-y-auto">
    {#if !$activeCollectionId}
      <!-- No Collection Selected -->
      <div class="flex flex-col items-center justify-center h-full text-center p-6">
        <svg class="w-16 h-16 text-gray-300 dark:text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
        </svg>
        <h3 class="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
          No Collection Selected
        </h3>
        <p class="text-gray-500 dark:text-gray-400 max-w-md">
          Select a collection from the sidebar to view and manage your saved tabs.
        </p>
      </div>
    {:else if $currentTabs.length === 0}
      <!-- Empty State -->
      <div class="flex flex-col items-center justify-center h-full text-center p-6">
        <svg class="w-16 h-16 text-gray-300 dark:text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
        <h3 class="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
          No Tabs Saved Yet
        </h3>
        <p class="text-gray-500 dark:text-gray-400 max-w-md mb-4">
          Click "Save Current Tabs" to save your currently open browser tabs to this collection.
        </p>
        <button
          on:click={handleSaveCurrentTabs}
          disabled={isSaving}
          class="px-6 py-3 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg font-medium transition-colors flex items-center gap-2"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
          </svg>
          Save Current Tabs
        </button>
      </div>
    {:else}
      <!-- Tab Tiles Grid with 1.5rem padding -->
      <div class="p-6">
        <div class="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4">
          {#each $currentTabs as tab (tab.id)}
            <div
              role="button"
              tabindex="0"
              draggable="true"
              on:dragstart={(e) => handleDragStart(e, tab.id)}
              on:dragover={(e) => handleDragOver(e, tab.id)}
              on:dragleave={handleDragLeave}
              on:drop={(e) => handleDrop(e, tab.id)}
              on:dragend={handleDragEnd}
              class="group relative bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-3 hover:shadow-lg hover:border-primary-400 dark:hover:border-primary-600 transition-all cursor-move {dragOverTabId === tab.id ? 'border-primary-500 dark:border-primary-400 border-2' : ''} {draggedTabId === tab.id ? 'opacity-50' : ''}"
              title={tab.url}
            >
              <!-- Remove button (top-right) -->
              <button
                on:click={() => handleRemoveTab(tab.id)}
                class="absolute top-2 right-2 p-1 rounded-md opacity-0 group-hover:opacity-100 hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-600 dark:hover:text-red-400 transition-all"
                title="Remove tab"
              >
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
              
              <!-- Favicon -->
              <div class="w-8 h-8 mb-3">
                <img 
                  src={getFaviconUrl(tab)} 
                  alt=""
                  class="w-full h-full rounded"
                  on:error={(e) => {
                    e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="gray"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';
                  }}
                />
              </div>
              
              <!-- Title (2 lines max) -->
              <h3 class="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2 line-clamp-2 min-h-[2.5rem]">
                {tab.title || 'Untitled'}
              </h3>
              
              <!-- URL -->
              <a 
                href={tab.url}
                target="_blank"
                rel="noopener noreferrer"
                class="text-xs text-primary-600 dark:text-primary-400 hover:underline block truncate mb-1"
                title={tab.url}
              >
                {getDomain(tab.url)}
              </a>
              
              <!-- Timestamp -->
              <p class="text-xs text-gray-500 dark:text-gray-400">
                Saved {formatTimestamp(tab.savedAt)}
              </p>
            </div>
          {/each}
        </div>
      </div>
    {/if}
  </div>
</div>
