<script>
  import { createEventDispatcher } from 'svelte';
  import { slide } from 'svelte/transition';
  import TabCard from './TabCard.svelte';

  export let domain = '';
  export let tabs = [];
  export let faviconUrl = '';

  const dispatch = createEventDispatcher();

  let expanded = false;

  $: isSingleTab = tabs.length === 1;
  // Auto-expand single-tab groups
  $: if (isSingleTab) expanded = true;

  function toggle() {
    if (!isSingleTab) {
      expanded = !expanded;
    }
  }

  function handleOpenAll() {
    dispatch('openall', { domain, tabs });
  }

  function handleRemoveGroup() {
    dispatch('removegroup', { domain, tabs });
  }

  function handleRemoveTab(event) {
    dispatch('removetab', event.detail);
  }

  function handleDragStart(event) {
    dispatch('dragstart', event.detail);
  }

  function handleDragOver(event) {
    dispatch('dragover', event.detail);
  }

  function handleDrop(event) {
    dispatch('drop', event.detail);
  }

  function handleDragEnd() {
    dispatch('dragend');
  }
</script>

<div class="domain-group">
  <!-- Group Header -->
  <div
    on:click={toggle}
    on:keydown={(e) => e.key === 'Enter' && toggle()}
    role="button"
    tabindex="0"
    class="w-full flex items-center gap-3 px-4 py-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors group"
    class:cursor-default={isSingleTab}
  >
    <!-- Favicon -->
    <div class="w-5 h-5 flex-shrink-0">
      <img
        src={faviconUrl}
        alt=""
        class="w-full h-full rounded"
        on:error={(e) => {
          e.target.src = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="gray"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';
        }}
      />
    </div>

    <!-- Domain name -->
    <span class="text-sm font-medium text-gray-700 dark:text-gray-300 flex-1 text-left truncate">
      {domain}
    </span>

    <!-- Tab count badge -->
    <span class="px-2 py-0.5 text-xs font-medium rounded-full bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300">
      {tabs.length} tab{tabs.length !== 1 ? 's' : ''}
    </span>

    <!-- Quick actions -->
    <!-- svelte-ignore a11y_click_events_have_key_events a11y_no_static_element_interactions -->
    <div class="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity" on:click|stopPropagation>
      <button
        on:click={handleOpenAll}
        class="p-1 rounded hover:bg-primary-100 dark:hover:bg-primary-900/30 text-gray-400 hover:text-primary-600 dark:hover:text-primary-400"
        title="Open all tabs in this group"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
        </svg>
      </button>
      <button
        on:click={handleRemoveGroup}
        class="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-400 hover:text-red-600 dark:hover:text-red-400"
        title="Remove all tabs from this domain"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>

    <!-- Expand chevron -->
    {#if !isSingleTab}
      <svg
        class="w-4 h-4 text-gray-400 transition-transform duration-200 {expanded ? 'rotate-180' : ''}"
        fill="none" stroke="currentColor" viewBox="0 0 24 24"
      >
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" />
      </svg>
    {/if}
  </div>

  <!-- Collapsed: stacked card preview -->
  {#if !expanded && !isSingleTab}
    <div class="stacked-preview relative mt-2 ml-8 h-8">
      <div class="absolute inset-x-0 top-0 h-2 bg-gray-100 dark:bg-gray-700 rounded-t-lg border border-b-0 border-gray-200 dark:border-gray-600 opacity-60 transform translate-y-0"></div>
      <div class="absolute inset-x-1 top-1 h-2 bg-gray-50 dark:bg-gray-750 rounded-t-lg border border-b-0 border-gray-200 dark:border-gray-600 opacity-40 transform translate-y-0"></div>
    </div>
  {/if}

  <!-- Expanded: show tab cards -->
  {#if expanded}
    <div transition:slide={{ duration: 200 }} class="mt-3 ml-4 pl-4 border-l-2 border-gray-200 dark:border-gray-700">
      <div class="grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
        {#each tabs as tab (tab.id)}
          <TabCard
            {tab}
            on:remove={handleRemoveTab}
            on:dragstart={handleDragStart}
            on:dragover={handleDragOver}
            on:dragleave={() => dispatch('dragleave')}
            on:drop={handleDrop}
            on:dragend={handleDragEnd}
          />
        {/each}
      </div>
    </div>
  {/if}
</div>
