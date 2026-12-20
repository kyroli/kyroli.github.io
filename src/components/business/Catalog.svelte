<script module lang="ts">
import type { Attachment } from 'svelte/attachments';
import { SvelteSet } from 'svelte/reactivity';

const visibleGroupIds = new SvelteSet<string>();
const groupEls = new Map<string, HTMLElement>();
const elementIds = new WeakMap<Element, string>();

let hasObserved = $state(false);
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
        hasObserved = true;
      },
      {
        threshold: 0,
        rootMargin: '-60px 0px -16px 0px'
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
        hasObserved = false;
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

type IndicatorRect = { offset: number; size: number; animate: boolean };

let asideEl = $state<HTMLElement | null>(null);
let navEl = $state<HTMLElement | null>(null);
let layoutTick = $state(0);
let desktopIndicator = $state<IndicatorRect | null>(null);
let mobileIndicator = $state<IndicatorRect | null>(null);

let desktopReady = false;
let mobileReady = false;

const desktopBtnEls = new Map<string, HTMLButtonElement>();
const mobileBtnEls = new Map<string, HTMLButtonElement>();

const activeRange = $derived.by(() => {
  if (!hasObserved) return null;
  const groups = dataState.groups;
  let start = -1;
  let end = -1;
  for (let i = 0; i < groups.length; i++) {
    if (visibleGroupIds.has(groups[i].id)) {
      if (start === -1) start = i;
      end = i;
    }
  }
  if (start === -1) {
    return groups.length > 0 ? { start: 0, end: 0 } : null;
  }
  return { start, end };
});

$effect(() => {
  const range = activeRange;
  const tick = layoutTick;
  const groupSignature = dataState.groups.map((g) => `${g.id}:${g.name}`).join('|');

  if (!range || !groupSignature || tick < 0) {
    desktopIndicator = null;
    mobileIndicator = null;
    desktopReady = false;
    mobileReady = false;
    return;
  }

  const firstId = dataState.groups[range.start]?.id;
  const lastId = dataState.groups[range.end]?.id;
  if (!firstId || !lastId) {
    desktopIndicator = null;
    mobileIndicator = null;
    desktopReady = false;
    mobileReady = false;
    return;
  }

  const scrollBehavior = prefersReducedMotion.current ? 'auto' : 'smooth';

  if (asideEl && asideEl.offsetWidth > 0) {
    const firstBtn = desktopBtnEls.get(firstId);
    const lastBtn = desktopBtnEls.get(lastId);
    if (firstBtn && lastBtn) {
      const offset = firstBtn.offsetTop;
      const size = lastBtn.offsetTop + lastBtn.offsetHeight - offset;
      desktopIndicator = { offset, size, animate: desktopReady };
      desktopReady = true;

      if (asideEl.scrollHeight > asideEl.clientHeight) {
        const asideRect = asideEl.getBoundingClientRect();
        const firstRect = firstBtn.getBoundingClientRect();
        const lastRect = lastBtn.getBoundingClientRect();
        const rangeTop = firstRect.top - asideRect.top + asideEl.scrollTop;
        const rangeHeight = lastRect.bottom - firstRect.top;
        const targetTop =
          rangeHeight <= asideEl.clientHeight
            ? rangeTop - (asideEl.clientHeight - rangeHeight) / 2
            : rangeTop - 16;
        asideEl.scrollTo({ top: targetTop, behavior: scrollBehavior });
      }
    }
  } else {
    desktopIndicator = null;
    desktopReady = false;
  }

  if (navEl && navEl.offsetWidth > 0) {
    const firstBtn = mobileBtnEls.get(firstId);
    const lastBtn = mobileBtnEls.get(lastId);
    if (firstBtn && lastBtn) {
      const offset = firstBtn.offsetLeft;
      const size = lastBtn.offsetLeft + lastBtn.offsetWidth - offset;
      mobileIndicator = { offset, size, animate: mobileReady };
      mobileReady = true;

      const navRect = navEl.getBoundingClientRect();
      const firstRect = firstBtn.getBoundingClientRect();
      const lastRect = lastBtn.getBoundingClientRect();
      const rangeLeft = firstRect.left - navRect.left + navEl.scrollLeft;
      const rangeWidth = lastRect.right - firstRect.left;
      const targetLeft =
        rangeWidth <= navEl.clientWidth
          ? rangeLeft - (navEl.clientWidth - rangeWidth) / 2
          : rangeLeft - 16;
      navEl.scrollTo({ left: targetLeft, behavior: scrollBehavior });
    }
  } else {
    mobileIndicator = null;
    mobileReady = false;
  }
});

function scrollToGroup(id: string) {
  groupEls.get(id)?.scrollIntoView({
    behavior: prefersReducedMotion.current ? 'auto' : 'smooth',
    block: 'start'
  });
}

function observeLayout(node: HTMLElement) {
  const ro = new ResizeObserver(() => {
    layoutTick++;
  });
  ro.observe(node);
  return () => ro.disconnect();
}

function registerButton(
  map: Map<string, HTMLButtonElement>,
  id: string
): Attachment<HTMLButtonElement> {
  return (node: HTMLButtonElement) => {
    map.set(id, node);
    return () => {
      map.delete(id);
    };
  };
}
</script>

{#if dataState.groups.length > 1}
  <aside
    bind:this={asideEl}
    aria-label={MESSAGES.UI.CATEGORY_NAV}
    in:fade={{ duration: ANIMATION_SPEED.FADE_SLOW }}
    class="fixed left-[max(3rem,calc(50%-900px+3rem))] max-w-[168px] top-1/2 -translate-y-1/2 hidden xl:flex flex-col z-40 max-h-[80vh] py-6 pl-1 -ml-1 pr-4 overflow-y-auto no-scrollbar"
  >
    <div {@attach observeLayout} class="relative flex flex-col gap-1 min-w-0">
      {#if desktopIndicator}
        <div
          aria-hidden="true"
          class={[
            'catalog-indicator absolute inset-x-0 top-0 bg-secondary-container pointer-events-none',
            desktopIndicator.animate && 'catalog-indicator-animated'
          ]}
          style:transform="translateY({desktopIndicator.offset}px)"
          style:height="{desktopIndicator.size}px"
        ></div>
      {/if}

      {#each dataState.groups as group, index (group.id)}
        {@const isActive =
          activeRange !== null && index >= activeRange.start && index <= activeRange.end}

        <button
          type="button"
          aria-current={isActive ? 'true' : undefined}
          {@attach registerButton(desktopBtnEls, group.id)}
          onclick={() => scrollToGroup(group.id)}
          class={[
            'relative z-10 flex items-center h-9 px-4 text-left cursor-pointer min-w-0 max-w-full m3-state m3-morph-pill',
            isActive
              ? 'text-on-secondary-container font-semibold'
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
      <div {@attach observeLayout} class="relative flex items-center gap-1 mx-auto md:mx-0 py-0.5">
        {#if mobileIndicator}
          <div
            aria-hidden="true"
            class={[
              'catalog-indicator absolute inset-y-0.5 left-0 bg-secondary-container pointer-events-none',
              mobileIndicator.animate && 'catalog-indicator-animated'
            ]}
            style:transform="translateX({mobileIndicator.offset}px)"
            style:width="{mobileIndicator.size}px"
          ></div>
        {/if}

        {#each dataState.groups as group, index (group.id)}
          {@const isActive =
            activeRange !== null && index >= activeRange.start && index <= activeRange.end}

          <button
            type="button"
            aria-current={isActive ? 'true' : undefined}
            {@attach registerButton(mobileBtnEls, group.id)}
            onclick={() => scrollToGroup(group.id)}
            class={[
              'relative z-10 px-4 h-9 text-[13px] whitespace-nowrap cursor-pointer m3-state m3-morph-pill',
              isActive
                ? 'text-on-secondary-container font-semibold'
                : 'text-on-surface-variant hover:text-on-surface font-medium'
            ]}
          >
            {group.name}
          </button>
        {/each}
      </div>
    </nav>
  </div>
{/if}
