<script module lang="ts">
import type { Attachment } from 'svelte/attachments';
import { SvelteSet } from 'svelte/reactivity';

const visibleGroupIds = new SvelteSet<string>();
const groupEls = new Map<string, HTMLElement>();
const elementIds = new WeakMap<Element, string>();

let observer: IntersectionObserver | null = null;

function getObserver(): IntersectionObserver {
  if (!observer) {
    observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = elementIds.get(entry.target);
          if (!id) continue;
          if (entry.isIntersecting) {
            visibleGroupIds.add(id);
          } else {
            visibleGroupIds.delete(id);
          }
        }
      },
      {
        threshold: 0,
        rootMargin: '-80px 0px -20% 0px'
      }
    );
  }
  return observer;
}

export function observeGroup(id: string): Attachment<HTMLElement> {
  return (node: HTMLElement) => {
    const io = getObserver();
    elementIds.set(node, id);
    groupEls.set(id, node);
    io.observe(node);

    return () => {
      io.unobserve(node);
      elementIds.delete(node);
      groupEls.delete(id);
      visibleGroupIds.delete(id);
      if (groupEls.size === 0) {
        observer?.disconnect();
        observer = null;
      }
    };
  };
}
</script>

<script lang="ts">
import { prefersReducedMotion } from 'svelte/motion';
import { fade } from 'svelte/transition';
import { ANIMATION_SPEED } from '$lib/constants';
import { dataState } from '$lib/core/data.svelte';
import { MESSAGES } from '$lib/i18n';

let navEl = $state<HTMLElement | null>(null);

const firstActiveGroupId = $derived(
  visibleGroupIds.size > 0
    ? (dataState.groups.find((g) => visibleGroupIds.has(g.id))?.id ?? '')
    : (dataState.groups[0]?.id ?? '')
);

const buttonEls = new Map<string, HTMLButtonElement>();

$effect(() => {
  if (firstActiveGroupId && navEl && navEl.offsetWidth > 0) {
    const btn = buttonEls.get(firstActiveGroupId);
    if (btn) {
      const targetLeft = btn.offsetLeft - navEl.clientWidth / 2 + btn.clientWidth / 2;
      navEl.scrollTo({
        left: targetLeft,
        behavior: prefersReducedMotion.current ? 'auto' : 'smooth'
      });
    }
  }
});

function scrollToGroup(id: string) {
  groupEls.get(id)?.scrollIntoView({
    behavior: prefersReducedMotion.current ? 'auto' : 'smooth',
    block: 'start'
  });
}

function registerButton(id: string): Attachment<HTMLButtonElement> {
  return (node: HTMLButtonElement) => {
    buttonEls.set(id, node);
    return () => {
      buttonEls.delete(id);
    };
  };
}
</script>

{#if dataState.groups.length > 1}
  <aside
    aria-label={MESSAGES.UI.CATEGORY_NAV}
    in:fade={{ duration: ANIMATION_SPEED.FADE_SLOW }}
    class="fixed left-[max(3rem,calc(50%-900px+3rem))] max-w-[168px] top-1/2 -translate-y-1/2 hidden xl:flex flex-col z-40 max-h-[80vh] py-6 pl-1 -ml-1 pr-4 overflow-y-auto no-scrollbar"
  >
    <div class="flex flex-col gap-1 min-w-0">
      {#each dataState.groups as group (group.id)}
        {@const isActive = firstActiveGroupId === group.id}

        <button
          type="button"
          aria-current={isActive ? 'true' : undefined}
          onclick={() => scrollToGroup(group.id)}
          class={[
            'relative flex items-center h-9 px-4 text-left cursor-pointer min-w-0 max-w-full m3-state m3-morph-pill',
            isActive
              ? 'bg-secondary-container text-on-secondary-container font-semibold'
              : 'text-on-surface-variant hover:text-on-surface font-medium'
          ]}
        >
          <span class="text-[13px] truncate">
            {group.name}
          </span>
        </button>
      {/each}
    </div>
  </aside>

  <div class="catalog-sticky-wrap sticky top-0 z-30 xl:hidden -mx-6 lg:-mx-12">
    <nav
      bind:this={navEl}
      aria-label={MESSAGES.UI.CATEGORY_NAV}
      in:fade={{ duration: ANIMATION_SPEED.FADE_SLOW }}
      class="catalog-sticky-bar w-full flex backdrop-blur-md border-b overflow-x-auto no-scrollbar py-2.5 px-6 lg:px-12"
    >
      <div class="flex items-center gap-2 mx-auto md:mx-0 py-0.5">
        {#each dataState.groups as group (group.id)}
          {@const isActive = firstActiveGroupId === group.id}

          <button
            type="button"
            aria-current={isActive ? 'true' : undefined}
            {@attach registerButton(group.id)}
            onclick={() => scrollToGroup(group.id)}
            class={[
              'relative px-4 h-9 text-[13px] whitespace-nowrap cursor-pointer m3-state m3-morph-pill',
              isActive
                ? 'bg-secondary-container text-on-secondary-container font-semibold'
                : 'bg-surface-container-low text-on-surface-variant font-medium'
            ]}
          >
            {group.name}
          </button>
        {/each}
      </div>
    </nav>
  </div>
{/if}
