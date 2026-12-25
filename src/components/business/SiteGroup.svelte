<script lang="ts">
import { flip } from 'svelte/animate';
import { cubicOut } from 'svelte/easing';
import { prefersReducedMotion } from 'svelte/motion';
import { dndState, draggable } from '$lib/actions/dnd.svelte';
import { tooltip } from '$lib/actions/tooltip.svelte';
import { ANIMATION_SPEED, UI_CONSTANTS } from '$lib/constants';
import { appState } from '$lib/core/app.svelte';
import { MESSAGES } from '$lib/i18n';
import type { VisualGroup } from '$lib/types';
import Icon from '../ui/Icon.svelte';
import { observeHeading } from './Catalog.svelte';
import SiteCard from './SiteCard.svelte';

let {
  group,
  onDeleteGroup
}: {
  group: VisualGroup;
  onDeleteGroup: (name: string, id: string) => void;
} = $props();
</script>

<section aria-labelledby="group-heading-{group.id}" class="group-item flex flex-col gap-3 relative">
  <div
    {@attach observeHeading(group.id)}
    class="flex items-center gap-3 h-10 group/header justify-between"
  >
    <div class="min-w-0 flex-1 flex items-center gap-2">
      <h2
        id="group-heading-{group.id}"
        class={[
          'min-w-0 flex items-center text-[13px] font-semibold tracking-[0.02em] text-on-surface-variant',
          appState.isEditMode && '-ml-2'
        ]}
      >
        {#if appState.isEditMode}
          <button
            type="button"
            onclick={() => appState.openGroupModal(group.id)}
            class="relative max-w-full px-2 py-1 rounded-lg hover:text-primary m3-state cursor-pointer truncate text-left"
            {@attach tooltip(MESSAGES.UI.TIP_RENAME_GROUP)}
          >
            {group.name}
          </button>
        {:else}
          <span class="truncate">{group.name}</span>
        {/if}
      </h2>

      {#if group.sites.length > 0}
        <span
          class="text-[11px] font-mono font-medium text-on-surface-variant/50 tabular-nums shrink-0 text-trim select-none"
        >
          {group.sites.length}
        </span>
      {/if}
    </div>

    <div
      inert={!appState.isEditMode}
      class="flex items-center gap-2 transition duration-[var(--duration-spring-default-effects)] inert:opacity-0 motion-safe:inert:-translate-x-2 inert:pointer-events-none"
    >
      <div
        class="hidden md:flex items-center justify-center relative w-9 h-9 cursor-grab text-on-surface-variant hover:text-primary bg-surface-container-low border border-outline-variant/50 m3-state m3-morph-pill"
        {@attach draggable({ type: 'group', id: group.id })}
        {@attach tooltip(MESSAGES.UI.TIP_DRAG_SORT)}
      >
        <Icon name="grip-vertical" class="w-5 h-5" />
      </div>

      <button
        type="button"
        onclick={() => onDeleteGroup(group.name, group.id)}
        class="relative w-9 h-9 flex items-center justify-center text-on-surface-variant hover:text-error [--state-color:var(--color-error)] bg-surface-container-low border border-outline-variant/50 m3-state m3-morph-pill cursor-pointer"
        {@attach tooltip(MESSAGES.UI.TIP_DELETE_GROUP)}
      >
        <Icon name="trash" class="w-5 h-5" />
      </button>
    </div>
  </div>

  <div
    class={[
      UI_CONSTANTS.GRID_LAYOUT,
      'content-start',
      appState.isEditMode && 'min-h-[66px] sm:min-h-[72px]'
    ]}
  >
    {#each group.sites as item (item.id)}
      <div
        class="relative h-full z-10"
        animate:flip={{
          duration:
            dndState.type === 'group' || prefersReducedMotion.current ? 0 : ANIMATION_SPEED.FLIP,
          easing: cubicOut
        }}
        data-dnd-site-id={item.id}
      >
        {#if item.isPlaceholder}
          <div
            class={[
              UI_CONSTANTS.CARD_HEIGHT,
              'w-full rounded-2xl border-2 border-dashed border-primary/50 bg-primary-container/35 box-border'
            ]}
          ></div>
        {:else}
          <div {@attach draggable({ type: 'site', id: item.id })} class="h-full rounded-2xl">
            <SiteCard site={item} groupId={group.id} />
          </div>
        {/if}
      </div>
    {/each}

    {#if appState.isEditMode}
      <button
        type="button"
        onclick={() => appState.openSiteModal(group.id)}
        class={[
          'relative w-full flex flex-col gap-2 items-center justify-center border-2 border-dashed border-outline-variant/80 text-on-surface-variant/65 hover:text-primary hover:border-primary/60 hover:bg-surface-container-low m3-state m3-morph-card cursor-pointer group',
          UI_CONSTANTS.CARD_HEIGHT
        ]}
        {@attach tooltip(MESSAGES.UI.NEW_SITE)}
      >
        <Icon name="plus" class="w-5 h-5 group-hover:scale-110 transition-transform" />
      </button>
    {/if}
  </div>
</section>
