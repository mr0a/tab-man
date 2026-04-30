<script>
  import { createEventDispatcher } from 'svelte';
  
  // Props
  export let isOpen = false;
  export let title = 'Create New Item';
  export let inputLabel = 'Name';
  export let placeholder = 'Enter name...';
  export let initialValue = '';
  export let maxLength = 100;
  export let showSecondField = false;
  export let secondFieldLabel = 'Description';
  export let secondFieldPlaceholder = '';
  export let secondFieldMaxLength = 500;
  
  // Event dispatcher
  const dispatch = createEventDispatcher();
  
  // Local state
  let inputValue = initialValue;
  let secondValue = '';
  let error = '';
  let inputElement;
  
  // Reactive: Reset input when modal opens
  $: if (isOpen) {
    inputValue = initialValue;
    secondValue = '';
    error = '';
    // Focus input after modal transition
    setTimeout(() => {
      inputElement?.focus();
    }, 100);
  }
  
  // Validate input
  function validateInput(value) {
    if (!value || !value.trim()) {
      return 'Name is required';
    }
    if (value.trim().length < 2) {
      return 'Name must be at least 2 characters';
    }
    if (value.trim().length > maxLength) {
      return `Name must be less than ${maxLength} characters`;
    }
    return '';
  }
  
  // Handle submit
  function handleSubmit() {
    const validationError = validateInput(inputValue);
    if (validationError) {
      error = validationError;
      return;
    }
    
    dispatch('submit', { value: inputValue.trim(), secondValue: secondValue.trim() });
    handleClose();
  }
  
  // Handle cancel
  function handleCancel() {
    dispatch('cancel');
    handleClose();
  }
  
  // Close modal
  function handleClose() {
    inputValue = '';
    secondValue = '';
    error = '';
  }
  
  // Handle backdrop click
  function handleBackdropClick(event) {
    if (event.target === event.currentTarget) {
      handleCancel();
    }
  }
  
  // Handle keyboard events
  function handleKeydown(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      handleSubmit();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      handleCancel();
    }
  }
  
  // Clear error when user types
  function handleInput() {
    if (error) {
      error = '';
    }
  }
</script>

{#if isOpen}
  <!-- Modal Backdrop -->
  <div
    role="dialog"
    aria-modal="true"
    aria-labelledby="modal-title"
    tabindex="-1"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm transition-opacity duration-200"
    on:click={handleBackdropClick}
    on:keydown={handleKeydown}
  >
    <!-- Modal Container -->
    <div
      class="bg-white dark:bg-gray-800 rounded-lg shadow-xl w-full max-w-md mx-4 transform transition-all duration-200 scale-100"
    >
      <!-- Modal Header -->
      <div class="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <h2 id="modal-title" class="text-xl font-semibold text-gray-900 dark:text-gray-100">
          {title}
        </h2>
      </div>
      
      <!-- Modal Body -->
      <div class="px-6 py-4">
        <div class="space-y-4">
          <!-- Input Label -->
          <label for="modal-input" class="block text-sm font-medium text-gray-700 dark:text-gray-300">
            {inputLabel}
          </label>
          
          <!-- Input Field -->
          <input
            id="modal-input"
            type="text"
            bind:value={inputValue}
            bind:this={inputElement}
            on:input={handleInput}
            placeholder={placeholder}
            maxlength={maxLength}
            class="w-full px-4 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 transition-colors
              {error 
                ? 'border-red-500 dark:border-red-500 focus:ring-red-500 dark:focus:ring-red-500' 
                : 'border-gray-300 dark:border-gray-600 focus:ring-primary-500 dark:focus:ring-primary-500'}
              bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100
              placeholder-gray-400 dark:placeholder-gray-500"
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={error ? 'input-error' : undefined}
          />
          
          <!-- Error Message -->
          {#if error}
            <p id="input-error" class="text-sm text-red-600 dark:text-red-400 flex items-center gap-1">
              <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fill-rule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clip-rule="evenodd" />
              </svg>
              {error}
            </p>
          {/if}
          
          <!-- Character Count -->
          <div class="text-xs text-gray-500 dark:text-gray-400 text-right">
            {inputValue.length} / {maxLength}
          </div>

          <!-- Second Field (optional) -->
          {#if showSecondField}
            <label for="modal-second-input" class="block text-sm font-medium text-gray-700 dark:text-gray-300">
              {secondFieldLabel}
            </label>
            <textarea
              id="modal-second-input"
              bind:value={secondValue}
              placeholder={secondFieldPlaceholder}
              maxlength={secondFieldMaxLength}
              rows="3"
              class="w-full px-4 py-2 text-sm border rounded-lg focus:outline-none focus:ring-2 transition-colors
                border-gray-300 dark:border-gray-600 focus:ring-primary-500 dark:focus:ring-primary-500
                bg-white dark:bg-gray-900 text-gray-900 dark:text-gray-100
                placeholder-gray-400 dark:placeholder-gray-500 resize-none"
            ></textarea>
            <div class="text-xs text-gray-500 dark:text-gray-400 text-right">
              {secondValue.length} / {secondFieldMaxLength}
            </div>
          {/if}
        </div>
      </div>
      
      <!-- Modal Footer -->
      <div class="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
        <button
          type="button"
          on:click={handleCancel}
          class="px-4 py-2 text-sm font-medium rounded-lg transition-colors
            bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300
            hover:bg-gray-200 dark:hover:bg-gray-600
            focus:outline-none focus:ring-2 focus:ring-gray-500 dark:focus:ring-gray-400"
        >
          Cancel
        </button>
        <button
          type="button"
          on:click={handleSubmit}
          class="px-4 py-2 text-sm font-medium rounded-lg transition-colors
            bg-primary-600 dark:bg-primary-500 text-white
            hover:bg-primary-700 dark:hover:bg-primary-600
            focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400
            disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={!inputValue.trim()}
        >
          Confirm
        </button>
      </div>
    </div>
  </div>
{/if}

<style>
  /* Smooth transitions for modal appearance */
  @keyframes fadeIn {
    from {
      opacity: 0;
    }
    to {
      opacity: 1;
    }
  }
  
  @keyframes scaleIn {
    from {
      transform: scale(0.95);
      opacity: 0;
    }
    to {
      transform: scale(1);
      opacity: 1;
    }
  }
  
  [role="dialog"] {
    animation: fadeIn 200ms ease-out;
  }
  
  [role="dialog"] > div {
    animation: scaleIn 200ms ease-out;
  }
</style>
