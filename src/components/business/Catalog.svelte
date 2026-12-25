<script module lang="ts">
import type { Attachment } from 'svelte/attachments';
import { MediaQuery, SvelteSet } from 'svelte/reactivity';

const isXl = new MediaQuery('(width >= 1280px)');
const visibleHeadingIds = new SvelteSet<string>();
const groupEls = new Map<string, HTMLElement>();
const headingEls = new Map<string, HTMLElement>();
const elementIds = new WeakMap<Element, string>();

let hasObserved = $state(false);
let fallbackGroupId = $state<string | null>(null);
let observer: IntersectionObserver | null = null;

// Desktop: midpoint of h-10 heading below sticky top-8 offset; mobile: clears sticky bar.
function getTopCutoff(): number {
  return isXl.current ? 36 : 72;
}

function syncFallbackGroup() {
  const cutoff = getTopCutoff();
  let bestId: string | null = null;
  let bestTop = -Infinity;
  for (const [id, el] of groupEls) {
    const top = el.getBoundingClientRect().top;
    if (top <= cutoff && top > bestTop) {
      bestTop = top;
      bestId = id;
    }
  }
  fallbackGroupId = bestId;
}

function createObserver(): IntersectionObserver {
  return new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const id = elementIds.get(entry.target);
        if (!id) continue;
        if (entry.isIntersecting) {
          visibleHeadingIds.add(id);
        } else {
          visibleHeadingIds.delete(id);
        }
      }
      hasObserved = true;
      if (visibleHeadingIds.size === 0) {
        syncFallbackGroup();
      } else {
        fallbackGroupId = null;
      }
    },
    {
      threshold: 0,
      rootMargin: `${-getTopCutoff()}px 0px -20px 0px`
    }
  );
}

function rebuildObserver() {
  if (!observer) return;
  observer.disconnect();
  visibleHeadingIds.clear();
  observer = createObserver();
  for (const node of headingEls.values()) {
    observer.observe(node);
  }
}

function ensureObserver(): IntersectionObserver {
  if (!observer) {
    observer = createObserver();
  }
  return observer;
}

function teardownObserver() {
  observer?.disconnect();
  observer = null;
  hasObserved = false;
  fallbackGroupId = null;
}

export function observeGroup(id: string): Attachment<HTMLElement> {
  return (node: HTMLElement) => {
    groupEls.set(id, node);
    return () => {
      groupEls.delete(id);
    };
  };
}

export function observeHeading(id: string): Attachment<HTMLElement> {
  return (node: HTMLElement) => {
    const io = ensureObserver();
    elementIds.set(node, id);
    headingEls.set(id, node);
    io.observe(node);

    return () => {
      io.unobserve(node);
      elementIds.delete(node);
      headingEls.delete(id);
      visibleHeadingIds.delete(id);
      if (headingEls.size === 0) {
        teardownObserver();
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

interface SyncIndicatorOptions {
  container: HTMLElement | null;
  buttons: Map<string, HTMLButtonElement>;
  firstId: string;
  lastId: string;
  axis: 'x' | 'y';
  inset: number;
  animate: boolean;
  behavior: ScrollBehavior;
}

let asideEl = $state<HTMLElement | null>(null);
let navEl = $state<HTMLElement | null>(null);
let layoutTick = $state(0);
let desktopIndicator = $state<IndicatorRect | null>(null);
let mobileIndicator = $state<IndicatorRect | null>(null);

let desktopReady = false;
let mobileReady = false;
let prevXl = isXl.current;

const desktopBtnEls = new Map<string, HTMLButtonElement>();
const mobileBtnEls = new Map<string, HTMLButtonElement>();

const activeRange = $derived.by(() => {
  if (!hasObserved) return null;
  const groups = dataState.groups;
  let start = -1;
  let end = -1;
  for (let i = 0; i < groups.length; i++) {
    if (visibleHeadingIds.has(groups[i].id)) {
      if (start === -1) start = i;
      end = i;
    }
  }
  if (start !== -1) return { start, end };
  if (fallbackGroupId) {
    const idx = groups.findIndex((g) => g.id === fallbackGroupId);
    if (idx !== -1) return { start: idx, end: idx };
  }
  return groups.length > 0 ? { start: 0, end: 0 } : null;
});

function measureIndicator(
  firstBtn: HTMLButtonElement,
  lastBtn: HTMLButtonElement,
  axis: 'x' | 'y',
  inset: number,
  animate: boolean
): IndicatorRect {
  const isVertical = axis === 'y';
  const startPos = isVertical ? firstBtn.offsetTop : firstBtn.offsetLeft;
  const endPos = isVertical
    ? lastBtn.offsetTop + lastBtn.offsetHeight
    : lastBtn.offsetLeft + lastBtn.offsetWidth;
  return {
    offset: startPos + inset,
    size: Math.max(0, endPos - startPos - inset * 2),
    animate
  };
}

function scrollRangeIntoView(
  container: HTMLElement,
  firstBtn: HTMLButtonElement,
  lastBtn: HTMLButtonElement,
  axis: 'x' | 'y',
  behavior: ScrollBehavior
) {
  const isVertical = axis === 'y';
  const scrollSize = isVertical ? container.scrollHeight : container.scrollWidth;
  const viewSize = isVertical ? container.clientHeight : container.clientWidth;
  if (scrollSize <= viewSize) return;

  const containerRect = container.getBoundingClientRect();
  const firstRect = firstBtn.getBoundingClientRect();
  const lastRect = lastBtn.getBoundingClientRect();
  const scrollPos = isVertical ? container.scrollTop : container.scrollLeft;
  const rangeStart = isVertical
    ? firstRect.top - containerRect.top + scrollPos
    : firstRect.left - containerRect.left + scrollPos;
  const rangeSize = isVertical ? lastRect.bottom - firstRect.top : lastRect.right - firstRect.left;
  const target = rangeSize <= viewSize ? rangeStart - (viewSize - rangeSize) / 2 : rangeStart - 16;
  container.scrollTo(isVertical ? { top: target, behavior } : { left: target, behavior });
}

function syncIndicator(options: SyncIndicatorOptions): IndicatorRect | null {
  const { container, buttons, firstId, lastId, axis, inset, animate, behavior } = options;
  if (!container || container.offsetWidth === 0) return null;
  const firstBtn = buttons.get(firstId);
  const lastBtn = buttons.get(lastId);
  if (!firstBtn || !lastBtn) return null;

  scrollRangeIntoView(container, firstBtn, lastBtn, axis, behavior);
  return measureIndicator(firstBtn, lastBtn, axis, inset, animate);
}

$effect(() => {
  const currentXl = isXl.current;
  if (currentXl !== prevXl) {
    prevXl = currentXl;
    rebuildObserver();
  }
});

$effect(() => {
  void layoutTick;
  void dataState.groups.map((g) => g.id).join(',');

  const range = activeRange;
  const firstId = range ? dataState.groups[range.start]?.id : undefined;
  const lastId = range ? dataState.groups[range.end]?.id : undefined;

  if (!firstId || !lastId) {
    desktopIndicator = null;
    mobileIndicator = null;
    desktopReady = false;
    mobileReady = false;
    return;
  }

  const behavior: ScrollBehavior = prefersReducedMotion.current ? 'auto' : 'smooth';

  // Use local snapshots so $effect writes indicators without tracking them.
  const nextDesktop = syncIndicator({
    container: asideEl,
    buttons: desktopBtnEls,
    firstId,
    lastId,
    axis: 'y',
    inset: 8,
    animate: desktopReady,
    behavior
  });
  desktopIndicator = nextDesktop;
  desktopReady = nextDesktop !== null;

  const nextMobile = syncIndicator({
    container: navEl,
    buttons: mobileBtnEls,
    firstId,
    lastId,
    axis: 'x',
    inset: 0,
    animate: mobileReady,
    behavior
  });
  mobileIndicator = nextMobile;
  mobileReady = nextMobile !== null;
});

function isGroupActive(index: number): boolean {
  return activeRange !== null && index >= activeRange.start && index <= activeRange.end;
}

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
    class="hidden xl:flex flex-col sticky top-8 self-start max-h-[calc(100dvh-4rem)] pt-4 pb-6 pl-1 -ml-1 pr-2 overflow-y-auto scrollbar-none"
  >
    <div {@attach observeLayout} class="relative flex flex-col gap-0.5 pl-3.5 min-w-0">
      <div
        aria-hidden="true"
        class="absolute left-[1px] top-2 bottom-2 w-px rounded-full bg-outline-variant/50 pointer-events-none"
      ></div>

      {#if desktopIndicator}
        <div
          aria-hidden="true"
          class={[
            'catalog-rail-indicator absolute left-0 top-0 w-[3px] rounded-full bg-primary pointer-events-none',
            desktopIndicator.animate && 'catalog-indicator-animated'
          ]}
          style:transform="translateY({desktopIndicator.offset}px)"
          style:height="{desktopIndicator.size}px"
        ></div>
      {/if}

      {#each dataState.groups as group, index (group.id)}
        {const isActive = $derived(isGroupActive(index))}

        <button
          type="button"
          aria-current={isActive ? 'true' : undefined}
          {@attach registerButton(desktopBtnEls, group.id)}
          onclick={() => scrollToGroup(group.id)}
          class={[
            'relative z-10 flex items-center h-9 px-3 text-left cursor-pointer min-w-0 max-w-full m3-state m3-morph-pill',
            isActive
              ? 'text-on-surface font-semibold'
              : 'text-on-surface-variant/75 hover:text-on-surface font-medium'
          ]}
        >
          <span class="text-[13px] truncate">
            {group.name}
          </span>
        </button>
      {/each}
    </div>
  </aside>

  <div class="catalog-sticky-wrap sticky top-0 z-30 xl:hidden -mx-4 sm:-mx-6 lg:-mx-12">
    <div class="catalog-sticky-bar w-full backdrop-blur-md border-b">
      <nav
        bind:this={navEl}
        aria-label={MESSAGES.UI.CATEGORY_NAV}
        in:fade={{ duration: ANIMATION_SPEED.FADE_SLOW }}
        class="catalog-scroll-fade w-full flex overflow-x-auto scrollbar-none py-2.5 px-4 sm:px-6 lg:px-12"
      >
        <div
          {@attach observeLayout}
          class="relative flex items-center gap-1 mx-auto md:mx-0 py-0.5"
        >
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
            {const isActive = $derived(isGroupActive(index))}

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
  </div>
{/if}
