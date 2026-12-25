<script lang="ts">
import type { Snippet } from 'svelte';
import { fade } from 'svelte/transition';
import { tooltip } from '$lib/actions/tooltip.svelte';
import { ANIMATION_SPEED } from '$lib/constants';
import { MESSAGES } from '$lib/i18n';
import Icon from './Icon.svelte';

let {
  children,
  onClose,
  title,
  error = ''
}: {
  children: Snippet;
  onClose: () => void;
  title: string;
  error?: string;
} = $props();

const uid = $props.id();
const titleId = `${uid}-title`;
const dialogId = `${uid}-dialog`;

function modalEnter(node: HTMLDialogElement) {
  if (!node.open) {
    node.showModal();
    node
      .querySelector<HTMLElement>(
        '[autofocus], [data-autofocus], input:not([type="hidden"]), textarea, select'
      )
      ?.focus();
  }
  return { duration: 0 };
}

// Close before DOM removal so top-layer CSS exit transitions can complete.
function modalExit(node: HTMLDialogElement) {
  if (node.open) {
    node.close();
  }
  return { duration: ANIMATION_SPEED.FADE_FAST };
}

const dialogStyles =
  'modal-dialog m-auto w-[calc(100%-2rem)] sm:w-full max-w-[400px] rounded-[28px] p-6 max-h-[90dvh] overflow-y-auto bg-surface-overlay border border-outline-variant/55 text-on-surface shadow-level-3 outline-none backdrop:bg-black/35 backdrop:backdrop-blur-[2px]';

const titleClass = 'text-[20px] font-semibold tracking-tight text-on-surface leading-7 m-0';
</script>

<dialog
  id={dialogId}
  closedby="any"
  aria-labelledby={titleId}
  class={dialogStyles}
  onclose={(e) => !e.currentTarget.inert && onClose()}
  in:modalEnter|global
  out:modalExit|global
>
  <div class="flex flex-col gap-5 relative">
    <div class="flex items-center justify-between">
      <h2 id={titleId} class={titleClass}>{title}</h2>
      <div class="flex items-center gap-1 -mr-2">
        <button
          type="button"
          commandfor={dialogId}
          command="close"
          class="relative w-10 h-10 flex items-center justify-center text-on-surface-variant m3-state m3-morph-pill cursor-pointer"
          {@attach tooltip(MESSAGES.UI.CANCEL)}
        >
          <Icon name="x" class="w-5 h-5" />
        </button>
      </div>
    </div>

    {#if error}
      <div
        role="alert"
        transition:fade={{ duration: ANIMATION_SPEED.FADE_FAST }}
        class="bg-error-container text-on-error-container rounded-2xl px-4 py-3 text-xs font-medium"
      >
        {error}
      </div>
    {/if}

    {@render children()}
  </div>
</dialog>
