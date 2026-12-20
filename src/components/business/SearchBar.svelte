<script lang="ts">
import { cubicOut } from 'svelte/easing';
import { prefersReducedMotion } from 'svelte/motion';
import { fade, scale } from 'svelte/transition';
import { tooltip } from '$lib/actions/tooltip.svelte';
import { DEFAULT_ENGINE_ID, SEARCH_ENGINES } from '$lib/config/search';
import { ANIMATION_SPEED } from '$lib/constants';
import { appState } from '$lib/core/app.svelte';
import { dataState } from '$lib/core/data.svelte';
import { MESSAGES } from '$lib/i18n';
import type { Site } from '$lib/types';
import { getDomain, siteIcon } from '$lib/utils';
import Icon from '../ui/Icon.svelte';

let search = $state('');
let inputEl = $state<HTMLInputElement | null>(null);
let engineMenuEl = $state<HTMLDivElement | null>(null);
let isFocused = $state(false);
let selectedIndex = $state(-1);

function popoverEnter(node: Element) {
  if (node instanceof HTMLElement && !node.matches(':popover-open')) {
    node.showPopover();
  }
  return { duration: 0 };
}

function popoverExit(node: Element) {
  if (node instanceof HTMLElement && node.matches(':popover-open')) {
    node.hidePopover();
  }
  return { duration: ANIMATION_SPEED.FADE_FAST };
}

const activeEngine = $derived(
  SEARCH_ENGINES[appState.currentEngineId] ?? SEARCH_ENGINES[DEFAULT_ENGINE_ID]
);

const matchedSites = $derived.by(() => {
  const query = search.trim().toLowerCase();
  if (!query) return [];

  const results: Array<{ site: Site; groupName: string; hostname: string }> = [];
  for (const group of dataState.groups) {
    for (const site of group.sites) {
      const hostname = getDomain(site.url);
      if (site.name.toLowerCase().includes(query) || hostname.toLowerCase().includes(query)) {
        results.push({ site, groupName: group.name, hostname });
        if (results.length >= 6) return results;
      }
    }
  }
  return results;
});

function openSite(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
  search = '';
  selectedIndex = -1;
}

function handleSearch() {
  if (selectedIndex >= 0 && matchedSites[selectedIndex]) {
    openSite(matchedSites[selectedIndex].site.url);
    return;
  }

  const query = search.trim();
  if (!query) return;
  openSite(`${activeEngine.url}${encodeURIComponent(query)}`);
}

function handleInputKeydown(e: KeyboardEvent) {
  if (e.isComposing) return;
  if (e.key === 'ArrowDown' && matchedSites.length > 0) {
    e.preventDefault();
    selectedIndex = selectedIndex < matchedSites.length - 1 ? selectedIndex + 1 : 0;
  } else if (e.key === 'ArrowUp' && matchedSites.length > 0) {
    e.preventDefault();
    selectedIndex = selectedIndex > 0 ? selectedIndex - 1 : matchedSites.length - 1;
  } else if (e.key === 'Escape') {
    e.preventDefault();
    e.stopPropagation();
    if (search.length > 0) {
      search = '';
      selectedIndex = -1;
    } else {
      inputEl?.blur();
    }
  }
}

function handleWindowKeydown(e: KeyboardEvent) {
  if (appState.modal) return;

  if (
    (e.key === '/' && document.activeElement !== inputEl) ||
    ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')
  ) {
    e.preventDefault();
    inputEl?.focus();
    inputEl?.select();
  }
}
const shellClass =
  'search-bar-shell relative flex items-center w-full h-12 rounded-full bg-surface-container-high transition-[background-color,box-shadow] duration-150 hover:bg-surface-container-highest focus-within:bg-surface-container focus-within:ring-2 focus-within:ring-primary/50 focus-within:shadow-level-1 group-has-[#search-engine-menu:popover-open]/search:bg-surface-container group-has-[#search-engine-menu:popover-open]/search:ring-2 group-has-[#search-engine-menu:popover-open]/search:ring-primary/50';
const engineBtnClass =
  'relative ml-1.5 px-2.5 h-9 flex items-center justify-center gap-1.5 text-on-surface-variant hover:text-on-surface m3-state m3-morph-pill cursor-pointer shrink-0';
const submitBtnClass =
  'relative mr-1.5 w-9 h-9 flex items-center justify-center bg-primary-container text-on-primary-container m3-state m3-morph-pill cursor-pointer shrink-0';
const popoverSurfaceClass =
  'dropdown-popover p-1.5 bg-surface-overlay ring-1 ring-outline-variant/40 rounded-2xl shadow-level-2';
</script>

<svelte:window onkeydown={handleWindowKeydown} />

<div
  class="group/search relative w-full col-span-2 md:col-span-1 md:w-full md:max-w-[640px] lg:max-w-[720px] justify-self-center order-last md:order-0"
>
  <div style="anchor-name: --search-box;" class={shellClass}>
    <button
      type="button"
      popovertarget="search-engine-menu"
      class={engineBtnClass}
      {@attach tooltip(MESSAGES.UI.TIP_SWITCH_ENGINE)}
    >
      <div class="relative w-5 h-5 overflow-hidden shrink-0 flex items-center justify-center">
        {#key appState.currentEngineId}
          <img
            transition:scale={{
              start: prefersReducedMotion.current ? 1 : 0.75,
              duration: ANIMATION_SPEED.FADE_FAST,
              easing: cubicOut
            }}
            src={activeEngine.icon}
            alt={activeEngine.name}
            class="absolute inset-0 w-full h-full object-contain dark:invert"
          >
        {/key}
      </div>
      <div
        class="w-0 h-0 border-l-[3.5px] border-l-transparent border-r-[3.5px] border-r-transparent border-t-[3.5px] border-t-current opacity-65 transition-transform duration-200 group-has-[#search-engine-menu:popover-open]/search:rotate-180"
      ></div>
    </button>

    <div class="h-5 w-px bg-outline-variant/60 mx-1 shrink-0"></div>

    <form
      onsubmit={(e) => {
        e.preventDefault();
        handleSearch();
      }}
      class="contents"
    >
      <input
        bind:this={inputEl}
        bind:value={search}
        type="text"
        name="search"
        autocomplete="off"
        aria-label={activeEngine.placeholder}
        onfocus={() => {
          isFocused = true;
          if (engineMenuEl?.matches(':popover-open')) engineMenuEl.hidePopover();
        }}
        onblur={() => (isFocused = false)}
        oninput={() => (selectedIndex = -1)}
        onkeydown={handleInputKeydown}
        class="w-full h-full bg-transparent border-none outline-none pl-2 pr-2 text-[15px] text-on-surface placeholder:text-on-surface-variant/75"
        placeholder={activeEngine.placeholder}
      >

      {#if search.trim().length > 0}
        <button
          type="submit"
          transition:fade={{ duration: ANIMATION_SPEED.FADE_FAST }}
          class={submitBtnClass}
          {@attach tooltip(MESSAGES.UI.SEARCH)}
        >
          <Icon name="search" class="w-4 h-4" />
        </button>
      {/if}
    </form>
  </div>

  {#if isFocused && matchedSites.length > 0}
    <div
      popover="manual"
      in:popoverEnter
      out:popoverExit
      class={[popoverSurfaceClass, 'search-results-popover overflow-hidden']}
    >
      {#each matchedSites as item, idx (item.site.id)}
        <button
          type="button"
          aria-current={selectedIndex === idx ? 'true' : undefined}
          onmousedown={(e) => e.preventDefault()}
          onclick={() => openSite(item.site.url)}
          onmouseenter={() => (selectedIndex = idx)}
          class={[
            'relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-left w-full m3-state transition-colors duration-150 cursor-pointer',
            selectedIndex === idx
              ? 'bg-secondary-container text-on-secondary-container'
              : 'text-on-surface'
          ]}
        >
          <div
            class="relative z-10 shrink-0 w-8 h-8 rounded-lg bg-icon-container flex items-center justify-center overflow-hidden p-1.5"
          >
            <img
              {@attach siteIcon(item.site.url)}
              alt={item.site.name}
              class="w-full h-full object-contain pointer-events-none"
            >
          </div>

          <div class="flex flex-col min-w-0 flex-1">
            <span class="text-sm font-semibold truncate leading-snug">
              {item.site.name}
            </span>
            <span class="text-[11px] font-medium font-mono truncate leading-tight opacity-75">
              {item.hostname}
            </span>
          </div>

          <span
            class={[
              'text-[11px] font-medium px-2.5 py-0.5 rounded-full shrink-0',
              selectedIndex === idx
                ? 'bg-surface/35 text-on-secondary-container'
                : 'bg-surface-container-high text-on-surface-variant'
            ]}
          >
            {item.groupName}
          </span>
        </button>
      {/each}
    </div>
  {/if}

  <div
    bind:this={engineMenuEl}
    id="search-engine-menu"
    popover="auto"
    class={[popoverSurfaceClass, 'engine-popover w-52 overflow-visible']}
  >
    {#each Object.values(SEARCH_ENGINES) as engine}
      {@const isActive = appState.currentEngineId === engine.id}
      <button
        type="button"
        popovertarget="search-engine-menu"
        popovertargetaction="hide"
        aria-current={isActive ? 'true' : undefined}
        onclick={() => appState.setEngine(engine.id)}
        class={[
          'relative flex items-center gap-3 px-3 h-10 rounded-xl text-sm m3-state transition-colors duration-150 w-full text-left cursor-pointer',
          isActive
            ? 'bg-secondary-container text-on-secondary-container font-semibold'
            : 'text-on-surface font-medium'
        ]}
      >
        <img
          src={engine.icon}
          alt={engine.name}
          class="w-4 h-4 object-contain dark:invert shrink-0"
        >
        <span class="flex-1">{engine.name}</span>
        {#if isActive}
          <Icon name="check" class="w-4 h-4 shrink-0" />
        {/if}
      </button>
    {/each}
  </div>
</div>
