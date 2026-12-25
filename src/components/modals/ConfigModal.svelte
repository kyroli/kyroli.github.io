<script lang="ts">
import { untrack } from 'svelte';
import { tooltip } from '$lib/actions/tooltip.svelte';
import { appState } from '$lib/core/app.svelte';
import { dataState } from '$lib/core/data.svelte';
import { MESSAGES } from '$lib/i18n';
import { manager } from '$lib/services/manager';
import { sync } from '$lib/services/sync';
import Button from '../ui/Button.svelte';
import Input from '../ui/Input.svelte';
import Modal from '../ui/Modal.svelte';

let { onClose }: { onClose: () => void } = $props();

const currentRepo = $derived(
  dataState.config.owner ? `${dataState.config.owner}/${dataState.config.repo}` : ''
);

let repoPath = $state(untrack(() => currentRepo));
let token = $state(dataState.config.token);

let isSaving = $state(false);
let globalError = $state('');
let importInput = $state<HTMLInputElement | null>(null);

const saveBtnText = $derived(isSaving ? MESSAGES.UI.WAITING : MESSAGES.UI.SAVE_AND_SYNC);

async function handleSave() {
  globalError = '';

  const trimmedRepo = repoPath.trim();
  const trimmedToken = token.trim();

  if (trimmedRepo === currentRepo && trimmedToken === dataState.config.token) {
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
    globalError = Error.isError(e) ? e.message : MESSAGES.TOAST.UNKNOWN_ERROR;
  } finally {
    isSaving = false;
  }
}

function handleDisconnect() {
  appState.openConfirm({
    msg: MESSAGES.CONFIRM.DISCONNECT,
    confirmLabel: MESSAGES.MODAL.DISCONNECT,
    isDestructive: true,
    onConfirm: () => {
      sync.disconnect();
      appState.showToast(MESSAGES.TOAST.CONFIG_DISCONNECTED, 'success');
    }
  });
}

function handleExport() {
  globalError = '';
  try {
    manager.exportData();
    appState.showToast(MESSAGES.TOAST.BACKUP_DOWNLOADED, 'success');
  } catch (e: unknown) {
    globalError = Error.isError(e) ? e.message : MESSAGES.TOAST.UNKNOWN_ERROR;
  }
}

async function handleFileImport(e: Event & { currentTarget: HTMLInputElement }) {
  const input = e.currentTarget;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;

  globalError = '';
  try {
    const plan = await manager.prepareImport(file);

    if (plan.kind === 'html') {
      appState.openConfirm({
        msg: MESSAGES.CONFIRM.APPEND_BOOKMARKS(plan.groupCount, plan.siteCount),
        confirmLabel: MESSAGES.UI.APPEND_IMPORT,
        onConfirm: () => {
          plan.apply();
          appState.showToast(
            MESSAGES.TOAST.IMPORT_BOOKMARKS_SUCCESS(plan.groupCount, plan.siteCount),
            'success'
          );
        }
      });
      return;
    }

    appState.openConfirm({
      msg: MESSAGES.CONFIRM.RESTORE,
      confirmLabel: MESSAGES.UI.OVERWRITE_RESTORE,
      onConfirm: () => {
        plan.apply();
        appState.showToast(MESSAGES.TOAST.RESTORE_SUCCESS, 'success');
      },
      isDestructive: true
    });
  } catch (err: unknown) {
    globalError = Error.isError(err) ? err.message : MESSAGES.TOAST.IMPORT_FAIL_FORMAT;
  }
}

const footerClass =
  'mt-5 pt-4 border-t border-outline-variant/60 flex items-center justify-center gap-2 text-xs font-medium';
const actionBtnClass = 'relative px-3 py-1.5 text-primary m3-state m3-morph-pill cursor-pointer';
</script>

<Modal {onClose} title={MESSAGES.MODAL.CONFIG_TITLE} error={globalError}>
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
    <button
      type="button"
      onclick={handleExport}
      class={actionBtnClass}
      {@attach tooltip(MESSAGES.MODAL.EXPORT_TITLE)}
    >
      {MESSAGES.MODAL.EXPORT_DATA}
    </button>
    <span class="text-outline-variant" aria-hidden="true">|</span>

    <button
      type="button"
      onclick={() => importInput?.click()}
      class={actionBtnClass}
      {@attach tooltip(MESSAGES.MODAL.IMPORT_TITLE)}
    >
      {MESSAGES.MODAL.IMPORT_DATA}
    </button>
    {#if dataState.hasToken}
      <span class="text-outline-variant" aria-hidden="true">|</span>
      <button
        type="button"
        onclick={handleDisconnect}
        class="relative px-3 py-1.5 text-error [--state-color:var(--color-error)] m3-state m3-morph-pill cursor-pointer"
        {@attach tooltip(MESSAGES.MODAL.DISCONNECT_TITLE)}
      >
        {MESSAGES.MODAL.DISCONNECT}
      </button>
    {/if}
    <input
      bind:this={importInput}
      type="file"
      accept=".json,.html,.htm"
      class="hidden"
      onchange={handleFileImport}
    >
  </div>

  <div class="sr-only" role="status" aria-live="polite" aria-atomic="true">
    {appState.toast?.msg ?? ''}
  </div>
</Modal>
