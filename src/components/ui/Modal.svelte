<script lang="ts">
import type { Snippet } from 'svelte';
import { tooltip } from '$lib/actions/tooltip.svelte';
import { ANIMATION_SPEED } from '$lib/constants';
import { MESSAGES } from '$lib/i18n';
import Icon from './Icon.svelte';

let {
  children,
  onClose,
  title
}: {
  children: Snippet;
  onClose: () => void;
  title: string;
} = $props();

const titleId = $props.id();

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

// Close the native dialog on unmount so CSS top-layer exit transitions can run before removal.
function modalExit(node: HTMLDialogElement) {
  if (node.open) {
    node.close();
  }
  return { duration: ANIMATION_SPEED.FADE_FAST };
}

const dialogStyles =
  'modal-dialog m-auto w-[calc(100%-2rem)] sm:w-full max-w-[400px] rounded-[28px] p-6 max-h-[90dvh] overflow-y-auto bg-surface-overlay ring-1 ring-outline-variant/40 text-on-surface shadow-level-3 border-none outline-none backdrop:bg-black/32';

const titleClass = 'text-[22px] font-semibold tracking-tight text-on-surface leading-7 m-0';
</script>

<dialog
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
          onclick={onClose}
          class="relative w-10 h-10 flex items-center justify-center text-on-surface-variant m3-state m3-morph-pill cursor-pointer"
          {@attach tooltip(MESSAGES.UI.CANCEL)}
        >
          <Icon name="x" class="w-5 h-5" />
        </button>
      </div>
    </div>

    {@render children()}
  </div>
</dialog>
