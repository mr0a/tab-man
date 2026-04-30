<script>
  import { createEventDispatcher } from 'svelte';

  // Props
  export let workspace;
  export let isActive = false;

  const dispatch = createEventDispatcher();

  // Local state
  let isEditing = false;
  let editName = '';

  // Start inline rename
  function startRename() {
    isEditing = true;
    editName = workspace.name;
    setTimeout(() => {
      const input = document.getElementById(`rename-${workspace.id}`);
      input?.focus();
      input?.select();
    }, 50);
  }

  function saveRename() {
    if (editName.trim() && editName.trim() !== workspace.name) {
      dispatch('rename', { id: workspace.id, name: editName.trim() });
    }
    isEditing = false;
    editName = '';
  }

  function cancelRename() {
    isEditing = false;
    editName = '';
  }

  function handleKeydown(event) {
    if (event.key === 'Enter') {
      saveRename();
    } else if (event.key === 'Escape') {
      cancelRename();
    }
  }

  function handleSelect() {
    dispatch('select', { id: workspace.id });
  }

  function handleDelete() {
    dispatch('delete', { id: workspace.id, name: workspace.name });
  }

  function handleActivate() {
    dispatch('activate', { id: workspace.id });
  }

  function handleDoubleClick() {
    startRename();
  }

  $: tabCount = workspace.tabs?.length || 0;
</script>

<div
  role="button"
  tabindex="0"
  class="group flex items-center px-4 py-2.5 cursor-pointer transition-colors
    {isActive
      ? 'bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border-l-3 border-primary-600 dark:border-primary-400'
      : 'hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 border-l-3 border-transparent'}"
  on:click={handleSelect}
  on:dblclick={handleDoubleClick}
  on:keydown={(e) => e.key === 'Enter' && handleSelect()}
>
  <div class="flex-1 min-w-0">
    {#if isEditing}
      <input
        id="rename-{workspace.id}"
        type="text"
        bind:value={editName}
        on:blur={saveRename}
        on:keydown={handleKeydown}
        on:click|stopPropagation
        class="w-full px-2 py-1 text-sm bg-white dark:bg-gray-900 border border-primary-500 rounded focus:outline-none focus:ring-2 focus:ring-primary-500 text-gray-900 dark:text-gray-100"
      />
    {:else}
      <div class="flex items-center gap-2">
        <span class="text-sm font-medium truncate">{workspace.name}</span>
        {#if isActive}
          <span class="flex-shrink-0 px-1.5 py-0.5 text-[10px] font-semibold rounded bg-primary-600 dark:bg-primary-500 text-white leading-none">
            Active
          </span>
        {/if}
      </div>
      {#if workspace.focusTopic}
        <p class="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">{workspace.focusTopic}</p>
      {/if}
    {/if}
  </div>

  <!-- Tab count badge -->
  {#if !isEditing && tabCount > 0}
    <span class="flex-shrink-0 ml-2 px-2 py-0.5 text-xs font-medium rounded-full bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
      {tabCount}
    </span>
  {/if}

  <!-- Action buttons (visible on hover) -->
  {#if !isEditing}
    <div class="ml-2 opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1 flex-shrink-0">
      <!-- Activate/Deactivate -->
      <button
        on:click|stopPropagation={handleActivate}
        class="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-500 dark:text-gray-400"
        title={isActive ? 'Deactivate' : 'Activate'}
      >
        {#if isActive}
          <!-- Stop icon -->
          <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
            <rect x="6" y="6" width="12" height="12" rx="1" />
          </svg>
        {:else}
          <!-- Play icon -->
          <svg class="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        {/if}
      </button>
      <!-- Rename -->
      <button
        on:click|stopPropagation={startRename}
        class="p-1 rounded hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-500 dark:text-gray-400"
        title="Rename"
      >
        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
        </svg>
      </button>
      <!-- Delete -->
      <button
        on:click|stopPropagation={handleDelete}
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
