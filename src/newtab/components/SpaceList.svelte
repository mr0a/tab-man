<script>
  import { spaces, activeSpaceId, setActiveSpace, createSpace, updateSpace, deleteSpace } from '../../lib/stores.js';
  
  // Local state for UI interactions
  let expandedSpaces = new Set();
  let editingSpaceId = null;
  let editingName = '';
  let showContextMenu = null;
  let contextMenuPosition = { x: 0, y: 0 };
  
  // Toggle space expansion
  function toggleExpand(spaceId) {
    if (expandedSpaces.has(spaceId)) {
      expandedSpaces.delete(spaceId);
    } else {
      expandedSpaces.add(spaceId);
    }
    expandedSpaces = expandedSpaces; // Trigger reactivity
  }
  
  // Handle space selection
  async function selectSpace(spaceId) {
    try {
      await setActiveSpace(spaceId);
      // Auto-expand when selected
      if (!expandedSpaces.has(spaceId)) {
        expandedSpaces.add(spaceId);
        expandedSpaces = expandedSpaces;
      }
    } catch (error) {
      console.error('Failed to select space:', error);
    }
  }
  
  // Handle create space
  async function handleCreateSpace() {
    const name = prompt('Enter space name:');
    if (name && name.trim()) {
      try {
        await createSpace(name.trim());
      } catch (error) {
        console.error('Failed to create space:', error);
        alert('Failed to create space. Please try again.');
      }
    }
  }
  
  // Start editing space name
  function startRename(spaceId, currentName) {
    editingSpaceId = spaceId;
    editingName = currentName;
    showContextMenu = null;
  }
  
  // Save renamed space
  async function saveRename(spaceId) {
    if (editingName.trim() && editingName !== $spaces.find(s => s.id === spaceId)?.name) {
      try {
        await updateSpace(spaceId, { name: editingName.trim() });
      } catch (error) {
        console.error('Failed to rename space:', error);
        alert('Failed to rename space. Please try again.');
      }
    }
    editingSpaceId = null;
    editingName = '';
  }
  
  // Cancel editing
  function cancelRename() {
    editingSpaceId = null;
    editingName = '';
  }
  
  // Handle delete space
  async function handleDeleteSpace(spaceId, spaceName) {
    if (confirm(`Are you sure you want to delete "${spaceName}"? This will also delete all collections and tabs within this space.`)) {
      try {
        await deleteSpace(spaceId);
        showContextMenu = null;
      } catch (error) {
        console.error('Failed to delete space:', error);
        alert('Failed to delete space. Please try again.');
      }
    }
  }
  
  // Show context menu
  function showMenu(event, spaceId) {
    event.preventDefault();
    event.stopPropagation();
    showContextMenu = spaceId;
    contextMenuPosition = { x: event.clientX, y: event.clientY };
  }
  
  // Close context menu when clicking outside
  function handleClickOutside() {
    showContextMenu = null;
  }
  
  // Handle keyboard events for editing
  function handleKeydown(event, spaceId) {
    if (event.key === 'Enter') {
      saveRename(spaceId);
    } else if (event.key === 'Escape') {
      cancelRename();
    }
  }
</script>

<svelte:window on:click={handleClickOutside} />

<div class="w-[280px] h-full bg-gray-50 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex flex-col">
  <!-- Header -->
  <div class="p-4 border-b border-gray-200 dark:border-gray-700">
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-semibold text-gray-900 dark:text-gray-100">Spaces</h2>
      <button
        on:click={handleCreateSpace}
        class="p-1.5 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
        title="Create Space"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
      </button>
    </div>
  </div>
  
  <!-- Space List -->
  <div class="flex-1 overflow-y-auto">
    {#if $spaces.length === 0}
      <div class="p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
        No spaces yet. Click + to create one.
      </div>
    {:else}
      <ul class="py-2">
        {#each $spaces as space (space.id)}
          <li class="relative">
            <div
              role="button"
              tabindex="0"
              class="group flex items-center px-4 py-2 cursor-pointer transition-colors {$activeSpaceId === space.id 
                ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300' 
                : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300'}"
              on:click={() => selectSpace(space.id)}
              on:keydown={(e) => e.key === 'Enter' && selectSpace(space.id)}
              on:contextmenu={(e) => showMenu(e, space.id)}
            >
              <!-- Expand/Collapse Icon -->
              <!-- <button
                on:click|stopPropagation={() => toggleExpand(space.id)}
                class="mr-2 p-0.5 rounded hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                aria-label="Toggle expand"
              >
                <svg 
                  class="w-4 h-4 transition-transform {expandedSpaces.has(space.id) ? 'rotate-90' : ''}" 
                  fill="none" 
                  stroke="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
                </svg>
              </button> -->
              
              <!-- Space Name or Edit Input -->
              {#if editingSpaceId === space.id}
                <input
                  type="text"
                  bind:value={editingName}
                  on:blur={() => saveRename(space.id)}
                  on:keydown={(e) => handleKeydown(e, space.id)}
                  class="flex-1 px-2 py-1 text-sm bg-white dark:bg-gray-900 border border-primary-500 rounded focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              {:else}
                <span class="flex-1 text-sm font-medium truncate">
                  {space.name}
                </span>
              {/if}
              
              <!-- Action Buttons (visible on hover) -->
              {#if editingSpaceId !== space.id}
                <div class="ml-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                  <button
                    on:click|stopPropagation={() => startRename(space.id, space.name)}
                    class="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-500 dark:text-gray-400"
                    title="Rename"
                  >
                    <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                    </svg>
                  </button>
                  <button
                    on:click|stopPropagation={() => handleDeleteSpace(space.id, space.name)}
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
            {#if showContextMenu === space.id}
              <div
                role="menu"
                tabindex="-1"
                class="fixed z-50 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-1 min-w-[160px]"
                style="left: {contextMenuPosition.x}px; top: {contextMenuPosition.y}px;"
                on:click|stopPropagation
                on:keydown={(e) => e.key === 'Escape' && (showContextMenu = null)}
              >
                <button
                  on:click={() => startRename(space.id, space.name)}
                  class="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300"
                >
                  Rename
                </button>
                <button
                  on:click={() => handleDeleteSpace(space.id, space.name)}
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
