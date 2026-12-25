<script lang="ts">
import { siteIcon } from '$lib/actions/icon.svelte';
import { tooltip } from '$lib/actions/tooltip.svelte';
import { getPresetEngineIcon } from '$lib/config/search';
import { appState } from '$lib/core/app.svelte';
import { dataState } from '$lib/core/data.svelte';
import { MESSAGES } from '$lib/i18n';
import { resolveEngineSampleUrl } from '$lib/search';
import { manager } from '$lib/services/manager';
import type { SearchEngine } from '$lib/types';
import { getDomain } from '$lib/url';
import Button from '../ui/Button.svelte';
import Icon from '../ui/Icon.svelte';
import Input from '../ui/Input.svelte';
import Modal from '../ui/Modal.svelte';

let { onClose }: { onClose: () => void } = $props();

let editingId = $state<string | null>(null);
let isFormOpen = $state(false);
let name = $state('');
let url = $state('');
let error = $state('');
let shouldRestoreFocus = false;
let returnFocusEngineId: string | null = null;

const modalTitle = $derived(
  !isFormOpen
    ? MESSAGES.MODAL.ENGINE_TITLE
    : editingId
      ? MESSAGES.MODAL.ENGINE_TITLE_EDIT
      : MESSAGES.MODAL.ENGINE_TITLE_NEW
);

function openCreate() {
  shouldRestoreFocus = true;
  returnFocusEngineId = null;
  editingId = null;
  name = '';
  url = '';
  error = '';
  isFormOpen = true;
}

function openEdit(engine: SearchEngine) {
  shouldRestoreFocus = true;
  returnFocusEngineId = engine.id;
  editingId = engine.id;
  name = engine.name;
  url = engine.url;
  error = '';
  isFormOpen = true;
}

function focusFormInput(form: HTMLFormElement) {
  form.querySelector<HTMLElement>('input')?.focus();
}

function restoreListFocus(container: HTMLDivElement) {
  if (!shouldRestoreFocus) return;
  shouldRestoreFocus = false;
  const target = returnFocusEngineId
    ? container.querySelector<HTMLElement>(
        `[data-engine-edit="${CSS.escape(returnFocusEngineId)}"]`
      )
    : null;
  (target ?? container.querySelector<HTMLElement>('[data-engine-add]'))?.focus();
}

function closeForm() {
  isFormOpen = false;
  editingId = null;
  error = '';
}

function handleSave() {
  error = '';
  try {
    manager.saveEngine({ id: editingId ?? undefined, name, url });
    appState.showToast(MESSAGES.TOAST.ENGINE_SAVED, 'success');
    closeForm();
  } catch (e: unknown) {
    error = Error.isError(e) ? e.message : MESSAGES.TOAST.SITE_URL_ERROR;
  }
}

function handleDelete(engine: SearchEngine) {
  manager.deleteEngine(engine.id);
  if (appState.currentEngineId === engine.id) {
    appState.setEngine(dataState.engines[0].id);
  }
  appState.showToast(MESSAGES.TOAST.ENGINE_DELETED, 'success');
}

function handleReset() {
  manager.resetEngines();
  if (!dataState.engines.some((e) => e.id === appState.currentEngineId)) {
    appState.setEngine(dataState.engines[0].id);
  }
  appState.showToast(MESSAGES.TOAST.ENGINE_RESET, 'success');
}

const rowActionClass =
  'relative w-8 h-8 flex items-center justify-center text-on-surface-variant hover:text-on-surface m3-state m3-morph-pill cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed';
</script>

<Modal {onClose} title={modalTitle} error={isFormOpen ? error : ''}>
  {#if isFormOpen}
    <form
      {@attach focusFormInput}
      onsubmit={(e) => {
        e.preventDefault();
        handleSave();
      }}
      class="space-y-4"
    >
      <Input
        label={MESSAGES.MODAL.ENGINE_LABEL_NAME}
        bind:value={name}
        placeholder={MESSAGES.MODAL.ENGINE_NAME_PLACEHOLDER}
        oninput={() => (error = '')}
        required
      />

      <div class="space-y-1.5">
        <Input
          label={MESSAGES.MODAL.ENGINE_LABEL_URL}
          bind:value={url}
          placeholder={MESSAGES.MODAL.ENGINE_URL_PLACEHOLDER}
          oninput={() => (error = '')}
          required
        />
        <p class="text-[11px] text-on-surface-variant/80 ml-1 leading-relaxed">
          {MESSAGES.MODAL.ENGINE_URL_HINT}
        </p>
      </div>

      <div class="flex justify-end gap-2 pt-2">
        <Button variant="ghost" type="button" onclick={closeForm}>
          {MESSAGES.UI.CANCEL}
        </Button>
        <Button type="submit">
          {MESSAGES.UI.COMPLETE}
        </Button>
      </div>
    </form>
  {:else}
    <div {@attach restoreListFocus} class="flex flex-col gap-3">
      <div class="max-h-[300px] overflow-y-auto scrollbar-thin flex flex-col gap-1.5 pr-0.5">
        {#each dataState.engines as engine, index (engine.id)}
          {const presetIcon = $derived(getPresetEngineIcon(engine))}
          {const sampleUrl = $derived(resolveEngineSampleUrl(engine.url))}
          <div
            class="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-surface-container-low border border-outline-variant/45 hover:border-outline-variant/80 transition-[border-color] duration-150"
          >
            <div
              class="shrink-0 w-8 h-8 rounded-lg bg-icon-container ring-1 ring-outline-variant/25 flex items-center justify-center overflow-hidden p-1.5"
            >
              {#if presetIcon}
                <img
                  src={presetIcon}
                  alt={engine.name}
                  class="w-full h-full object-contain dark:invert pointer-events-none"
                >
              {:else}
                <img
                  {@attach siteIcon(sampleUrl)}
                  alt={engine.name}
                  class="w-full h-full object-contain rounded-[4px] pointer-events-none"
                >
              {/if}
            </div>

            <div class="min-w-0 flex-1 flex flex-col">
              <span class="text-sm font-medium text-on-surface truncate leading-snug">
                {engine.name}
              </span>
              <span class="text-[11px] font-mono text-on-surface-variant/80 truncate leading-tight">
                {getDomain(sampleUrl)}
              </span>
            </div>

            <div class="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                disabled={index === 0}
                onclick={() => manager.moveEngine(engine.id, -1)}
                class={rowActionClass}
                {@attach tooltip(MESSAGES.UI.MOVE_UP)}
              >
                <Icon name="chevron-up" class="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={index === dataState.engines.length - 1}
                onclick={() => manager.moveEngine(engine.id, 1)}
                class={rowActionClass}
                {@attach tooltip(MESSAGES.UI.MOVE_DOWN)}
              >
                <Icon name="chevron-down" class="w-4 h-4" />
              </button>
              <button
                type="button"
                data-engine-edit={engine.id}
                onclick={() => openEdit(engine)}
                class={rowActionClass}
                {@attach tooltip(MESSAGES.MODAL.ENGINE_EDIT)}
              >
                <Icon name="pencil" class="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={dataState.engines.length <= 1}
                onclick={() => handleDelete(engine)}
                class="relative w-8 h-8 flex items-center justify-center text-on-surface-variant hover:text-error [--state-color:var(--color-error)] m3-state m3-morph-pill cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                {@attach tooltip(MESSAGES.MODAL.ENGINE_DELETE)}
              >
                <Icon name="trash" class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        {/each}
      </div>

      <div class="flex items-center justify-between gap-2 pt-2">
        <Button
          variant="ghost"
          disabled={!dataState.hasCustomEngines}
          onclick={handleReset}
          class="px-3 text-xs"
        >
          {MESSAGES.MODAL.ENGINE_RESET}
        </Button>

        <Button variant="tonal" data-engine-add onclick={openCreate}>
          <Icon name="plus" class="w-4 h-4" />
          {MESSAGES.MODAL.ENGINE_ADD}
        </Button>
      </div>
    </div>
  {/if}
</Modal>
