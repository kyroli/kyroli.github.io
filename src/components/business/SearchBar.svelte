<script lang="ts">
import { cubicOut } from 'svelte/easing';
import { prefersReducedMotion } from 'svelte/motion';
import { fade, scale } from 'svelte/transition';
import { dndState } from '$lib/actions/dnd.svelte';
import { siteIcon } from '$lib/actions/icon.svelte';
import { tooltip } from '$lib/actions/tooltip.svelte';
import { getPresetEngineIcon } from '$lib/config/search';
import { ANIMATION_SPEED } from '$lib/constants';
import { appState } from '$lib/core/app.svelte';
import { dataState } from '$lib/core/data.svelte';
import { MESSAGES } from '$lib/i18n';
import {
  buildSearchUrl,
  getHighlightSegments,
  resolveEngineSampleUrl,
  searchSites,
  tokenizeQuery
} from '$lib/search';
import type { SearchEngine } from '$lib/types';
import Icon from '../ui/Icon.svelte';

const uid = $props.id();
const listboxId = `${uid}-results`;

let search = $state('');
let inputEl = $state<HTMLInputElement | null>(null);
let engineMenuEl = $state<HTMLDivElement | null>(null);
let isFocused = $state(false);
let selectedIndex = $state(-1);

function popoverEnter(node: HTMLElement) {
  if (!node.matches(':popover-open')) {
    node.showPopover();
  }
  return { duration: 0 };
}

function popoverExit(node: HTMLElement) {
  if (node.matches(':popover-open')) {
    node.hidePopover();
  }
  return { duration: ANIMATION_SPEED.FADE_FAST };
}

const activeEngine = $derived(
  dataState.engines.find((e) => e.id === appState.currentEngineId) ?? dataState.engines[0]
);
const searchPlaceholder = $derived(MESSAGES.UI.SEARCH_PLACEHOLDER(activeEngine.name));

const queryTokens = $derived(tokenizeQuery(search));
const matchedSites = $derived(searchSites(dataState.groups, search, 6));
const showResults = $derived(isFocused && matchedSites.length > 0);
const activeDescendantId = $derived(
  showResults && selectedIndex >= 0 ? `${listboxId}-opt-${selectedIndex}` : undefined
);

function openSite(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer');
  search = '';
  selectedIndex = -1;
}

function handleSearch() {
  if (showResults && selectedIndex >= 0 && matchedSites[selectedIndex]) {
    openSite(matchedSites[selectedIndex].site.url);
    return;
  }

  const query = search.trim();
  if (!query) return;
  openSite(buildSearchUrl(activeEngine.url, query));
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
  if (appState.modal || dndState.isDragging) return;

  const isEditable =
    e.target instanceof HTMLElement &&
    (e.target.matches('input, textarea, select') || e.target.isContentEditable);

  const isSlashShortcut =
    e.key === '/' &&
    !e.ctrlKey &&
    !e.metaKey &&
    !e.altKey &&
    !isEditable &&
    document.activeElement !== inputEl;
  const isModKShortcut = (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k';

  if (isSlashShortcut || isModKShortcut) {
    e.preventDefault();
    inputEl?.focus();
    inputEl?.select();
  }
}

const shellClass =
  'search-bar-shell relative flex items-center w-full h-12 rounded-full bg-surface-container-high border border-outline-variant/45 transition-[background-color,border-color,box-shadow] duration-150 hover:bg-surface-container-highest hover:border-outline-variant/80 focus-within:bg-surface-container focus-within:border-primary/45 focus-within:ring-2 focus-within:ring-primary/20 focus-within:shadow-level-1 group-has-[#search-engine-menu:popover-open]/search:bg-surface-container group-has-[#search-engine-menu:popover-open]/search:border-primary/45 group-has-[#search-engine-menu:popover-open]/search:ring-2 group-has-[#search-engine-menu:popover-open]/search:ring-primary/20';
const engineBtnClass =
  'relative ml-1.5 px-2.5 h-9 flex items-center justify-center gap-1.5 text-on-surface-variant hover:text-on-surface m3-state m3-morph-pill cursor-pointer shrink-0';
const submitBtnClass =
  'relative mr-1.5 w-9 h-9 flex items-center justify-center bg-primary-container text-on-primary-container m3-state m3-morph-pill cursor-pointer shrink-0';
const popoverSurfaceClass =
  'dropdown-popover p-1.5 bg-surface-overlay border border-outline-variant/55 rounded-2xl shadow-level-2';
const markClass = 'bg-primary-container/75 text-on-primary-container rounded-xs';
</script>

<svelte:window onkeydown={handleWindowKeydown} />

{#snippet highlighted(text: string)}
  {#each getHighlightSegments(text, queryTokens) as seg}
    {#if seg.match}
      <mark class={markClass}>{seg.text}</mark>
    {:else}
      {seg.text}
    {/if}
  {/each}
{/snippet}

{#snippet engineIcon(engine: SearchEngine, sizeClass: string)}
  {const presetIcon = $derived(getPresetEngineIcon(engine))}
  {#if presetIcon}
    <img src={presetIcon} alt={engine.name} class={[sizeClass, 'object-contain dark:invert']}>
  {:else}
    <img
      {@attach siteIcon(resolveEngineSampleUrl(engine.url))}
      alt={engine.name}
      class={[sizeClass, 'object-contain rounded-[4px]']}
    >
  {/if}
{/snippet}

<div
  class="group/search relative w-full col-span-2 md:col-span-1 md:w-full md:max-w-[640px] xl:max-w-none justify-self-center order-last md:order-0"
>
  <div style="anchor-name: --search-box;" class={shellClass}>
    <button
      type="button"
      commandfor="search-engine-menu"
      command="toggle-popover"
      class={engineBtnClass}
      {@attach tooltip(MESSAGES.UI.TIP_SWITCH_ENGINE)}
    >
      <div class="relative w-5 h-5 overflow-hidden shrink-0 flex items-center justify-center">
        {#key `${activeEngine.id}:${activeEngine.url}`}
          <div
            transition:scale={{
              start: prefersReducedMotion.current ? 1 : 0.75,
              duration: ANIMATION_SPEED.FADE_FAST,
              easing: cubicOut
            }}
            class="absolute inset-0"
          >
            {@render engineIcon(activeEngine, 'w-full h-full')}
          </div>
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
        role="combobox"
        autocomplete="off"
        aria-label={searchPlaceholder}
        aria-expanded={showResults}
        aria-controls={showResults ? listboxId : undefined}
        aria-autocomplete="list"
        aria-activedescendant={activeDescendantId}
        onfocus={() => {
          isFocused = true;
          if (engineMenuEl?.matches(':popover-open')) engineMenuEl.hidePopover();
        }}
        onblur={() => {
          isFocused = false;
          selectedIndex = -1;
        }}
        oninput={() => (selectedIndex = -1)}
        onkeydown={handleInputKeydown}
        class="w-full h-full bg-transparent border-none outline-none pl-2 pr-2 text-[15px] text-on-surface placeholder:text-on-surface-variant/75"
        placeholder={searchPlaceholder}
      >

      <div class="grid shrink-0 items-center justify-items-end">
        {#if search.trim().length > 0}
          <button
            type="submit"
            transition:fade={{ duration: ANIMATION_SPEED.FADE_FAST }}
            onoutrostart={(e) => {
              e.currentTarget.style.pointerEvents = 'none';
            }}
            class={['col-start-1 row-start-1', submitBtnClass]}
            {@attach tooltip(MESSAGES.UI.SEARCH)}
          >
            <Icon name="search" class="w-4 h-4" />
          </button>
        {:else if !isFocused}
          <kbd
            aria-hidden="true"
            transition:fade={{ duration: ANIMATION_SPEED.FADE_FAST }}
            class="col-start-1 row-start-1 search-kbd-hint hidden md:inline-flex pointer-events-none select-none mr-3 h-6 min-w-6 px-1.5 items-center justify-center rounded-md border border-outline-variant/65 bg-surface-container/75 font-mono text-[11px] font-medium text-on-surface-variant/70 text-trim shrink-0"
          >
            /
          </kbd>
        {/if}
      </div>
    </form>
  </div>

  {#if showResults}
    <div
      id={listboxId}
      role="listbox"
      popover="manual"
      in:popoverEnter
      out:popoverExit
      class={[popoverSurfaceClass, 'search-results-popover overflow-hidden']}
    >
      {#each matchedSites as item, idx (item.site.id)}
        <button
          id="{listboxId}-opt-{idx}"
          type="button"
          role="option"
          aria-selected={selectedIndex === idx}
          onpointerdown={(e) => e.preventDefault()}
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
            class="relative z-10 shrink-0 w-8 h-8 rounded-lg bg-icon-container ring-1 ring-outline-variant/25 flex items-center justify-center overflow-hidden p-1.5"
          >
            <img
              {@attach siteIcon(item.site.url)}
              alt={item.site.name}
              class="w-full h-full object-contain rounded-[4px] pointer-events-none"
            >
          </div>

          <div class="flex flex-col min-w-0 flex-1">
            <span class="text-sm font-semibold truncate leading-snug">
              {@render highlighted(item.site.name)}
            </span>
            <span class="text-[11px] font-medium font-mono truncate leading-tight opacity-75">
              {@render highlighted(item.hostname)}
            </span>
          </div>

          <span
            class={[
              'text-[11px] font-medium px-2.5 py-0.5 rounded-full shrink-0 max-w-[35%] truncate',
              selectedIndex === idx
                ? 'bg-surface/35 text-on-secondary-container'
                : 'bg-surface-container-high text-on-surface-variant'
            ]}
          >
            {@render highlighted(item.groupName)}
          </span>
        </button>
      {/each}
    </div>
  {/if}

  <div
    bind:this={engineMenuEl}
    id="search-engine-menu"
    popover="auto"
    class={[popoverSurfaceClass, 'engine-popover w-56 max-h-72 overflow-y-auto scrollbar-thin']}
  >
    {#each dataState.engines as engine (engine.id)}
      {const isActive = $derived(activeEngine.id === engine.id)}
      <button
        type="button"
        commandfor="search-engine-menu"
        command="hide-popover"
        aria-current={isActive ? 'true' : undefined}
        onclick={() => {
          appState.setEngine(engine.id);
          inputEl?.focus();
        }}
        class={[
          'relative flex items-center gap-3 px-3 h-10 rounded-xl text-sm m3-state transition-colors duration-150 w-full text-left cursor-pointer shrink-0',
          isActive
            ? 'bg-secondary-container text-on-secondary-container font-semibold'
            : 'text-on-surface font-medium'
        ]}
      >
        {@render engineIcon(engine, 'w-4 h-4 shrink-0')}
        <span class="flex-1 truncate">{engine.name}</span>
        {#if isActive}
          <Icon name="check" class="w-4 h-4 shrink-0" />
        {/if}
      </button>
    {/each}

    {#if appState.isEditMode}
      <div class="h-px bg-outline-variant/60 my-1 mx-2 shrink-0"></div>
      <button
        type="button"
        commandfor="search-engine-menu"
        command="hide-popover"
        onclick={appState.openEngineModal}
        class="relative flex items-center gap-3 px-3 h-10 rounded-xl text-sm font-medium text-primary m3-state transition-colors duration-150 w-full text-left cursor-pointer shrink-0"
      >
        <Icon name="settings" class="w-4 h-4 shrink-0" />
        <span class="flex-1 truncate">{MESSAGES.UI.MANAGE_ENGINES}</span>
      </button>
    {/if}
  </div>
</div>
