<script lang="ts">
import { appState } from '$lib/core/app.svelte';
import { dataState } from '$lib/core/data.svelte';
import { MESSAGES } from '$lib/i18n';
import HeaderControls from './HeaderControls.svelte';
import SearchBar from './SearchBar.svelte';

const logoHref = $derived(
  !appState.isEditMode && dataState.config.owner && dataState.config.repo
    ? `https://github.com/${dataState.config.owner}/${dataState.config.repo}`
    : undefined
);
</script>

<div class="w-full pt-5 pb-4 sm:pt-7 sm:pb-6 relative">
  <header
    class="w-full grid grid-cols-2 md:grid-cols-[auto_1fr_auto] xl:grid-cols-[1fr_minmax(0,680px)_1fr] items-center gap-3 sm:gap-4"
  >
    <div class="justify-self-start flex min-w-0">
      <a
        href={logoHref}
        target={logoHref ? '_blank' : undefined}
        rel={logoHref ? 'noopener noreferrer' : undefined}
        class={[
          'relative h-10 px-2 -ml-2 flex items-center gap-2.5 m3-state m3-morph-pill',
          logoHref ? '' : 'pointer-events-none'
        ]}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
          class="w-7 h-7 text-primary shrink-0"
        >
          <path
            d="M7.1 4.5a1.1 1.1 0 0 1 2.2 0v5.45c2.25-1.45 4.0-3.25 5.4-5.45a1.1 1.1 0 1 1 1.86 1.16c-1.75 2.75-4.15 5.05-7.26 6.75v1.21l-2.2.57z"
          />
          <path d="M7.1 17.24l2.2-.46v2.72a1.1 1.1 0 0 1-2.2 0z" />
          <path
            d="M11.9 15.92l2.2-.98c.9 1.28 1.68 2.66 2.35 4.08a1.12 1.12 0 1 1-2.02.95c-.62-1.35-1.45-2.72-2.53-4.05z"
          />
          <path d="M4.0 11.45A10.1 3.75-24 1 0 18.35 5.75A9.75 3.05-24 1 1 4.0 11.45Z" />
        </svg>
        <h1
          class="font-semibold text-[21px] sm:text-[22px] tracking-[-0.025em] text-on-surface leading-none text-trim"
        >
          {MESSAGES.UI.APP_NAME}
        </h1>
      </a>
    </div>

    <SearchBar />

    <HeaderControls />
  </header>
</div>
