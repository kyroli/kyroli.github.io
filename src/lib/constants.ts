/**
 * Global constants configuration for UI layout and animation timing.
 */

/**
 * UI dimensions and responsive layout constants.
 */
export const UI_CONSTANTS = {
  /** Uniform height for site cards and loading skeletons */
  CARD_HEIGHT: 'h-[72px]',
  /** Responsive grid layout classes */
  GRID_LAYOUT: 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6'
} as const;

/**
 * Global animation speeds (ms).
 */
export const ANIMATION_SPEED = {
  /** Fast transition for immediate feedback (e.g., Tooltips) */
  FADE_FAST: 150,
  /** Standard transition for modals and general interactions */
  FADE_NORMAL: 200,
  /** Slow transition for page-level module loading */
  FADE_SLOW: 300,
  /** FLIP animation duration for drag and drop reordering */
  FLIP: 300
} as const;
