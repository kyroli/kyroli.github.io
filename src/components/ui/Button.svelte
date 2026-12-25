<script lang="ts">
import type { Snippet } from 'svelte';
import type { ClassValue, HTMLButtonAttributes } from 'svelte/elements';
import { tooltip } from '$lib/actions/tooltip.svelte';

type Props = HTMLButtonAttributes & {
  children: Snippet;
  variant?: 'primary' | 'tonal' | 'surface' | 'error-tonal' | 'ghost' | 'danger';
  size?: 'default' | 'icon';
  class?: ClassValue;
  title?: string;
};

let {
  children,
  onclick,
  variant = 'primary',
  size = 'default',
  class: className,
  disabled = false,
  title = '',
  type = 'button',
  ...rest
}: Props = $props();

const baseStyles =
  'relative inline-flex items-center justify-center m3-state m3-morph-pill cursor-pointer disabled:opacity-38 disabled:cursor-not-allowed font-medium text-sm border select-none';

const variants: Record<NonNullable<Props['variant']>, string> = {
  primary: 'bg-primary text-on-primary border-transparent',
  tonal: 'bg-secondary-container text-on-secondary-container border-transparent',
  surface: 'bg-surface-container-high text-on-surface-variant border-outline-variant/45',
  'error-tonal': 'bg-error-container text-on-error-container border-transparent',
  ghost: 'bg-transparent text-on-surface-variant border-transparent',
  danger: 'bg-error text-on-error border-transparent'
};

const sizes: Record<NonNullable<Props['size']>, string> = {
  default: 'h-10 px-4 gap-2',
  icon: 'h-10 w-10 shrink-0'
};

const buttonClass = $derived([baseStyles, variants[variant], sizes[size], className]);
</script>

<button {type} class={buttonClass} {onclick} {disabled} {@attach tooltip(title)} {...rest}>
  {@render children()}
</button>
