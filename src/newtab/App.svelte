<script>
  import { onMount } from 'svelte';
  import { loadAllData, theme, toggleTheme, leftSidebarCollapsed, toggleLeftSidebar, rightSidebarCollapsed, toggleRightSidebar } from '../lib/stores.js';
  import SpaceList from './components/SpaceList.svelte';
  import CollectionList from './components/CollectionList.svelte';
  import TabList from './components/TabList.svelte';
  import RightSidebar from './components/RightSidebar.svelte';
  import CreateModal from './components/CreateModal.svelte';
  import ConfirmDialog from './components/ConfirmDialog.svelte';
  
  // Modal state
  let showCreateModal = false;
  let createModalTitle = '';
  let createModalLabel = '';
  let createModalCallback = null;
  
  // Confirm dialog state
  let showConfirmDialog = false;
  let confirmDialogTitle = '';
  let confirmDialogMessage = '';
  let confirmDialogCallback = null;
  let confirmDialogIsDanger = false;
  
  // Sidebar state for mobile
  let isSidebarOpen = false;
  
  // Loading state
  let isLoading = true;
  let loadError = null;
  
  // Apply theme class to document
  $: {
    if (typeof document !== 'undefined') {
      console.log('Applying theme:', $theme);
      if ($theme === 'dark') {
        document.documentElement.classList.add('dark');
        console.log('Dark class added to document');
      } else {
        document.documentElement.classList.remove('dark');
        console.log('Dark class removed from document');
      }
    }
  }
  
  // Load data on mount
  onMount(async () => {
    try {
      await loadAllData();
      isLoading = false;
    } catch (error) {
      console.error('Failed to load data:', error);
      loadError = error.message || 'Failed to load data';
      isLoading = false;
    }
  });
  
  // Handle theme toggle
  async function handleThemeToggle() {
    try {
      console.log('Theme toggle clicked, current theme:', $theme);
      const newTheme = await toggleTheme();
      console.log('Theme toggled to:', newTheme);
    } catch (error) {
      console.error('Failed to toggle theme:', error);
    }
  }
  
  // Handle left sidebar toggle
  async function handleLeftSidebarToggle() {
    try {
      console.log('Left sidebar toggle clicked, current state:', $leftSidebarCollapsed);
      await toggleLeftSidebar();
      console.log('Left sidebar toggled to:', $leftSidebarCollapsed);
    } catch (error) {
      console.error('Failed to toggle left sidebar:', error);
    }
  }
  
  // Handle right sidebar toggle
  async function handleRightSidebarToggle() {
    try {
      await toggleRightSidebar();
    } catch (error) {
      console.error('Failed to toggle right sidebar:', error);
    }
  }
  
  // Toggle sidebar for mobile
  function toggleSidebar() {
    isSidebarOpen = !isSidebarOpen;
  }
  
  // Close sidebar when clicking outside on mobile
  function closeSidebar() {
    if (isSidebarOpen) {
      isSidebarOpen = false;
    }
  }
  
  // Open create modal (for future use)
  function openCreateModal(title, label, callback) {
    createModalTitle = title;
    createModalLabel = label;
    createModalCallback = callback;
    showCreateModal = true;
  }
  
  // Handle create modal submit
  function handleCreateModalSubmit(event) {
    if (createModalCallback) {
      createModalCallback(event.detail.value);
    }
    showCreateModal = false;
  }
  
  // Handle create modal cancel
  function handleCreateModalCancel() {
    showCreateModal = false;
  }
  
  // Open confirm dialog (for future use)
  function openConfirmDialog(title, message, callback, isDanger = false) {
    confirmDialogTitle = title;
    confirmDialogMessage = message;
    confirmDialogCallback = callback;
    confirmDialogIsDanger = isDanger;
    showConfirmDialog = true;
  }
  
  // Handle confirm dialog confirm
  function handleConfirmDialogConfirm() {
    if (confirmDialogCallback) {
      confirmDialogCallback();
    }
    showConfirmDialog = false;
  }
  
  // Handle confirm dialog cancel
  function handleConfirmDialogCancel() {
    showConfirmDialog = false;
  }
</script>

<!-- Loading State -->
{#if isLoading}
  <div class="h-screen flex items-center justify-center bg-white dark:bg-gray-900">
    <div class="text-center">
      <svg class="w-12 h-12 mx-auto mb-4 text-primary-600 dark:text-primary-400 animate-spin" fill="none" viewBox="0 0 24 24">
        <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
        <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      <p class="text-gray-600 dark:text-gray-400 font-medium">Loading Tab Manager...</p>
    </div>
  </div>
{:else if loadError}
  <!-- Error State -->
  <div class="h-screen flex items-center justify-center bg-white dark:bg-gray-900">
    <div class="text-center max-w-md px-4">
      <svg class="w-16 h-16 mx-auto mb-4 text-red-500 dark:text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
      <h2 class="text-xl font-bold text-gray-900 dark:text-gray-100 mb-2">Failed to Load</h2>
      <p class="text-gray-600 dark:text-gray-400 mb-4">{loadError}</p>
      <button
        on:click={() => window.location.reload()}
        class="px-4 py-2 bg-primary-600 hover:bg-primary-700 text-white rounded-lg font-medium transition-colors"
      >
        Retry
      </button>
    </div>
  </div>
{:else}
  <!-- Full-page layout -->
  <div class="h-screen flex flex-col bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100">
  <!-- Header -->
  <header class="flex-shrink-0 h-16 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center px-4 md:px-6">
    <div class="flex items-center justify-between w-full">
      <!-- Left: Title and Mobile Menu Button -->
      <div class="flex items-center gap-4">
        <!-- Mobile Menu Button -->
        <button
          on:click={toggleSidebar}
          class="md:hidden p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 transition-colors"
          aria-label="Toggle sidebar"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
        
        <!-- App Title -->
        <h1 class="text-xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
          <svg class="w-6 h-6 text-primary-600 dark:text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
          Tab Manager
        </h1>
      </div>
      
      <!-- Right: Theme Toggle and Settings -->
      <div class="flex items-center gap-2">
        <!-- Theme Toggle Button -->
        <button
          on:click={handleThemeToggle}
          class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
          title={$theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
          aria-label="Toggle theme"
        >
          {#if $theme === 'light'}
            <!-- Moon icon for dark mode -->
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
            </svg>
          {:else}
            <!-- Sun icon for light mode -->
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
            </svg>
          {/if}
        </button>
        
        <!-- Settings Button (placeholder for future) -->
        <button
          class="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
          title="Settings"
          aria-label="Settings"
        >
          <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        </button>
      </div>
    </div>
  </header>
  
  <!-- Main Content Area with Sidebar - Three Column Layout -->
  <div class="flex-1 flex overflow-hidden">
    <!-- Sidebar Overlay for Mobile -->
    {#if isSidebarOpen}
      <div
        role="button"
        tabindex="-1"
        class="fixed inset-0 bg-black/50 z-40 md:hidden"
        on:click={closeSidebar}
        on:keydown={(e) => e.key === 'Escape' && closeSidebar()}
      ></div>
    {/if}
    
    <!-- Left Sidebar Container -->
    <aside
      class="fixed md:relative inset-y-0 left-0 z-50 md:z-0 flex flex-col bg-gray-50 dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 transform transition-all duration-300 ease-in-out md:transform-none {isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'} {$leftSidebarCollapsed ? 'md:w-[48px]' : 'md:w-[280px]'} w-[280px]"
    >
      <!-- Left Sidebar Toggle Button (Desktop) -->
      <button
        on:click={handleLeftSidebarToggle}
        class="hidden md:flex absolute -right-3 top-4 z-10 w-6 h-6 items-center justify-center bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full shadow-md hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        title={$leftSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-label={$leftSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <svg class="w-3 h-3 text-gray-600 dark:text-gray-400 transition-transform {$leftSidebarCollapsed ? '' : 'rotate-180'}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      
      <!-- Sidebar Content (hidden when collapsed on desktop) -->
      <div class="flex-1 flex flex-col overflow-hidden {$leftSidebarCollapsed ? 'md:hidden' : ''}">
        <!-- SpaceList Component -->
        <div class="flex-1 overflow-hidden">
          <SpaceList />
        </div>
        
        <!-- CollectionList Component -->
        <div class="flex-1 overflow-hidden border-t border-gray-200 dark:border-gray-700">
          <CollectionList />
        </div>
      </div>
    </aside>
    
    <!-- Main Content Area - Expands based on sidebar states -->
    <main class="flex-1 overflow-hidden transition-all duration-300 ease-in-out">
      <TabList />
    </main>
    
    <!-- Right Sidebar Container -->
    <aside
      class="relative flex flex-col bg-gray-50 dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 transition-all duration-300 ease-in-out {$rightSidebarCollapsed ? 'w-[48px]' : 'w-[320px]'}"
    >
      <!-- Right Sidebar Toggle Button -->
      <button
        on:click={handleRightSidebarToggle}
        class="absolute -left-3 top-4 z-10 w-6 h-6 flex items-center justify-center bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full shadow-md hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
        title={$rightSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-label={$rightSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
      >
        <svg class="w-3 h-3 text-gray-600 dark:text-gray-400 transition-transform {$rightSidebarCollapsed ? 'rotate-180' : ''}" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
        </svg>
      </button>
      
      <!-- Right Sidebar Content (hidden when collapsed) -->
      <div class="flex-1 overflow-hidden {$rightSidebarCollapsed ? 'hidden' : ''}">
        <RightSidebar />
      </div>
    </aside>
  </div>
</div>

<!-- Modals -->
<CreateModal
  bind:isOpen={showCreateModal}
  title={createModalTitle}
  inputLabel={createModalLabel}
  on:submit={handleCreateModalSubmit}
  on:cancel={handleCreateModalCancel}
/>

<ConfirmDialog
  bind:isOpen={showConfirmDialog}
  title={confirmDialogTitle}
  message={confirmDialogMessage}
  isDanger={confirmDialogIsDanger}
  onconfirm={handleConfirmDialogConfirm}
  oncancel={handleConfirmDialogCancel}
/>
{/if}
