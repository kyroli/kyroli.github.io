<script lang="ts">
import { UI_CONSTANTS } from '$lib/constants';
</script>

<div class="w-full flex flex-col gap-6 sm:gap-8 pt-2 sm:pt-4 pb-0" aria-hidden="true">
  {#each Array(3) as _}
    <div class="flex flex-col gap-3">
      <div class="flex items-center gap-3 h-10 box-border">
        <div class="h-3.5 w-24 rounded-full shimmer"></div>
      </div>

      <div class={UI_CONSTANTS.GRID_LAYOUT}>
        {#each Array(5) as _}
          <div
            class={[
              UI_CONSTANTS.CARD_HEIGHT,
              'px-3 py-2.5 sm:px-4 sm:py-3.5 flex items-center gap-2.5 sm:gap-3.5 rounded-2xl bg-surface-container-low border border-outline-variant/40'
            ]}
          >
            <div class="shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-xl shimmer"></div>
            <div class="flex flex-col gap-1.5 flex-1">
              <div class="h-3.5 w-3/4 rounded-full shimmer"></div>
              <div class="h-2.5 w-1/2 rounded-full shimmer"></div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/each}
</div>
