<script lang="ts">
import type { ClassValue, HTMLInputAttributes } from 'svelte/elements';
import { fade } from 'svelte/transition';
import { ANIMATION_SPEED } from '$lib/constants';

type Props = {
  value?: string;
  label?: string;
  error?: string;
  class?: ClassValue;
} & HTMLInputAttributes;

const uid = $props.id();

let {
  value = $bindable(''),
  label,
  error,
  class: className,
  type = 'text',
  id = uid,
  ...rest
}: Props = $props();

const baseStyles =
  'w-full bg-surface-container-lowest/70 border rounded-xl px-4 py-3 text-sm text-on-surface outline-none transition-[border-color,box-shadow,background-color] duration-150 placeholder:text-on-surface-variant/60';
const stateStyles = $derived(
  error
    ? 'border-error text-on-surface placeholder:text-error/50 focus:border-error focus:ring-2 focus:ring-error/20'
    : 'border-outline-variant hover:border-outline focus:border-primary focus:ring-2 focus:ring-primary/18 user-invalid:border-error'
);

const inputClass = $derived([baseStyles, stateStyles, className]);
const errorId = $derived(`${id}-error`);

const labelClass = 'text-xs font-medium text-on-surface-variant ml-1 select-none';
const errorClass = 'text-xs font-medium text-error ml-1';
</script>

<div class="w-full flex flex-col gap-1.5">
  {#if label}
    <label for={id} class={labelClass}>{label}</label>
  {/if}

  <input
    {id}
    {type}
    bind:value
    aria-invalid={error ? 'true' : undefined}
    aria-describedby={error ? errorId : undefined}
    class={inputClass}
    {...rest}
  >

  {#if error}
    <span id={errorId} in:fade={{ duration: ANIMATION_SPEED.FADE_FAST }} class={errorClass}>
      {error}
    </span>
  {/if}
</div>
