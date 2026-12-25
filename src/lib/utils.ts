import type { Attachment } from 'svelte/attachments';
import { MediaQuery } from 'svelte/reactivity';

export const isHoverable = new MediaQuery('(hover: hover) and (pointer: fine)');
export const isDesktop = new MediaQuery('(width >= 768px)');

export const promoteToTopLayer: Attachment<HTMLElement> = (element) => {
  element.showPopover();
};
