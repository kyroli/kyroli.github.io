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
import SiteCard from './SiteCard.svelte';

let {
  group,
  onDeleteGroup
}: {
  group: VisualGroup;
  onDeleteGroup: (name: string, id: string) => void;
} = $props();
</script>

<section aria-labelledby="group-heading-{group.id}" class="group-item flex flex-col gap-4 relative">
  <div
    class="flex items-center gap-3 pb-2 h-11 border-b border-border/40 group/header justify-between"
  >
    <h2
      id="group-heading-{group.id}"
      class="min-w-0 text-xs font-bold tracking-widest text-text-dim uppercase opacity-80"
    >
      {#if appState.isEditMode}
        <button
          type="button"
          onclick={() => appState.openGroupModal(group.id)}
          class="hover:text-primary transition-colors cursor-pointer uppercase truncate text-left max-w-full"
          {@attach tooltip(MESSAGES.UI.TIP_RENAME_GROUP)}
        >
          {group.name}
        </button>
      {:else}
        {group.name}
      {/if}
    </h2>

    <div
      inert={!appState.isEditMode}
      class={[
        'flex items-center gap-2 transition duration-200 motion-reduce:translate-x-0',
        appState.isEditMode
          ? 'opacity-100 translate-x-0'
          : 'opacity-0 -translate-x-2 pointer-events-none'
      ]}
    >
      <div
        class="hidden md:block cursor-grab text-text-dim hover:text-primary active-press-icon transition p-2 rounded-lg hover:bg-surface border border-transparent hover:border-border"
        {@attach draggable({ type: 'group', id: group.id })}
        {@attach tooltip(MESSAGES.UI.TIP_DRAG_SORT)}
      >
        <Icon name="grip-vertical" class="w-5 h-5" />
      </div>

      <button
        type="button"
        onclick={() => onDeleteGroup(group.name, group.id)}
        class="text-text-dim hover:text-danger hover:bg-surface p-2 rounded-lg transition cursor-pointer border border-transparent hover:border-border/50 active-press-icon"
        {@attach tooltip(MESSAGES.UI.TIP_DELETE_GROUP)}
      >
        <Icon name="trash" class="w-5 h-5" />
      </button>
    </div>
  </div>

  <div class={[UI_CONSTANTS.GRID_LAYOUT, 'content-start', appState.isEditMode && 'min-h-[72px]']}>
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
              'w-full rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 box-border'
            ]}
          ></div>
        {:else}
          <div {@attach draggable({ type: 'site', id: item.id })} class="h-full rounded-xl">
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
          'w-full flex flex-col gap-2 items-center justify-center rounded-xl border-2 border-dashed border-border/50 text-text-dim/40 hover:text-primary hover:border-primary/50 hover:bg-surface/50 transition cursor-pointer group active-press',
          UI_CONSTANTS.CARD_HEIGHT
        ]}
        {@attach tooltip(MESSAGES.UI.NEW_SITE)}
      >
        <Icon name="plus" class="w-5 h-5 group-hover:scale-110 transition-transform" />
      </button>
    {/if}
  </div>
</section>
