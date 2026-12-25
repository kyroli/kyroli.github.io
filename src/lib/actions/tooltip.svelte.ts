import type { Attachment } from 'svelte/attachments';
import { on } from 'svelte/events';
import { isHoverable } from '../utils';

const TOOLTIP_DELAY = 250;

interface TooltipPayload {
  msg: string;
  anchorName: string;
}

class TooltipManager {
  current = $state<TooltipPayload | null>(null);
  #nodes = new Map<string, HTMLElement>();

  registerNode(anchorName: string, node: HTMLElement) {
    this.#nodes.set(anchorName, node);
    return () => {
      if (this.#nodes.get(anchorName) === node) this.#nodes.delete(anchorName);
    };
  }

  show(msg: string, anchorName: string) {
    this.current = { msg, anchorName };
  }

  hide(anchorName?: string) {
    if (this.current && (!anchorName || this.current.anchorName === anchorName)) {
      this.current = null;
    }
  }

  // Immediately close the popover when its anchor unmounts so the exit fade cannot jump to (0, 0).
  dismissAnchor(anchorName: string) {
    this.hide(anchorName);
    const node = this.#nodes.get(anchorName);
    if (node?.matches(':popover-open')) {
      node.hidePopover();
    }
  }
}

export const tooltipState = new TooltipManager();

let tooltipIdCounter = 0;

export function tooltip(msg?: string | null): Attachment<HTMLElement> {
  return (element: HTMLElement) => {
    if (!msg) return;

    element.removeAttribute('title');
    let managedAriaLabel = false;
    if (
      !element.textContent?.trim() &&
      !element.hasAttribute('aria-label') &&
      element.matches('button, a[href]')
    ) {
      element.setAttribute('aria-label', msg);
      managedAriaLabel = true;
    }

    if (!isHoverable.current) {
      return () => {
        if (managedAriaLabel) element.removeAttribute('aria-label');
      };
    }

    const tooltipId = `--tooltip-anchor-${++tooltipIdCounter}`;
    let hoverTimeout: ReturnType<typeof setTimeout> | undefined;

    const prevAnchor = element.style.anchorName;
    element.style.anchorName = prevAnchor ? `${prevAnchor}, ${tooltipId}` : tooltipId;

    const forceHide = () => {
      clearTimeout(hoverTimeout);
      tooltipState.hide(tooltipId);
    };

    const onMouseEnter = () => {
      const popoverTargetId = element.getAttribute('commandfor');
      if (popoverTargetId && document.getElementById(popoverTargetId)?.matches(':popover-open')) {
        return;
      }
      clearTimeout(hoverTimeout);
      hoverTimeout = setTimeout(() => tooltipState.show(msg, tooltipId), TOOLTIP_DELAY);
    };

    const offs = [
      on(element, 'mouseenter', onMouseEnter),
      on(element, 'mouseleave', forceHide),
      on(element, 'focus', () => {
        if (element.matches(':focus-visible')) onMouseEnter();
      }),
      on(element, 'blur', forceHide),
      on(element, 'mousedown', forceHide),
      on(element, 'keydown', (e) => {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') forceHide();
      })
    ];

    return () => {
      clearTimeout(hoverTimeout);
      tooltipState.dismissAnchor(tooltipId);
      if (managedAriaLabel) element.removeAttribute('aria-label');
      element.style.anchorName = prevAnchor;
      for (const off of offs) off();
    };
  };
}
