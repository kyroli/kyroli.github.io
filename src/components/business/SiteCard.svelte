<script lang="ts">
import { siteIcon } from '$lib/actions/icon.svelte';
import { tooltip } from '$lib/actions/tooltip.svelte';
import { UI_CONSTANTS } from '$lib/constants';
import { appState } from '$lib/core/app.svelte';
import { MESSAGES } from '$lib/i18n';
import { manager } from '$lib/services/manager';
import type { Site } from '$lib/types';
import { getDomain } from '$lib/url';
import Icon from '../ui/Icon.svelte';

let { site, groupId }: { site: Site; groupId: string } = $props();

const baseClass = `${UI_CONSTANTS.CARD_HEIGHT} px-3 py-2.5 sm:px-4 sm:py-3.5 flex items-center gap-2.5 sm:gap-3.5 relative overflow-hidden group m3-state m3-morph-card`;
const imgClass = 'w-full h-full object-contain rounded-[5px] pointer-events-none';

function handleDelete() {
  appState.openConfirm({
    msg: MESSAGES.CONFIRM.DELETE_SITE,
    onConfirm: () => {
      manager.deleteSite(groupId, site.id);
      appState.showToast(MESSAGES.TOAST.SITE_DELETED, 'success');
    },
    isDestructive: true
  });
}

function handleKeyDown(e: KeyboardEvent & { currentTarget: HTMLDivElement }) {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    e.currentTarget.click();
  }
}
</script>

{#snippet content()}
  <div
    class="relative z-10 shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-icon-container ring-1 ring-outline-variant/25 flex items-center justify-center overflow-hidden p-1.5 scale-100 will-change-transform transition-transform duration-[var(--duration-spring-fast-spatial)] ease-[var(--ease-spring-fast-spatial)] group-hover:scale-105"
  >
    <img
      {@attach siteIcon(site.url)}
      class={imgClass}
      loading="lazy"
      decoding="async"
      alt={site.name}
    >
  </div>

  <div class="flex flex-col overflow-hidden pointer-events-none min-w-0 flex-1 gap-0.5">
    <span class="text-[13.5px] sm:text-[15px] font-semibold text-on-surface truncate leading-snug">
      {site.name}
    </span>
    <span
      class="text-[11px] font-medium font-mono text-on-surface-variant/80 truncate leading-tight"
      >{getDomain(site.url)}</span
    >
  </div>
{/snippet}

<div class="relative h-full">
  {#if appState.isEditMode}
    <!-- biome-ignore lint/a11y/useSemanticElements: draggable card container cannot use a native button -->
    <div
      role="button"
      tabindex="0"
      onclick={() => appState.openSiteModal(groupId, site.id)}
      onkeydown={handleKeyDown}
      class={[
        baseClass,
        'cursor-move bg-surface-container-low border border-dashed border-outline-variant/85 hover:border-primary hover:border-solid hover:bg-surface-container'
      ]}
    >
      {@render content()}
    </div>
  {:else}
    <a
      href={site.url}
      target="_blank"
      rel="noopener noreferrer"
      class={[
        baseClass,
        'bg-surface-container border border-outline-variant/55 dark:border-outline-variant/45 hover:border-outline-variant hover:shadow-level-1'
      ]}
    >
      {@render content()}
    </a>
  {/if}

  {#if appState.isEditMode}
    <button
      type="button"
      class="site-delete-btn absolute -top-2 -right-2 w-7 h-7 flex items-center justify-center cursor-pointer z-20 bg-surface-container-highest text-on-surface-variant border border-outline-variant/65 shadow-level-1 m3-state m3-morph-pill hover:scale-105 hover:bg-error-container hover:text-on-error-container hover:border-error/40 focus-visible:bg-error-container focus-visible:text-on-error-container focus-visible:border-error/40 [--state-color:var(--color-error)]"
      onclick={handleDelete}
      {@attach tooltip(MESSAGES.UI.TIP_DELETE_SITE)}
    >
      <Icon name="trash" class="w-3.5 h-3.5" />
    </button>
  {/if}
</div>
