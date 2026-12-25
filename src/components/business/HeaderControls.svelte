<script lang="ts">
import { untrack } from 'svelte';
import { fade } from 'svelte/transition';
import { tooltip } from '$lib/actions/tooltip.svelte';
import { ANIMATION_SPEED } from '$lib/constants';
import { appState } from '$lib/core/app.svelte';
import { dataState } from '$lib/core/data.svelte';
import { MESSAGES } from '$lib/i18n';
import { sync } from '$lib/services/sync';
import Button from '../ui/Button.svelte';
import Icon, { type IconName } from '../ui/Icon.svelte';

const SPIN_CLASS = 'motion-safe:animate-spin motion-reduce:animate-[spin_6s_linear_infinite]';

const isSyncing = $derived(
  dataState.syncStatus === 'syncing' || dataState.syncStatus === 'checking'
);
const syncStatusConfig = $derived.by<{ icon: IconName; color: string; title: string }>(() => {
  if (!appState.isOnline)
    return {
      icon: 'wifi-off',
      color: 'text-on-surface-variant',
      title: MESSAGES.UI.STATUS_OFFLINE
    };
  if (!dataState.hasToken)
    return {
      icon: 'cloud-off',
      color: 'text-on-surface-variant/45',
      title: MESSAGES.UI.STATUS_NO_CONFIG
    };
  if (dataState.syncStatus === 'error' || dataState.syncStatus === 'conflict')
    return {
      icon: 'cloud-alert',
      color: 'text-on-error-container',
      title: MESSAGES.UI.STATUS_SYNC_ERROR
    };
  if (isSyncing)
    return {
      icon: 'loader',
      color: `text-primary ${SPIN_CLASS}`,
      title: MESSAGES.UI.STATUS_SYNCING
    };
  if (dataState.isDirty)
    return {
      icon: 'cloud',
      color: 'text-on-primary-container',
      title: MESSAGES.UI.STATUS_UNSAVED
    };
  return { icon: 'check', color: 'text-on-surface-variant/65', title: MESSAGES.UI.STATUS_SAVED };
});

const isErrorStatus = $derived(
  dataState.syncStatus === 'conflict' || dataState.syncStatus === 'error'
);

const canClickStatus = $derived(
  appState.isOnline && dataState.hasToken && (isErrorStatus || (dataState.isDirty && !isSyncing))
);

function openConflictConfirm() {
  appState.openConfirm({
    msg: MESSAGES.CONFIRM.CONFLICT_FORCE,
    confirmLabel: MESSAGES.UI.OVERWRITE_CLOUD,
    isDestructive: true,
    onConfirm: handleForcePush,
    secondaryAction: {
      label: MESSAGES.UI.USE_CLOUD,
      onClick: resetToCloud
    }
  });
}

function handleStatusClick() {
  if (dataState.syncStatus === 'conflict') {
    openConflictConfirm();
  } else if (dataState.syncStatus === 'error') {
    sync.init();
  } else if (dataState.isDirty) {
    handleSync();
  }
}

$effect(() => {
  if (dataState.syncStatus === 'conflict') {
    openConflictConfirm();
  }
});

let wasOnline = appState.isOnline;
$effect(() => {
  const online = appState.isOnline;
  if (online && !wasOnline) {
    untrack(() => {
      if (dataState.hasToken && dataState.syncStatus === 'error') {
        sync.init();
      }
    });
  }
  wasOnline = online;
});

function getSafeErrorMessage(e: unknown): string {
  if (dataState.syncError) return dataState.syncError;
  if (Error.isError(e)) return e.message;
  return MESSAGES.ERRORS.UNKNOWN;
}

async function handleForcePush() {
  try {
    await sync.forcePush();
    if (dataState.syncStatus === 'success') {
      appState.showToast(MESSAGES.TOAST.FORCE_PUSH_SUCCESS, 'success');
    }
  } catch (e: unknown) {
    const msg = getSafeErrorMessage(e);
    appState.showToast(`${MESSAGES.TOAST.FORCE_PUSH_FAIL}: ${msg}`, 'error');
  }
}

async function resetToCloud() {
  try {
    await sync.resetToRemote();
    if (dataState.syncStatus === 'success') {
      if (appState.isEditMode) {
        appState.toggleEditMode();
      }
      appState.showToast(MESSAGES.TOAST.RESET_SUCCESS, 'success');
    }
  } catch (e: unknown) {
    appState.showToast(getSafeErrorMessage(e), 'error');
  }
}

async function handleSync() {
  try {
    await sync.push();
    if (dataState.syncStatus === 'success') {
      if (appState.isEditMode) {
        appState.toggleEditMode();
      }
      appState.showToast(MESSAGES.TOAST.SYNC_SUCCESS, 'success');
    }
  } catch (e: unknown) {
    const msg = getSafeErrorMessage(e);
    appState.showToast(`${MESSAGES.TOAST.SYNC_FAIL_PREFIX}${msg}`, 'error');
  }
}

function handleReset() {
  appState.openConfirm({
    msg: MESSAGES.CONFIRM.DISCARD_CHANGES,
    onConfirm: resetToCloud,
    isDestructive: true
  });
}

// Disable pointer and focus on exiting controls during the overlapping fade transition.
function onGroupOutroStart(e: CustomEvent & { currentTarget: HTMLDivElement }) {
  e.currentTarget.inert = true;
  e.currentTarget.style.pointerEvents = 'none';
}

function onGroupIntroStart(e: CustomEvent & { currentTarget: HTMLDivElement }) {
  e.currentTarget.inert = false;
  e.currentTarget.style.pointerEvents = '';
}
</script>

<div class="justify-self-end flex items-center justify-end">
  <div class="flex items-center gap-2.5 h-10">
    {#if canClickStatus}
      <button
        type="button"
        onclick={handleStatusClick}
        class={[
          'relative flex items-center justify-center w-9 h-9 m3-state m3-morph-pill cursor-pointer',
          isErrorStatus
            ? 'bg-error-container text-on-error-container'
            : 'bg-primary-container text-on-primary-container'
        ]}
        {@attach tooltip(syncStatusConfig.title)}
      >
        <Icon name={syncStatusConfig.icon} class={['w-4 h-4', syncStatusConfig.color]} />
      </button>
    {:else}
      <div
        role="img"
        aria-label={syncStatusConfig.title}
        class="hidden sm:flex items-center justify-center w-9 h-9 rounded-full bg-surface-container border border-outline-variant/35 text-on-surface-variant"
        {@attach tooltip(syncStatusConfig.title)}
      >
        <Icon name={syncStatusConfig.icon} class={['w-4 h-4', syncStatusConfig.color]} />
      </div>
    {/if}

    <div class="grid">
      {#if appState.isEditMode}
        <div
          transition:fade={{ duration: ANIMATION_SPEED.FADE_NORMAL }}
          onintrostart={onGroupIntroStart}
          onoutrostart={onGroupOutroStart}
          class="col-start-1 row-start-1 m3-connected-group"
        >
          <Button
            variant="surface"
            size="icon"
            onclick={appState.toggleEditMode}
            title={MESSAGES.UI.TIP_EXIT_EDIT}
            class="tap-target"
          >
            <Icon name="x" class="w-5 h-5" />
          </Button>

          {#if dataState.hasToken}
            <Button
              variant="primary"
              size="icon"
              onclick={handleSync}
              title={isSyncing ? MESSAGES.UI.SYNCING : MESSAGES.UI.SAVE_AND_SYNC}
              disabled={!dataState.isDirty || isSyncing}
              class="tap-target"
            >
              {#if isSyncing}
                <Icon name="loader" class={['w-5 h-5', SPIN_CLASS]} />
              {:else}
                <Icon name="save" class="w-5 h-5" />
              {/if}
            </Button>

            <Button
              variant="error-tonal"
              size="icon"
              onclick={handleReset}
              title={MESSAGES.UI.RESET}
              disabled={!dataState.isDirty || isSyncing}
              class="tap-target"
            >
              <Icon name="rotate-ccw" class="w-5 h-5" />
            </Button>
          {/if}
        </div>
      {:else}
        <div
          transition:fade={{ duration: ANIMATION_SPEED.FADE_NORMAL }}
          onintrostart={onGroupIntroStart}
          onoutrostart={onGroupOutroStart}
          class="col-start-1 row-start-1 m3-connected-group"
        >
          <Button
            variant="surface"
            size="icon"
            onclick={appState.toggleTheme}
            title={MESSAGES.UI.TIP_SWITCH_THEME}
            class="tap-target"
          >
            <Icon name={appState.isDark ? 'moon' : 'sun'} class="w-5 h-5" />
          </Button>

          <Button
            variant="surface"
            size="icon"
            onclick={appState.toggleEditMode}
            title={MESSAGES.UI.TIP_ENTER_EDIT}
            class="tap-target"
          >
            <Icon name="pencil" class="w-5 h-5" />
          </Button>

          <div class="relative">
            <Button
              variant="surface"
              size="icon"
              onclick={appState.openConfig}
              title={!dataState.hasToken
                ? MESSAGES.UI.TIP_CONFIG_TOKEN
                : MESSAGES.MODAL.CONFIG_TITLE}
              class="tap-target"
            >
              <Icon name="settings" class="w-5 h-5" />
            </Button>
            {#if !dataState.hasToken}
              <span
                class="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary motion-safe:animate-pulse pointer-events-none"
              ></span>
            {/if}
          </div>
        </div>
      {/if}
    </div>
  </div>
</div>
