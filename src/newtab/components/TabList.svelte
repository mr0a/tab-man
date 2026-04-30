<script>
  import { 
    activeWorkspace,
    activeWorkspaceId,
    currentTabs,
    tabViewMode,
    saveCurrentTabs, 
    restoreTabs, 
    removeTab
  } from '../../lib/stores.js';
  import TabCard from './TabCard.svelte';
  import DomainGroup from './DomainGroup.svelte';
  import ViewModeToggle from './ViewModeToggle.svelte';
  
  // Local state
  let isSaving = false;
  let isRestoring = false;
  let message = null;
  let messageType = 'success';
  let draggedTabId = null;
  let dragOverTabId = null;

  // Group tabs by domain, sorted by tab count descending
  $: domainGroups = groupByDomain($currentTabs);

  function groupByDomain(tabs) {
    const groups = new Map();
    for (const tab of tabs) {
      const domain = getDomain(tab.url);
      if (!groups.has(domain)) {
        groups.set(domain, { domain, tabs: [], faviconUrl: '' });
      }
      const group = groups.get(domain);
      group.tabs.push(tab);
      // Use the first tab's favicon as the group icon
      if (!group.faviconUrl && tab.faviconUrl) {
        group.faviconUrl = tab.faviconUrl;
      }
    }
    // Sort by tab count desc, then alphabetically
    return [...groups.values()].sort((a, b) => {
      if (b.tabs.length !== a.tabs.length) return b.tabs.length - a.tabs.length;
      return a.domain.localeCompare(b.domain);
    });
  }

  function getDomain(url) {
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  }
  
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

  // Handle open all tabs in a domain group
  function handleOpenAll(event) {
    const { tabs } = event.detail;
    for (const tab of tabs) {
      window.open(tab.url, '_blank');
    }
    showMessage(`Opened ${tabs.length} tab${tabs.length !== 1 ? 's' : ''}`, 'success');
  }

  // Handle remove all tabs in a domain group
  async function handleRemoveGroup(event) {
    const { tabs } = event.detail;
    try {
      for (const tab of tabs) {
        await removeTab(tab.id);
      }
      showMessage(`Removed ${tabs.length} tab${tabs.length !== 1 ? 's' : ''} from ${event.detail.domain}`, 'success');
    } catch (error) {
      console.error('Failed to remove group:', error);
      showMessage('Failed to remove group', 'error');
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
  
  // Drag and drop handlers
  function handleDragStart(event) {
    const { event: dragEvent, id } = event.detail;
    draggedTabId = id;
    dragEvent.dataTransfer.effectAllowed = 'move';
    dragEvent.dataTransfer.setData('text/plain', id);
  }
  
  function handleDragOver(event) {
    const { id } = event.detail;
    dragOverTabId = id;
  }
  
  function handleDragLeave() {
    dragOverTabId = null;
  }
  
  async function handleDrop(event) {
    const { id: targetTabId } = event.detail;
    
    if (!draggedTabId || draggedTabId === targetTabId) {
      draggedTabId = null;
      dragOverTabId = null;
      return;
    }
    
    try {
      const tabs = $currentTabs;
      const draggedIndex = tabs.findIndex(t => t.id === draggedTabId);
      const targetIndex = tabs.findIndex(t => t.id === targetTabId);
      
      if (draggedIndex === -1 || targetIndex === -1) return;
      
      const newTabs = [...tabs];
      const [draggedTab] = newTabs.splice(draggedIndex, 1);
      newTabs.splice(targetIndex, 0, draggedTab);
      currentTabs.set(newTabs);
      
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
</script>

<div class="flex-1 h-full bg-white dark:bg-gray-900 flex flex-col">
  <!-- Header -->
  <div class="p-6 border-b border-gray-200 dark:border-gray-700">
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-gray-900 dark:text-gray-100">
          {$activeWorkspace ? $activeWorkspace.name : 'Select a Workspace'}
        </h1>
        {#if $activeWorkspace?.focusTopic}
          <p class="mt-0.5 text-sm text-gray-500 dark:text-gray-400 italic">
            {$activeWorkspace.focusTopic}
          </p>
        {/if}
        {#if $activeWorkspace && $currentTabs.length > 0}
          <p class="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {$currentTabs.length} tab{$currentTabs.length !== 1 ? 's' : ''} saved
          </p>
        {/if}
      </div>
      
      {#if $activeWorkspaceId}
        <div class="flex items-center gap-3">
          <ViewModeToggle />
          <button
            on:click={handleRestoreTabs}
            disabled={isRestoring || $currentTabs.length === 0}
            class="px-4 py-2 bg-gray-600 hover:bg-gray-700 disabled:bg-gray-400 text-white rounded-lg font-medium transition-colors flex items-center gap-2 disabled:cursor-not-allowed"
            title="Restore all tabs from this workspace"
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
    {#if !$activeWorkspaceId}
      <!-- No Workspace Selected -->
      <div class="flex flex-col items-center justify-center h-full text-center p-6">
        <svg class="w-16 h-16 text-gray-300 dark:text-gray-600 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
        </svg>
        <h3 class="text-lg font-medium text-gray-900 dark:text-gray-100 mb-2">
          No Workspace Selected
        </h3>
        <p class="text-gray-500 dark:text-gray-400 max-w-md">
          Select a workspace from the sidebar to view and manage your saved tabs.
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
          Click "Save Current Tabs" to save your currently open browser tabs to this workspace.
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
      <!-- Tab Content -->
      <div class="p-6">
        {#if $tabViewMode === 'grouped'}
          <!-- Grouped View -->
          <div class="space-y-4">
            {#each domainGroups as group (group.domain)}
              <DomainGroup
                domain={group.domain}
                tabs={group.tabs}
                faviconUrl={group.faviconUrl}
                on:openall={handleOpenAll}
                on:removegroup={handleRemoveGroup}
                on:removetab={(e) => handleRemoveTab(e.detail.id)}
                on:dragstart={handleDragStart}
                on:dragover={handleDragOver}
                on:dragleave={handleDragLeave}
                on:drop={handleDrop}
                on:dragend={handleDragEnd}
              />
            {/each}
          </div>
        {:else}
          <!-- Flat View -->
          <div class="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-4">
            {#each $currentTabs as tab (tab.id)}
              <TabCard
                {tab}
                isDragOver={dragOverTabId === tab.id}
                isDragging={draggedTabId === tab.id}
                on:remove={(e) => handleRemoveTab(e.detail.id)}
                on:dragstart={handleDragStart}
                on:dragover={handleDragOver}
                on:dragleave={handleDragLeave}
                on:drop={handleDrop}
                on:dragend={handleDragEnd}
              />
            {/each}
          </div>
        {/if}
      </div>
    {/if}
  </div>
</div>
