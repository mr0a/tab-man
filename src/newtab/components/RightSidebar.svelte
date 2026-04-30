<script>
  import { onMount } from "svelte";
  import {
    activeWorkspace,
    activeWorkspaceId,
    saveCurrentTabs,
    autoSyncEnabled,
    toggleAutoSync,
    syncNow,
  } from "../../lib/stores.js";

  let windows = $state([]);
  let collapsedWindows = $state(new Set());
  let syncing = $state(false);

  async function loadWindows() {
    try {
      const browserWindows = await chrome.windows.getAll({ populate: true });
      windows = browserWindows.map((win) => ({
        id: win.id,
        focused: win.focused,
        tabs: win.tabs || [],
      }));
      collapsedWindows = new Set(windows.map((win) => win.id));
    } catch (error) {
      console.error("Failed to load windows:", error);
    }
  }

  function toggleWindow(windowId) {
    if (collapsedWindows.has(windowId)) {
      collapsedWindows.delete(windowId);
    } else {
      collapsedWindows.add(windowId);
    }
    collapsedWindows = new Set(collapsedWindows);
  }

  async function saveAllCurrentTabs() {
    if (!$activeWorkspace) return;
    try {
      await saveCurrentTabs();
    } catch (error) {
      console.error("Failed to save tabs:", error);
    }
  }

  async function handleSyncNow() {
    if (!$activeWorkspace || syncing) return;
    syncing = true;
    try {
      await syncNow();
    } catch (error) {
      console.error("Failed to sync:", error);
    } finally {
      syncing = false;
      loadWindows();
    }
  }

  async function handleToggleAutoSync() {
    try {
      await toggleAutoSync();
    } catch (error) {
      console.error("Failed to toggle auto-sync:", error);
    }
  }

  async function focusWindow(window) {
    try {
      await chrome.windows.update(window.id, { focused: true });
    } catch (error) {
      console.error("Failed to focus window:", error);
    }
  }

  onMount(() => {
    loadWindows();

    const handleTabUpdate = () => loadWindows();
    chrome.tabs.onCreated.addListener(handleTabUpdate);
    chrome.tabs.onRemoved.addListener(handleTabUpdate);
    chrome.tabs.onUpdated.addListener(handleTabUpdate);

    return () => {
      chrome.tabs.onCreated.removeListener(handleTabUpdate);
      chrome.tabs.onRemoved.removeListener(handleTabUpdate);
      chrome.tabs.onUpdated.removeListener(handleTabUpdate);
    };
  });
</script>

<div
  class="h-full flex flex-col bg-gray-50 dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700"
>
  <!-- Active Workspace Info -->
  {#if $activeWorkspace}
    <div class="p-4 border-b border-gray-200 dark:border-gray-700">
      <h3 class="text-sm font-semibold text-gray-900 dark:text-gray-100">Active Workspace</h3>
      <p class="text-sm font-medium text-primary-600 dark:text-primary-400 mt-1">{$activeWorkspace.name}</p>
      {#if $activeWorkspace.focusTopic}
        <p class="text-xs text-gray-500 dark:text-gray-400 mt-0.5 italic">{$activeWorkspace.focusTopic}</p>
      {/if}
      <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
        {$activeWorkspace.tabCount || 0} tabs · Created {new Date($activeWorkspace.createdAt).toLocaleDateString()}
      </p>

      <!-- Sync Controls -->
      <div class="mt-3 flex items-center gap-2">
        <button
          onclick={handleSyncNow}
          disabled={syncing}
          class="flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 hover:bg-primary-200 dark:hover:bg-primary-900/50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          title="Sync current tabs to workspace"
        >
          <svg class="w-3.5 h-3.5 {syncing ? 'animate-spin' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          {syncing ? 'Syncing...' : 'Sync Now'}
        </button>
      </div>

      <!-- Auto-sync toggle -->
      <div class="mt-2 flex items-center justify-between">
        <span class="text-xs text-gray-600 dark:text-gray-400">Auto-sync tabs</span>
        <button
          onclick={handleToggleAutoSync}
          class="relative inline-flex h-5 w-9 items-center rounded-full transition-colors {$autoSyncEnabled ? 'bg-primary-600' : 'bg-gray-300 dark:bg-gray-600'}"
          role="switch"
          aria-checked={$autoSyncEnabled}
          title={$autoSyncEnabled ? 'Disable auto-sync' : 'Enable auto-sync'}
        >
          <span class="inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform {$autoSyncEnabled ? 'translate-x-4.5' : 'translate-x-0.5'}"></span>
        </button>
      </div>
    </div>
  {/if}

  <!-- Header -->
  <div class="flex justify-between p-4 border-b border-gray-200 dark:border-gray-700">
    <div>
      <h2 class="text-lg font-semibold text-gray-900 dark:text-gray-100">
        Open Windows
      </h2>
      <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
        Browser tabs across windows
      </p>
    </div>
    {#if $activeWorkspaceId}
      <button title="Save all tabs to workspace" onclick={() => saveAllCurrentTabs()}>
        <svg
          class="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4"
          />
        </svg>
      </button>
    {/if}
  </div>

  <!-- Windows List -->
  <div class="flex-1 overflow-y-auto">
    {#if windows.length > 0}
      {#each windows as window (window.id)}
        <div class="border-b border-gray-200 dark:border-gray-700">
          <!-- Window Header -->
          <div
            class="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          >
            <div class="flex items-center gap-2">
              <button
                title="Toggle tabs list for this window"
                onclick={() => toggleWindow(window.id)}
              >
                <svg
                  class="w-4 h-4 text-gray-600 dark:text-gray-400 transition-transform {collapsedWindows.has(
                    window.id,
                  )
                    ? ''
                    : 'rotate-90'}"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M9 5l7 7-7 7"
                  />
                </svg>
              </button>
              <button onclick={() => focusWindow(window)}>
                <span
                  class="text-sm font-medium text-gray-900 dark:text-gray-100"
                >
                  Window {window.focused ? "(Active)" : ""}
                </span>
              </button>
            </div>
            <span class="text-xs text-gray-500 dark:text-gray-400">
              {window.tabs.length} tabs
            </span>
          </div>

          <!-- Tabs List (collapsible) -->
          {#if !collapsedWindows.has(window.id)}
            <div class="bg-white dark:bg-gray-900">
              {#each window.tabs as tab (tab.id)}
                <div
                  class="w-full px-4 py-2 flex items-start gap-3 border-b border-gray-100 dark:border-gray-800 last:border-b-0"
                >
                  <!-- Favicon -->
                  <img
                    src={tab.favIconUrl ||
                      'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="gray" d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2z"/></svg>'}
                    alt=""
                    class="w-4 h-4 mt-0.5 flex-shrink-0"
                  />

                  <!-- Tab Info -->
                  <div class="flex-1 min-w-0 text-left">
                    <p
                      class="text-sm text-gray-900 dark:text-gray-100 truncate"
                    >
                      {tab.title || "Untitled"}
                    </p>
                    {#if tab.url.startsWith("http")}
                      <p
                        class="text-xs text-gray-500 dark:text-gray-400 truncate"
                      >
                        {new URL(tab.url).hostname}
                      </p>
                    {:else}
                      <p
                        class="text-xs text-gray-500 dark:text-gray-400 truncate"
                      >
                        {tab.url}
                      </p>
                    {/if}
                  </div>
                </div>
              {/each}
            </div>
          {/if}
        </div>
      {/each}
    {:else}
      <div class="p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
        No open windows
      </div>
    {/if}
  </div>

  <!-- Footer Note -->
  {#if !$activeWorkspaceId}
    <div
      class="p-3 bg-yellow-50 dark:bg-yellow-900/20 border-t border-yellow-200 dark:border-yellow-800"
    >
      <p class="text-xs text-yellow-800 dark:text-yellow-200">
        Select a workspace to manage tabs
      </p>
    </div>
  {/if}
</div>
