<script lang="ts">
import { onMount } from 'svelte';
import { cubicOut } from 'svelte/easing';
import { prefersReducedMotion } from 'svelte/motion';
import { fade, fly } from 'svelte/transition';
import { ANIMATION_SPEED } from '$lib/constants';
import { appState } from '$lib/core/app.svelte';
import { dataState } from '$lib/core/data.svelte';
import { MESSAGES } from '$lib/i18n';
import { sync } from '$lib/services/sync';
import Catalog from './components/business/Catalog.svelte';
import Header from './components/business/Header.svelte';
import LoadingSkeleton from './components/business/LoadingSkeleton.svelte';
import SiteGrid from './components/business/SiteGrid.svelte';
import TooltipContainer from './components/business/TooltipContainer.svelte';
import ConfigModal from './components/modals/ConfigModal.svelte';
import EngineModal from './components/modals/EngineModal.svelte';
import GroupModal from './components/modals/GroupModal.svelte';
import SiteModal from './components/modals/SiteModal.svelte';
import Button from './components/ui/Button.svelte';
import Modal from './components/ui/Modal.svelte';

const SKELETON_DELAY = 200;

let showSkeleton = $state(false);

const toastClass = $derived(
  appState.toast?.type === 'error'
    ? 'bg-error text-on-error border border-error/25 shadow-level-2'
    : 'bg-inverse-surface text-inverse-on-surface border border-outline-variant/25 shadow-level-2'
);

onMount(() => {
  sync.init();

  const timer = setTimeout(() => {
    if (!dataState.isReady) {
      showSkeleton = true;
    }
  }, SKELETON_DELAY);

  return () => clearTimeout(timer);
});

function runConfirmAction(action: () => void) {
  appState.closeModal();
  action();
}

// Re-promote after modal transitions commit so toast stays above dialog backdrops.
function keepToastOnTop(node: HTMLElement) {
  void appState.modal;
  void appState.toast;
  if (!node.matches(':popover-open')) node.showPopover();
  queueMicrotask(() => {
    if (!node.isConnected) return;
    if (node.matches(':popover-open')) node.hidePopover();
    node.showPopover();
  });
}
</script>

<svelte:head>
  <title>{MESSAGES.UI.APP_NAME} - {MESSAGES.UI.SUBTITLE}</title>
  <meta name="description" content={MESSAGES.UI.DESCRIPTION}>
</svelte:head>

<div class="min-h-dvh w-full bg-surface text-on-surface pb-20">
  <div class="w-full max-w-[1800px] mx-auto px-4 sm:px-6 lg:px-12">
    <Header />

    <div
      class={[
        dataState.groups.length > 1 &&
          'xl:grid xl:grid-cols-[172px_minmax(0,1fr)] xl:gap-10 xl:items-start'
      ]}
    >
      <Catalog />

      <main class="min-w-0">
        {#if dataState.isReady}
          <div in:fade={{ duration: ANIMATION_SPEED.FADE_SLOW }}>
            {#if dataState.groups.length === 0 &&
              !appState.isEditMode &&
              appState.modal?.type !== 'config'}
              <div
                transition:fade={{ duration: ANIMATION_SPEED.FADE_NORMAL }}
                class="flex flex-col items-center justify-center py-14 gap-4 text-on-surface-variant"
              >
                <p class="font-medium text-sm">
                  {dataState.hasToken ? MESSAGES.UI.EMPTY_GROUPS : MESSAGES.UI.TIP_CONFIG_GITHUB}
                </p>
                <div class="flex items-center gap-2">
                  <Button
                    variant="tonal"
                    onclick={() => {
                      appState.toggleEditMode();
                      appState.openGroupModal();
                    }}
                  >
                    {MESSAGES.UI.NEW_GROUP}
                  </Button>
                  {#if !dataState.hasToken}
                    <Button variant="surface" onclick={appState.openConfig}>
                      {MESSAGES.MODAL.CONFIG_TITLE}
                    </Button>
                  {/if}
                </div>
              </div>
            {/if}
            <SiteGrid />
          </div>
        {:else if dataState.syncError}
          <div
            in:fade={{ duration: ANIMATION_SPEED.FADE_NORMAL }}
            class="flex flex-col items-center justify-center py-20 text-error font-medium gap-4"
          >
            <p>{dataState.syncError}</p>
            <Button variant="tonal" onclick={appState.openConfig}>
              {MESSAGES.UI.CHECK_CONFIG}
            </Button>
          </div>
        {:else if showSkeleton && dataState.syncStatus === 'checking'}
          <div in:fade={{ duration: ANIMATION_SPEED.FADE_NORMAL }}>
            <LoadingSkeleton />
          </div>
        {/if}
      </main>
    </div>
  </div>

  {#if appState.modal?.type === 'config'}
    <ConfigModal onClose={appState.closeModal} />
  {/if}

  {#if appState.modal?.type === 'engines'}
    <EngineModal onClose={appState.closeModal} />
  {/if}

  {#if appState.modal?.type === 'site'}
    {const { groupId, siteId } = $derived(appState.modal)}
    <SiteModal {groupId} {siteId} onClose={appState.closeModal} />
  {/if}

  {#if appState.modal?.type === 'group'}
    {const { groupId } = $derived(appState.modal)}
    <GroupModal {groupId} onClose={appState.closeModal} />
  {/if}

  {#if appState.modal?.type === 'confirm'}
    {#key appState.modal}
      {const { msg, isDestructive, onConfirm, confirmLabel, secondaryAction } = $derived(
        appState.modal
      )}
      <Modal onClose={appState.closeModal} title={MESSAGES.UI.CONFIRM_ACTION}>
        <div class="space-y-5">
          <p
            class="text-on-surface-variant text-sm leading-relaxed whitespace-pre-line text-pretty wrap-anywhere"
          >
            {msg}
          </p>
          <div class="flex flex-wrap justify-end gap-2 pt-2">
            <Button
              variant="ghost"
              data-autofocus={isDestructive || undefined}
              onclick={appState.closeModal}
            >
              {MESSAGES.UI.CANCEL}
            </Button>
            {#if secondaryAction}
              <Button
                variant={secondaryAction.isDestructive ? 'error-tonal' : 'tonal'}
                onclick={() => runConfirmAction(secondaryAction.onClick)}
              >
                {secondaryAction.label}
              </Button>
            {/if}
            <Button
              variant={isDestructive ? 'danger' : 'primary'}
              data-autofocus={!isDestructive || undefined}
              onclick={() => runConfirmAction(onConfirm)}
            >
              {confirmLabel ?? MESSAGES.UI.CONFIRM}
            </Button>
          </div>
        </div>
      </Modal>
    {/key}
  {/if}

  <TooltipContainer />

  <div
    role={appState.modal ? undefined : 'status'}
    aria-live={appState.modal ? undefined : 'polite'}
    aria-atomic="true"
  >
    {#if appState.toast}
      <div
        {@attach keepToastOnTop}
        popover="manual"
        in:fly={{
          y: prefersReducedMotion.current ? 0 : 10,
          duration: ANIMATION_SPEED.FADE_NORMAL,
          easing: cubicOut
        }}
        out:fade={{ duration: ANIMATION_SPEED.FADE_FAST }}
        class="fixed inset-auto bottom-10 left-1/2 -translate-x-1/2 w-full max-w-sm px-4 py-0 m-0 pointer-events-none bg-transparent border-none outline-none overflow-visible"
      >
        <div class={['px-5 py-3.5 rounded-xl text-sm font-medium text-center', toastClass]}>
          {appState.toast.msg}
        </div>
      </div>
    {/if}
  </div>
</div>
