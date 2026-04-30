<script>
  import { createEventDispatcher } from 'svelte';

  export let tab;
  export let draggable = true;
  export let isDragOver = false;
  export let isDragging = false;

  const dispatch = createEventDispatcher();

  function getFaviconUrl(tab) {
    if (tab.faviconUrl && tab.faviconUrl !== '') {
      return tab.faviconUrl;
    }
    return 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>';
  }

  function getDomain(url) {
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  }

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

  function handleRemove() {
    dispatch('remove', { id: tab.id });
  }

  function handleDragStart(event) {
    dispatch('dragstart', { event, id: tab.id });
  }

  function handleDragOver(event) {
    event.preventDefault();
    dispatch('dragover', { event, id: tab.id });
  }

  function handleDrop(event) {
    event.preventDefault();
    dispatch('drop', { event, id: tab.id });
  }

  function handleDragEnd() {
    dispatch('dragend');
  }
</script>

<div
  role="button"
  tabindex="0"
  draggable={draggable}
  on:dragstart={handleDragStart}
  on:dragover={handleDragOver}
  on:dragleave={() => dispatch('dragleave')}
  on:drop={handleDrop}
  on:dragend={handleDragEnd}
  class="tab-card group relative bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-3.5 transition-all duration-150 ease-out
    {draggable ? 'cursor-move' : 'cursor-default'}
    {isDragOver ? 'border-primary-500 dark:border-primary-400 border-2 scale-[1.02]' : ''}
    {isDragging ? 'opacity-50 scale-95' : ''}"
  title={tab.url}
>
  <!-- Remove button -->
  <button
    on:click|stopPropagation={handleRemove}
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

  <!-- Title -->
  <h3 class="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2 line-clamp-2 min-h-[2.5rem]">
    {tab.title || 'Untitled'}
  </h3>

  <!-- URL -->
  <a
    href={tab.url}
    target="_blank"
    rel="noopener noreferrer"
    on:click|stopPropagation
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

<style>
  .tab-card:hover {
    transform: translateY(-2px) scale(1.02);
    box-shadow: 0 8px 25px -5px rgba(0, 0, 0, 0.1), 0 4px 10px -5px rgba(0, 0, 0, 0.04);
  }

  :global(.dark) .tab-card:hover {
    box-shadow: 0 8px 25px -5px rgba(0, 0, 0, 0.4), 0 4px 10px -5px rgba(0, 0, 0, 0.2);
  }
</style>
