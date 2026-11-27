<script lang="ts">
import { fade } from 'svelte/transition';
import { tooltip } from '$lib/actions/tooltip.svelte';
import { ANIMATION_SPEED } from '$lib/constants';
import { appState } from '$lib/core/app.svelte';
import { dataState } from '$lib/core/data.svelte';
import { MESSAGES } from '$lib/i18n';
import { manager } from '$lib/services/manager';
import { sync } from '$lib/services/sync';
import Button from '../ui/Button.svelte';
import Input from '../ui/Input.svelte';
import Modal from '../ui/Modal.svelte';

let { onClose }: { onClose: () => void } = $props();

let repoPath = $state(
  dataState.config.owner ? `${dataState.config.owner}/${dataState.config.repo}` : ''
);
let token = $state(dataState.config.token || '');

let isSaving = $state(false);
let globalError = $state('');
let importInput = $state<HTMLInputElement | null>(null);

const saveBtnText = $derived(isSaving ? MESSAGES.UI.WAITING : MESSAGES.UI.SAVE_AND_SYNC);

async function handleSave() {
  globalError = '';

  const trimmedRepo = repoPath.trim();
  const trimmedToken = token.trim();
  const currentRepo = dataState.config.owner
    ? `${dataState.config.owner}/${dataState.config.repo}`
    : '';

  if (trimmedRepo === currentRepo && trimmedToken === (dataState.config.token || '')) {
    onClose();
    return;
  }

  if (!trimmedRepo || !trimmedToken) {
    globalError = MESSAGES.TOAST.CONFIG_INCOMPLETE;
    return;
  }

  try {
    isSaving = true;

    await sync.connectRepository(trimmedRepo, trimmedToken);

    if (dataState.syncStatus === 'error') {
      globalError = dataState.syncError || MESSAGES.TOAST.UNKNOWN_ERROR;
    } else if (dataState.syncStatus !== 'conflict') {
      appState.showToast(MESSAGES.TOAST.CONFIG_SAVED, 'success');
      if (appState.modal?.type === 'config') {
        onClose();
      }
    }
  } catch (e: unknown) {
    globalError = e instanceof Error ? e.message : MESSAGES.TOAST.UNKNOWN_ERROR;
  } finally {
    isSaving = false;
  }
}

function handleExport() {
  globalError = '';
  try {
    manager.exportData();
    appState.showToast(MESSAGES.TOAST.BACKUP_DOWNLOADED, 'success');
  } catch (e: unknown) {
    globalError = e instanceof Error ? e.message : MESSAGES.TOAST.UNKNOWN_ERROR;
  }
}

function handleFileImport(e: Event & { currentTarget: HTMLInputElement }) {
  const input = e.currentTarget;

  if (input.files?.[0]) {
    const file = input.files[0];

    appState.openConfirm({
      msg: MESSAGES.CONFIRM.RESTORE,
      onConfirm: async () => {
        try {
          await manager.importData(file);
          appState.showToast(MESSAGES.TOAST.RESTORE_SUCCESS, 'success');
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : MESSAGES.TOAST.IMPORT_FAIL_FORMAT;
          appState.showToast(message, 'error');
        }
      },
      isDestructive: true
    });
    input.value = '';
  }
}

const errorBannerClass =
  'bg-danger/10 border border-danger/20 rounded-xl p-3 text-danger text-xs font-bold';
const footerClass =
  'mt-6 pt-5 border-t border-border/40 flex items-center justify-center text-xs font-bold text-text-dim/60';
const actionBtnClass = 'hover:text-primary transition-colors cursor-pointer';
</script>

<Modal {onClose} title={MESSAGES.MODAL.CONFIG_TITLE}>
  {#if globalError}
    <div
      role="alert"
      transition:fade={{ duration: ANIMATION_SPEED.FADE_FAST }}
      class={errorBannerClass}
    >
      {globalError}
    </div>
  {/if}

  <form
    onsubmit={(e) => {
      e.preventDefault();
      handleSave();
    }}
  >
    <div class="space-y-4">
      <Input
        id="username"
        name="username"
        autocomplete="username"
        label={MESSAGES.MODAL.CONFIG_LABEL_REPO}
        bind:value={repoPath}
        placeholder={MESSAGES.MODAL.CONFIG_PLACEHOLDER_REPO}
        oninput={() => (globalError = '')}
        required
      />

      <Input
        id="password"
        name="password"
        autocomplete="current-password"
        label={MESSAGES.MODAL.CONFIG_LABEL_TOKEN}
        bind:value={token}
        type="password"
        placeholder={MESSAGES.MODAL.CONFIG_PLACEHOLDER_TOKEN}
        oninput={() => (globalError = '')}
        class="tracking-widest"
        required
      />
    </div>

    <Button type="submit" disabled={isSaving} class="mt-6 w-full">
      {saveBtnText}
    </Button>
  </form>

  <div class={footerClass}>
    <div class="flex gap-4">
      <button
        type="button"
        onclick={handleExport}
        class={actionBtnClass}
        {@attach tooltip(MESSAGES.MODAL.EXPORT_TITLE)}
      >
        {MESSAGES.MODAL.EXPORT_DATA}
      </button>
      <span class="opacity-30">|</span>

      <button
        type="button"
        onclick={() => importInput?.click()}
        class={actionBtnClass}
        {@attach tooltip(MESSAGES.MODAL.IMPORT_TITLE)}
      >
        {MESSAGES.MODAL.IMPORT_DATA}
      </button>
      <input
        bind:this={importInput}
        type="file"
        accept=".json"
        class="hidden"
        onchange={handleFileImport}
      >
    </div>
  </div>

  <div class="sr-only" role="status" aria-live="polite" aria-atomic="true">
    {appState.toast?.msg ?? ''}
  </div>
</Modal>
