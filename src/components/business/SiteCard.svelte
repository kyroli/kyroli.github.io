<script lang="ts">
import { tooltip } from '$lib/actions/tooltip.svelte';
import { UI_CONSTANTS } from '$lib/constants';
import { appState } from '$lib/core/app.svelte';
import { MESSAGES } from '$lib/i18n';
import { manager } from '$lib/services/manager';
import type { Site } from '$lib/types';
import { getDomain, siteIcon } from '$lib/utils';
import Icon from '../ui/Icon.svelte';

let { site, groupId }: { site: Site; groupId: string } = $props();

const baseClass = `${UI_CONSTANTS.CARD_HEIGHT} px-4 py-3.5 flex items-center gap-3.5 relative overflow-hidden group m3-state m3-morph-card`;
const imgClass = 'w-full h-full object-contain pointer-events-none';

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

function handleKeyDown(e: KeyboardEvent) {
  if ((e.key === 'Enter' || e.key === ' ') && e.currentTarget instanceof HTMLElement) {
    e.preventDefault();
    e.currentTarget.click();
  }
}
</script>

{#snippet content()}
  <div
    class="relative z-10 shrink-0 w-10 h-10 rounded-xl bg-icon-container flex items-center justify-center overflow-hidden p-2 transition-transform duration-300 ease-[var(--ease-spring-fast-spatial)] group-hover:scale-105"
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
    <span class="text-[15px] font-semibold text-on-surface truncate leading-snug">{site.name}</span>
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
        'cursor-move bg-surface-container-low border border-dashed border-outline-variant hover:border-primary hover:border-solid'
      ]}
    >
      {@render content()}
    </div>
  {:else}
    <a
      href={site.url}
      target="_blank"
      rel="noopener noreferrer"
      class={[baseClass, 'bg-surface-container hover:shadow-level-1']}
    >
      {@render content()}
    </a>
  {/if}

  {#if appState.isEditMode}
    <button
      type="button"
      class="absolute -top-2 -right-2 w-7 h-7 flex items-center justify-center cursor-pointer z-20 bg-error-container text-on-error-container shadow-level-1 m3-state m3-morph-pill hover:scale-105"
      onclick={handleDelete}
      {@attach tooltip(MESSAGES.UI.TIP_DELETE_SITE)}
    >
      <Icon name="trash" class="w-3.5 h-3.5" />
    </button>
  {/if}
</div>
