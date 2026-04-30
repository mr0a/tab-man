<script>
  import { onMount } from 'svelte';
  import { StorageManager } from '../lib/storage.js';

  const storageManager = new StorageManager();

  let theme = 'light';
  let isExporting = false;
  let isImporting = false;
  let statusMessage = '';
  let statusType = ''; // 'success' | 'error'

  let fileInput;

  onMount(async () => {
    theme = await storageManager.getTheme();
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    }
  });

  async function handleExport() {
    isExporting = true;
    statusMessage = '';
    
    try {
      const jsonStr = await storageManager.exportData();
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      
      const date = new Date().toISOString().split('T')[0];
      a.download = `tab-manager-backup-${date}.json`;
      
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      showStatus('Export successful! Your data has been saved.', 'success');
    } catch (err) {
      console.error('Export failed:', err);
      showStatus(`Export failed: ${err.message}`, 'error');
    } finally {
      isExporting = false;
    }
  }

  function triggerImport() {
    if (fileInput) {
      fileInput.click();
    }
  }

  async function handleImport(event) {
    const file = event.target.files[0];
    if (!file) return;

    isImporting = true;
    statusMessage = '';

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const jsonStr = e.target.result;
        const stats = await storageManager.importData(jsonStr);
        showStatus(
          `Import successful! Merged ${stats.spaces} spaces, ${stats.collections} collections, and ${stats.tabs} new tabs.`, 
          'success'
        );
        // Reset file input
        event.target.value = '';
      } catch (err) {
        console.error('Import failed:', err);
        showStatus(`Import failed: ${err.message}`, 'error');
        event.target.value = '';
      } finally {
        isImporting = false;
      }
    };
    
    reader.onerror = () => {
      showStatus('Failed to read the selected file.', 'error');
      isImporting = false;
      event.target.value = '';
    };

    reader.readAsText(file);
  }

  function showStatus(message, type) {
    statusMessage = message;
    statusType = type;
    
    // Auto-hide success messages after 5 seconds
    if (type === 'success') {
      setTimeout(() => {
        if (statusMessage === message) {
          statusMessage = '';
        }
      }, 5000);
    }
  }
</script>

<div class="min-h-screen bg-gray-50 dark:bg-gray-900 text-gray-900 dark:text-gray-100 flex flex-col items-center py-10 px-4">
  <div class="w-full max-w-2xl">
    <!-- Header -->
    <header class="mb-8 flex items-center gap-3">
      <svg class="w-8 h-8 text-primary-600 dark:text-primary-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
      <h1 class="text-3xl font-bold">Settings</h1>
    </header>

    <!-- Main Content -->
    <main class="space-y-6">
      
      <!-- Status Message -->
      {#if statusMessage}
        <div class="p-4 rounded-lg flex items-start gap-3 {statusType === 'error' ? 'bg-red-50 text-red-700 dark:bg-red-900/20 dark:text-red-400 border border-red-200 dark:border-red-800' : 'bg-green-50 text-green-700 dark:bg-green-900/20 dark:text-green-400 border border-green-200 dark:border-green-800'}">
          {#if statusType === 'error'}
            <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
          {:else}
            <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" /></svg>
          {/if}
          <div class="flex-1 text-sm font-medium">{statusMessage}</div>
          <button on:click={() => statusMessage = ''} class="opacity-70 hover:opacity-100 transition-opacity">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
          </button>
        </div>
      {/if}

      <!-- Data Backup Section -->
      <section class="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-200 dark:border-gray-700 overflow-hidden">
        <div class="p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 class="text-xl font-semibold mb-2">Data Backup</h2>
          <p class="text-sm text-gray-600 dark:text-gray-400">Export your spaces, collections, and tabs to a JSON file, or restore them from a previous backup. Imports will safely merge with your existing data without creating duplicates.</p>
        </div>
        
        <div class="p-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
          
          <!-- Export Card -->
          <div class="flex flex-col items-start border border-gray-200 dark:border-gray-700 rounded-lg p-5">
            <div class="p-3 bg-primary-50 dark:bg-primary-900/20 rounded-full text-primary-600 dark:text-primary-400 mb-4">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
            </div>
            <h3 class="font-semibold text-lg mb-1">Export Data</h3>
            <p class="text-sm text-gray-600 dark:text-gray-400 mb-6 flex-1">Download a copy of all your saved tabs and collections.</p>
            <button 
              on:click={handleExport}
              disabled={isExporting || isImporting}
              class="w-full flex items-center justify-center gap-2 px-4 py-2 bg-primary-600 hover:bg-primary-700 disabled:bg-primary-400 text-white rounded-lg font-medium transition-colors"
            >
              {isExporting ? 'Exporting...' : 'Export to JSON'}
            </button>
          </div>

          <!-- Import Card -->
          <div class="flex flex-col items-start border border-gray-200 dark:border-gray-700 rounded-lg p-5">
            <div class="p-3 bg-primary-50 dark:bg-primary-900/20 rounded-full text-primary-600 dark:text-primary-400 mb-4">
              <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            </div>
            <h3 class="font-semibold text-lg mb-1">Import Data</h3>
            <p class="text-sm text-gray-600 dark:text-gray-400 mb-6 flex-1">Restore your data from a backup file. Existing tabs won't be duplicated.</p>
            
            <input 
              type="file" 
              accept=".json,application/json" 
              bind:this={fileInput}
              on:change={handleImport}
              class="hidden"
            />
            
            <button 
              on:click={triggerImport}
              disabled={isExporting || isImporting}
              class="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-300 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 disabled:opacity-50 text-gray-900 dark:text-gray-100 rounded-lg font-medium transition-colors"
            >
              {isImporting ? 'Importing...' : 'Select JSON File'}
            </button>
          </div>

        </div>
      </section>

    </main>
  </div>
</div>