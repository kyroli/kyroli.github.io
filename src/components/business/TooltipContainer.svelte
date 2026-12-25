<script lang="ts">
import { cubicOut } from 'svelte/easing';
import { prefersReducedMotion } from 'svelte/motion';
import { fade, scale } from 'svelte/transition';
import { tooltipState } from '$lib/actions/tooltip.svelte';
import { ANIMATION_SPEED } from '$lib/constants';
import { promoteToTopLayer } from '$lib/utils';
</script>

{#if tooltipState.current}
  {#key tooltipState.current.anchorName}
    {const { msg, anchorName } = tooltipState.current}
    <div
      role="tooltip"
      {@attach promoteToTopLayer}
      {@attach (node) => tooltipState.registerNode(anchorName, node)}
      popover="hint"
      ontoggle={(e) => {
        if (e.newState === 'closed') tooltipState.hide(e.currentTarget.style.positionAnchor);
      }}
      in:scale|global={{
        start: prefersReducedMotion.current ? 1 : 0.96,
        duration: ANIMATION_SPEED.FADE_FAST,
        easing: cubicOut
      }}
      out:fade|global={{ duration: ANIMATION_SPEED.FADE_EXIT_TOOLTIP }}
      class="tooltip-popover fixed p-0 border-none outline-none bg-transparent pointer-events-none overflow-visible"
      style:position-anchor={anchorName}
    >
      <div
        class="px-3 py-1.5 min-h-6 bg-inverse-surface text-inverse-on-surface text-xs rounded-lg font-medium tracking-wide shadow-level-2 max-w-[200px] text-center text-balance whitespace-pre-line leading-relaxed"
      >
        {msg}
      </div>
    </div>
  {/key}
{/if}
