<script lang="ts">
import { flip } from 'svelte/animate';
import { cubicOut } from 'svelte/easing';
import { prefersReducedMotion } from 'svelte/motion';
import { fade } from 'svelte/transition';
import { dndState } from '$lib/actions/dnd.svelte';
import { ANIMATION_SPEED } from '$lib/constants';
import { appState } from '$lib/core/app.svelte';
import { dataState } from '$lib/core/data.svelte';
import { MESSAGES } from '$lib/i18n';
import { manager } from '$lib/services/manager';
import type { DndPayload, VisualGroup, VisualSite } from '$lib/types';
import Icon from '../ui/Icon.svelte';
import { observeGroup } from './Catalog.svelte';
import SiteGroup from './SiteGroup.svelte';

function buildGroupDragPreview(
  groups: readonly VisualGroup[],
  draggedId: string,
  hoverIndex: number | null
): VisualGroup[] {
  const next = groups.slice();
  const srcIdx = next.findIndex((g) => g.id === draggedId);
  if (srcIdx === -1) return next;

  const [sourceGroup] = next.splice(srcIdx, 1);
  next.splice(hoverIndex ?? srcIdx, 0, { ...sourceGroup, isPlaceholder: true });
  return next;
}

function buildSiteDragPreview(
  groups: readonly VisualGroup[],
  draggedId: string,
  hoverGroupId: string | null,
  hoverIndex: number | null
): VisualGroup[] {
  const next = groups.slice();
  let sourceSite: VisualSite | null = null;
  let srcGroupIdx = -1;
  let srcSiteIdx = -1;

  for (let i = 0; i < next.length; i++) {
    const siteIdx = next[i].sites.findIndex((s) => s.id === draggedId);
    if (siteIdx !== -1) {
      srcGroupIdx = i;
      srcSiteIdx = siteIdx;
      sourceSite = next[i].sites[siteIdx];
      break;
    }
  }

  if (!sourceSite || srcGroupIdx === -1) return next;

  next[srcGroupIdx] = {
    ...next[srcGroupIdx],
    sites: next[srcGroupIdx].sites.slice()
  };
  next[srcGroupIdx].sites.splice(srcSiteIdx, 1);

  const targetGroupIdx = next.findIndex((g) => g.id === hoverGroupId);
  if (targetGroupIdx !== -1) {
    if (targetGroupIdx !== srcGroupIdx) {
      next[targetGroupIdx] = {
        ...next[targetGroupIdx],
        sites: next[targetGroupIdx].sites.slice()
      };
    }
    const insertIndex = hoverIndex ?? next[targetGroupIdx].sites.length;
    next[targetGroupIdx].sites.splice(insertIndex, 0, {
      ...sourceSite,
      isPlaceholder: true
    });
  }

  return next;
}

const visualGroups = $derived.by<VisualGroup[]>(() => {
  const base: VisualGroup[] = dataState.groups;
  if (!dndState.isDragging || !dndState.draggedId) return base;
  if (dndState.type === 'group') {
    return buildGroupDragPreview(base, dndState.draggedId, dndState.hoverIndex);
  }
  if (dndState.type === 'site') {
    return buildSiteDragPreview(
      base,
      dndState.draggedId,
      dndState.hoverGroupId,
      dndState.hoverIndex
    );
  }
  return base;
});

$effect(() => {
  dndState.setOnDrop(({ type, srcId, targetGroupId, targetIndex }: DndPayload) => {
    if (type === 'group') {
      manager.moveGroup(srcId, targetIndex);
    } else if (type === 'site' && targetGroupId) {
      manager.moveSite(srcId, targetGroupId, targetIndex);
    }
  });
  return () => dndState.setOnDrop(null);
});

function handleDeleteGroup(groupName: string, groupId: string) {
  appState.openConfirm({
    msg: MESSAGES.CONFIRM.DELETE_GROUP(groupName),
    onConfirm: () => {
      manager.deleteGroup(groupId);
      appState.showToast(MESSAGES.TOAST.GROUP_DELETED, 'success');
    },
    isDestructive: true
  });
}
</script>

<div class="w-full flex flex-col gap-6 sm:gap-8 pt-2 sm:pt-4 pb-0">
  {#each visualGroups as group (group.id)}
    <div
      class="w-full scroll-mt-16 xl:scroll-mt-8"
      data-dnd-group-id={group.id}
      {@attach observeGroup(group.id)}
      animate:flip={{
        duration: prefersReducedMotion.current ? 0 : ANIMATION_SPEED.FLIP,
        easing: cubicOut
      }}
    >
      {#if group.isPlaceholder}
        <div
          class="w-full rounded-2xl border-2 border-dashed border-primary/50 bg-primary-container/35 box-border min-h-[66px] sm:min-h-[72px]"
          style:height="{dndState.sourceHeight}px"
        ></div>
      {:else}
        <SiteGroup {group} onDeleteGroup={handleDeleteGroup} />
      {/if}
    </div>
  {/each}

  {#if appState.isEditMode}
    <button
      type="button"
      in:fade={{ duration: ANIMATION_SPEED.FADE_NORMAL }}
      onclick={() => appState.openGroupModal()}
      class="relative w-full h-24 border-2 border-dashed border-outline-variant/80 flex items-center justify-center gap-2 text-on-surface-variant/65 hover:text-primary hover:border-primary/60 hover:bg-surface-container-low m3-state m3-morph-card cursor-pointer group mt-2"
    >
      <Icon name="plus" class="w-5 h-5 group-hover:scale-110 transition-transform" />
      <span class="font-medium text-sm">{MESSAGES.UI.NEW_GROUP}</span>
    </button>
  {/if}
</div>
