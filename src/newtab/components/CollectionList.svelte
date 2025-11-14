<script>
  import { 
    activeCollections, 
    activeCollectionId, 
    activeSpaceId,
    setActiveCollection, 
    createCollection, 
    updateCollection, 
    deleteCollection 
  } from '../../lib/stores.js';
  
  // Local state for UI interactions
  let editingCollectionId = null;
  let editingName = '';
  let showContextMenu = null;
  let contextMenuPosition = { x: 0, y: 0 };
  
  // Handle collection selection
  async function selectCollection(collectionId) {
    try {
      await setActiveCollection(collectionId);
    } catch (error) {
      console.error('Failed to select collection:', error);
    }
  }
  
  // Handle create collection
  async function handleCreateCollection() {
    if (!$activeSpaceId) {
      alert('Please select a space first.');
      return;
    }
    
    const name = prompt('Enter collection name:');
    if (name && name.trim()) {
      try {
        await createCollection($activeSpaceId, name.trim());
      } catch (error) {
        console.error('Failed to create collection:', error);
        alert('Failed to create collection. Please try again.');
      }
    }
  }
  
  // Start editing collection name
  function startRename(collectionId, currentName) {
    editingCollectionId = collectionId;
    editingName = currentName;
    showContextMenu = null;
  }
  
  // Save renamed collection
  async function saveRename(collectionId) {
    if (editingName.trim() && editingName !== $activeCollections.find(c => c.id === collectionId)?.name) {
      try {
        await updateCollection(collectionId, { name: editingName.trim() });
      } catch (error) {
        console.error('Failed to rename collection:', error);
        alert('Failed to rename collection. Please try again.');
      }
    }
    editingCollectionId = null;
    editingName = '';
  }
  
  // Cancel editing
  function cancelRename() {
    editingCollectionId = null;
    editingName = '';
  }
  
  // Handle delete collection
  async function handleDeleteCollection(collectionId, collectionName) {
    if (confirm(`Are you sure you want to delete "${collectionName}"? This will also delete all tabs within this collection.`)) {
      try {
        await deleteCollection(collectionId);
        showContextMenu = null;
      } catch (error) {
        console.error('Failed to delete collection:', error);
        alert('Failed to delete collection. Please try again.');
      }
    }
  }
  
  // Show context menu
  function showMenu(event, collectionId) {
    event.preventDefault();
    event.stopPropagation();
    showContextMenu = collectionId;
    contextMenuPosition = { x: event.clientX, y: event.clientY };
  }
  
  // Close context menu when clicking outside
  function handleClickOutside() {
    showContextMenu = null;
  }
  
  // Handle keyboard events for editing
  function handleKeydown(event, collectionId) {
    if (event.key === 'Enter') {
      saveRename(collectionId);
    } else if (event.key === 'Escape') {
      cancelRename();
    }
  }
  
  // Get tab count for a collection
  function getTabCount(collection) {
    return collection.tabs?.length || 0;
  }
</script>

<svelte:window on:click={handleClickOutside} />

<div class="w-[280px] h-full bg-gray-50 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
  <!-- Header -->
  <div class="p-4 border-b border-gray-200 dark:border-gray-700">
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-semibold text-gray-900 dark:text-gray-100">Collections</h2>
      <button
        on:click={handleCreateCollection}
        disabled={!$activeSpaceId}
        class="p-1.5 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        title={$activeSpaceId ? 'Create Collection' : 'Select a space first'}
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
      </button>
    </div>
  </div>
  
  <!-- Collection List -->
  <div class="flex-1 overflow-y-auto">
    {#if !$activeSpaceId}
      <div class="p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
        Select a space to view collections.
      </div>
    {:else if $activeCollections.length === 0}
      <div class="p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
        No collections yet. Click + to create one.
      </div>
    {:else}
      <ul class="py-2">
        {#each $activeCollections as collection (collection.id)}
          <li class="relative">
            <div
              role="button"
              tabindex="0"
              class="group flex items-center px-4 py-2.5 pl-8 cursor-pointer transition-colors {$activeCollectionId === collection.id 
                ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300' 
                : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'}"
              on:click={() => selectCollection(collection.id)}
              on:keydown={(e) => e.key === 'Enter' && selectCollection(collection.id)}
              on:contextmenu={(e) => showMenu(e, collection.id)}
            >
              <!-- Collection Icon -->
              <svg 
                class="w-4 h-4 mr-2 flex-shrink-0" 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
              </svg>
              
              <!-- Collection Name or Edit Input -->
              {#if editingCollectionId === collection.id}
                <input
                  type="text"
                  bind:value={editingName}
                  on:blur={() => saveRename(collection.id)}
                  on:keydown={(e) => handleKeydown(e, collection.id)}
                  class="flex-1 px-2 py-1 text-sm bg-white dark:bg-gray-900 border border-primary-500 rounded focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              {:else}
                <span class="flex-1 text-sm font-medium truncate">
                  {collection.name}
                </span>
              {/if}
              
              <!-- Tab Count Badge -->
              {#if editingCollectionId !== collection.id}
                <span class="ml-2 px-2 py-0.5 text-xs font-medium rounded-full bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
                  {getTabCount(collection)}
                </span>
              {/if}
              
              <!-- Action Buttons (visible on hover) -->
              {#if editingCollectionId !== collection.id}
                <div class="ml-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                  <button
                    on:click|stopPropagation={() => startRename(collection.id, collection.name)}
                    class="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-500 dark:text-gray-400"
                    title="Rename"
                  >
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  </button>
                  <button
                    on:click|stopPropagation={() => handleDeleteCollection(collection.id, collection.name)}
                    class="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-500 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400"
                    title="Delete"
                  >
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                  </button>
                </div>
              {/if}
            </div>
            
            <!-- Context Menu -->
            {#if showContextMenu === collection.id}
              <div
                role="menu"
                tabindex="-1"
                class="fixed z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-1 min-w-[160px]"
                style="left: {contextMenuPosition.x}px; top: {contextMenuPosition.y}px;"
                on:click|stopPropagation
                on:keydown={(e) => e.key === 'Escape' && (showContextMenu = null)}
              >
                <button
                  on:click={() => startRename(collection.id, collection.name)}
                  class="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                >
                  Rename
                </button>
                <button
                  on:click={() => handleDeleteCollection(collection.id, collection.name)}
                  class="w-full px-4 py-2 text-left text-sm hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400"
                >
                  Delete
                </button>
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</div>
