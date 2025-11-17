<script>
  import { onMount } from "svelte";
  import { activeCollection, addTabToCollection } from "../../lib/stores.js";

  let windows = $state([]);
  let collapsedWindows = $state(new Set());

  /**
   * Load current browser windows and tabs
   */
  async function loadWindows() {
    try {
      const browserWindows = await chrome.windows.getAll({ populate: true });
      windows = browserWindows.map((win) => ({
        id: win.id,
        focused: win.focused,
        tabs: win.tabs || [],
      }));
    } catch (error) {
      console.error("Failed to load windows:", error);
    }
  }

  /**
   * Toggle window collapse state
   * @param {number} windowId - Window ID
   */
  function toggleWindow(windowId) {
    if (collapsedWindows.has(windowId)) {
      collapsedWindows.delete(windowId);
    } else {
      collapsedWindows.add(windowId);
    }
    collapsedWindows = new Set(collapsedWindows);
  }

  /**
   * Save a single tab to active collection
   * @param {Object} tab - Chrome tab object
   */
  async function saveTab(tab) {
    if (!$activeCollection) return;

    try {
      await addTabToCollection(tab);
    } catch (error) {
      console.error("Failed to save tab:", error);
    }
  }

  /**
   * Save all tabs from a window
   * @param {Array} windowTabs - Array of Chrome tab objects
   */
  async function saveAllTabsFromWindow(windowTabs) {
    if (!$activeCollection) return;

    try {
      for (const tab of windowTabs) {
        await addTabToCollection(tab);
        chrome.tabs.discard(tab.id);
      }
    } catch (error) {
      console.error("Failed to save tabs:", error);
    }
  }

  /**
   * Focus the provided window on screen
   * @param window - The window object which needs to be focused
   */
  async function focusWindow(window) {
    try {
      await chrome.windows.update(window.id, { focused: true });
    } catch (error) {
      console.error("Failed ot focus window:", error);
    }
  }

  onMount(() => {
    loadWindows();

    // Refresh when tabs change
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
  <!-- Header -->
  <div class="p-4 border-b border-gray-200 dark:border-gray-700">
    <h2 class="text-lg font-semibold text-gray-900 dark:text-gray-100">
      Open Windows
    </h2>
    <p class="text-xs text-gray-500 dark:text-gray-400 mt-1">
      Click tabs to save to collection
    </p>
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
            <div class="flex gap-2">
              <button
                title="Save all tabs in the window"
                onclick={() => saveAllTabsFromWindow(window.tabs)}
                disabled={!$activeCollection}
                class="disabled:cursor-not-allowed"
              >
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
              <span class="text-xs text-gray-500 dark:text-gray-400">
                {window.tabs.length} tabs
              </span>
            </div>
          </div>

          <!-- Tabs List (collapsible) -->
          {#if !collapsedWindows.has(window.id)}
            <div class="bg-white dark:bg-gray-900">
              {#each window.tabs as tab (tab.id)}
                <button
                  onclick={() => saveTab(tab)}
                  disabled={!$activeCollection}
                  class="w-full px-4 py-2 flex items-start gap-3 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors disabled:opacity-50 disabled:cursor-not-allowed border-b border-gray-100 dark:border-gray-800 last:border-b-0"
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
                </button>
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
  {#if !$activeCollection}
    <div
      class="p-3 bg-yellow-50 dark:bg-yellow-900/20 border-t border-yellow-200 dark:border-yellow-800"
    >
      <p class="text-xs text-yellow-800 dark:text-yellow-200">
        Select a collection to save tabs
      </p>
    </div>
  {/if}
</div>
