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
import { promoteToTopLayer } from '$lib/utils';
import Catalog from './components/business/Catalog.svelte';
import Header from './components/business/Header.svelte';
import LoadingSkeleton from './components/business/LoadingSkeleton.svelte';
import SiteGrid from './components/business/SiteGrid.svelte';
import TooltipContainer from './components/business/TooltipContainer.svelte';
import ConfigModal from './components/modals/ConfigModal.svelte';
import GroupModal from './components/modals/GroupModal.svelte';
import SiteModal from './components/modals/SiteModal.svelte';
import Button from './components/ui/Button.svelte';
import Modal from './components/ui/Modal.svelte';

const SKELETON_DELAY = 200;

let showSkeleton = $state(false);

onMount(() => {
  sync.init();

  const timer = setTimeout(() => {
    if (!dataState.isReady) {
      showSkeleton = true;
    }
  }, SKELETON_DELAY);

  return () => clearTimeout(timer);
});
const toastClass = $derived(
  appState.toast?.type === 'error'
    ? 'bg-danger border-danger text-white shadow-float'
    : 'bg-surface border-border text-text shadow-float'
);
</script>

<svelte:head>
  <title>{MESSAGES.UI.APP_NAME} - {MESSAGES.UI.SUBTITLE}</title>
  <meta name="description" content={MESSAGES.UI.DESCRIPTION}>
  <meta name="theme-color" content={appState.isDark ? '#09090b' : '#f4f4f5'}>
</svelte:head>

<div class="min-h-dvh w-full bg-bg text-text pb-20">
  <div
    class={[
      'w-full max-w-[1800px] mx-auto px-6 lg:px-12 transition-[padding] duration-300',
      dataState.groups.length > 1 && 'xl:pl-[220px] xl:pr-12'
    ]}
  >
    <Header />
    <Catalog />

    <main>
      {#if dataState.isReady}
        <div in:fade={{ duration: ANIMATION_SPEED.FADE_SLOW }}>
          {#if !dataState.hasToken && appState.modal?.type !== 'config'}
            <div
              transition:fade={{ duration: ANIMATION_SPEED.FADE_NORMAL }}
              class="flex flex-col items-center justify-center py-10 opacity-50 text-text-dim"
            >
              <p class="font-bold">{MESSAGES.UI.TIP_CONFIG_GITHUB}</p>
            </div>
          {/if}
          <SiteGrid />
        </div>
      {:else if dataState.syncError}
        <div
          in:fade={{ duration: ANIMATION_SPEED.FADE_NORMAL }}
          class="flex flex-col items-center justify-center py-20 text-danger font-bold"
        >
          <p>{dataState.syncError}</p>
          <button
            type="button"
            onclick={() => appState.openConfig()}
            class="mt-4 underline cursor-pointer"
          >
            {MESSAGES.UI.CHECK_CONFIG}
          </button>
        </div>
      {:else if showSkeleton && dataState.syncStatus === 'checking'}
        <div in:fade={{ duration: ANIMATION_SPEED.FADE_NORMAL }}>
          <LoadingSkeleton />
        </div>
      {/if}
    </main>
  </div>

  {#if appState.modal?.type === 'config'}
    <ConfigModal onClose={appState.closeModal} />
  {/if}

  {#if appState.modal?.type === 'site'}
    {@const { groupId, siteId } = appState.modal}
    <SiteModal {groupId} {siteId} onClose={appState.closeModal} />
  {/if}

  {#if appState.modal?.type === 'group'}
    {@const { groupId } = appState.modal}
    <GroupModal {groupId} onClose={appState.closeModal} />
  {/if}

  {#if appState.modal?.type === 'confirm'}
    {#key appState.modal}
      {@const { msg, isDestructive, onConfirm } = appState.modal}
      <Modal onClose={appState.closeModal} title={MESSAGES.UI.CONFIRM_ACTION}>
        <div class="space-y-5 pt-1">
          <p
            class="text-text-dim font-bold text-sm leading-relaxed whitespace-pre-line text-pretty"
          >
            {msg}
          </p>
          <div class="flex gap-3 pt-2">
            <Button
              variant="outline"
              data-autofocus={isDestructive || undefined}
              onclick={appState.closeModal}
              class="flex-1 text-text-dim"
              >{MESSAGES.UI.CANCEL}</Button
            >
            <Button
              variant={isDestructive ? 'danger' : 'primary'}
              onclick={() => {
                const action = onConfirm;
                appState.closeModal();
                action();
              }}
              class="flex-1"
            >
              {MESSAGES.UI.CONFIRM}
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
        {@attach promoteToTopLayer}
        popover="manual"
        in:fly={{
          y: prefersReducedMotion.current ? 0 : 10,
          duration: ANIMATION_SPEED.FADE_NORMAL,
          easing: cubicOut
        }}
        out:fade={{ duration: ANIMATION_SPEED.FADE_FAST }}
        class="fixed inset-auto bottom-10 left-1/2 -translate-x-1/2 w-full max-w-sm px-4 py-0 m-0 pointer-events-none bg-transparent border-none outline-none overflow-visible"
      >
        <div
          class={[
            'px-6 py-4 rounded-xl text-sm font-bold tracking-tight text-center border',
            toastClass
          ]}
        >
          {appState.toast.msg}
        </div>
      </div>
    {/if}
  </div>
</div>
