<script>
  import { workspaces, activeWorkspaceId, setActiveWorkspace, activateWorkspace, deactivateWorkspace, createWorkspace, updateWorkspace, deleteWorkspace } from '../../lib/stores.js';
  import WorkspaceCard from './WorkspaceCard.svelte';
  import CreateModal from './CreateModal.svelte';
  import ConfirmDialog from './ConfirmDialog.svelte';

  // Local state
  let showCreateModal = false;
  let showDeleteConfirm = false;
  let deleteTarget = null;

  // Open create modal
  function handleCreateClick() {
    showCreateModal = true;
  }

  // Handle workspace creation from modal
  async function handleCreateSubmit(event) {
    const { value, secondValue } = event.detail;
    try {
      await createWorkspace(value, secondValue || undefined);
    } catch (error) {
      console.error('Failed to create workspace:', error);
      alert('Failed to create workspace. Please try again.');
    }
    showCreateModal = false;
  }

  function handleCreateCancel() {
    showCreateModal = false;
  }

  // Handle workspace selection — also activates the workspace
  async function handleSelect(event) {
    const { id } = event.detail;
    try {
      if ($activeWorkspaceId === id) return;
      await activateWorkspace(id);
    } catch (error) {
      console.error('Failed to select workspace:', error);
    }
  }

  // Handle workspace rename
  async function handleRename(event) {
    const { id, name } = event.detail;
    try {
      await updateWorkspace(id, { name });
    } catch (error) {
      console.error('Failed to rename workspace:', error);
      alert('Failed to rename workspace. Please try again.');
    }
  }

  // Handle workspace delete - show confirm dialog
  function handleDelete(event) {
    const { id, name } = event.detail;
    deleteTarget = { id, name };
    showDeleteConfirm = true;
  }

  // Confirm delete
  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await deleteWorkspace(deleteTarget.id);
    } catch (error) {
      console.error('Failed to delete workspace:', error);
      alert('Failed to delete workspace. Please try again.');
    }
    deleteTarget = null;
    showDeleteConfirm = false;
  }

  // Cancel delete
  function cancelDelete() {
    deleteTarget = null;
    showDeleteConfirm = false;
  }

  // Handle activate/deactivate
  async function handleActivate(event) {
    const { id } = event.detail;
    try {
      if ($activeWorkspaceId === id) {
        await deactivateWorkspace();
      } else {
        await activateWorkspace(id);
      }
    } catch (error) {
      console.error('Failed to activate workspace:', error);
    }
  }
</script>

<div class="h-full flex flex-col">
  <!-- Header -->
  <div class="p-4 border-b border-gray-200 dark:border-gray-700">
    <div class="flex items-center justify-between">
      <h2 class="text-lg font-semibold text-gray-900 dark:text-gray-100">Workspaces</h2>
      <button
        on:click={handleCreateClick}
        class="p-1.5 rounded-md hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
        title="Create Workspace"
      >
        <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
        </svg>
      </button>
    </div>
  </div>

  <!-- Workspace List -->
  <div class="flex-1 overflow-y-auto">
    {#if $workspaces.length === 0}
      <div class="p-4 text-center text-gray-500 dark:text-gray-400 text-sm">
        No workspaces yet. Create one to get started.
      </div>
    {:else}
      <ul class="py-2">
        {#each $workspaces as workspace (workspace.id)}
          <li>
            <WorkspaceCard
              {workspace}
              isActive={$activeWorkspaceId === workspace.id}
              on:select={handleSelect}
              on:rename={handleRename}
              on:delete={handleDelete}
              on:activate={handleActivate}
            />
          </li>
        {/each}
      </ul>
    {/if}
  </div>

  <!-- Create Workspace Modal -->
  <CreateModal
    bind:isOpen={showCreateModal}
    title="Create New Workspace"
    inputLabel="Workspace Name"
    placeholder="Enter workspace name..."
    showSecondField={true}
    secondFieldLabel="Focus Topic"
    secondFieldPlaceholder="What will you focus on in this workspace? (optional)"
    secondFieldMaxLength={500}
    on:submit={handleCreateSubmit}
    on:cancel={handleCreateCancel}
  />

  <!-- Delete Confirmation Dialog -->
  <ConfirmDialog
    bind:isOpen={showDeleteConfirm}
    title="Delete Workspace"
    message={deleteTarget ? `Are you sure you want to delete "${deleteTarget.name}"? This will also delete all tabs within this workspace.` : ''}
    confirmText="Delete"
    isDanger={true}
    onconfirm={confirmDelete}
    oncancel={cancelDelete}
  />
</div>
