import type { Attachment } from 'svelte/attachments';
import { on } from 'svelte/events';
import { appState } from '../core/app.svelte';
import type { DndPayload } from '../types';
import { isDesktop } from '../utils';
import { tooltipState } from './tooltip.svelte';

const SCROLL_ZONE = 100;
const SCROLL_SPEED_PER_SEC = 3000;
const DRAG_THRESHOLD = 5;
const VIRTUAL_EXPANSION = 100;

interface GroupMeta {
  id: string;
  rect: { top: number; bottom: number; left: number; right: number };
  grid: {
    cols: number;
    cellW: number;
    cellH: number;
    offsetX: number;
    offsetY: number;
  };
  itemCount: number;
}

class DndEngine {
  isDragging = $state(false);
  draggedId = $state<string | null>(null);
  type = $state<'group' | 'site' | null>(null);

  hoverGroupId = $state<string | null>(null);
  hoverIndex = $state<number | null>(null);
  hasDragged = false;

  sourceHeight = $state(0);

  #groupMetas: GroupMeta[] = [];

  #inputX = 0;
  #inputY = 0;
  #startX = 0;
  #startY = 0;
  #offsetX = 0;
  #offsetY = 0;
  #stdW = 0;
  #stdH = 0;
  #ghostW = 0;
  #ghostH = 0;

  #lastCollisionX = -1;
  #lastCollisionY = -1;

  #ghostEl: HTMLElement | null = null;
  #dragNode: HTMLElement | null = null;
  #pointerId: number | null = null;
  // Non-reactive active flag because Svelte 5 effect teardowns read pre-batch $state values.
  #active = false;
  #needsSnapshot = false;
  #rafId: number | null = null;
  #hasDraggedTimer: ReturnType<typeof setTimeout> | undefined;
  #lastFrameTime = 0;
  #cleanupListeners: (() => void)[] = [];

  onDropCallback: ((payload: DndPayload) => void) | null = null;

  init(e: PointerEvent, type: 'group' | 'site', id: string, node: HTMLElement) {
    if (!appState.isEditMode || !e.isPrimary || e.button !== 0) return;
    if (this.#pointerId !== null || this.isDragging) return;
    if (e.pointerType === 'touch' && !isDesktop.current) return;

    const target = e.target instanceof Element ? e.target : null;
    if (target?.closest('button, input, textarea, select, [data-no-drag]')) return;

    clearTimeout(this.#hasDraggedTimer);
    this.type = type;
    this.#dragNode = node;
    this.#pointerId = e.pointerId;
    this.draggedId = id;
    this.hasDragged = false;

    this.#startX = e.clientX;
    this.#startY = e.clientY;
    this.#inputX = e.clientX;
    this.#inputY = e.clientY;

    this.#lastCollisionX = -1;
    this.#lastCollisionY = -1;

    let visualTarget = node;
    if (type === 'group') {
      const groupItem = node.closest<HTMLElement>('.group-item');
      if (groupItem) visualTarget = groupItem;
    }

    const rect = visualTarget.getBoundingClientRect();
    this.#offsetX = e.clientX - rect.left;
    this.#offsetY = e.clientY - rect.top;

    const nodeRect = node.getBoundingClientRect();
    this.#stdW = nodeRect.width;
    this.#stdH = nodeRect.height;

    this.sourceHeight = rect.height;

    this.#cleanupListeners = [
      on(window, 'pointermove', this.#onInput, { passive: true }),
      on(window, 'pointerup', this.#onUp),
      on(window, 'pointercancel', this.#onCancel),
      on(window, 'scroll', this.#scheduleFrame, { passive: true }),
      on(window, 'blur', this.#onCancel),
      on(window, 'keydown', this.#onKeyDown),
      on(window, 'resize', this.#onResize)
    ];
  }

  #onInput = (e: PointerEvent) => {
    if (e.pointerId !== this.#pointerId) return;
    this.#inputX = e.clientX;
    this.#inputY = e.clientY;

    if (!this.isDragging) {
      const dx = this.#inputX - this.#startX;
      const dy = this.#inputY - this.#startY;
      if (dx * dx + dy * dy > DRAG_THRESHOLD * DRAG_THRESHOLD) {
        this.#startEngine();
      }
    } else {
      this.#scheduleFrame();
    }
  };

  #scheduleFrame = () => {
    if (this.isDragging && this.#rafId === null) {
      this.#rafId = requestAnimationFrame(this.#loop);
    }
  };

  #startEngine() {
    if (!this.#dragNode || this.#pointerId === null) return;
    tooltipState.hide();
    document.body.classList.add('cursor-grabbing');

    this.#captureSnapshots();
    this.#createGhost(this.#dragNode);

    this.#active = true;
    this.isDragging = true;
    this.hasDragged = true;

    this.#lastFrameTime = 0;
    this.#loop();
  }

  #loop = () => {
    this.#rafId = null;

    if (!this.isDragging || !appState.isEditMode) {
      if (!appState.isEditMode) this.#onCancel();
      return;
    }

    const now = performance.now();
    const safeDt =
      this.#lastFrameTime === 0 ? 1 / 60 : Math.min((now - this.#lastFrameTime) / 1000, 0.1);

    let layoutChanged = false;
    if (this.#needsSnapshot) {
      this.#needsSnapshot = false;
      this.#captureSnapshots();
      layoutChanged = true;
    }

    const scrollDelta = this.#calculateScrollDelta(safeDt);
    let scrolled = false;
    if (scrollDelta !== 0) {
      const prevY = window.scrollY;
      window.scrollBy({ top: scrollDelta, behavior: 'instant' });
      scrolled = window.scrollY !== prevY;
    }

    const ghostW = this.#ghostW;
    const ghostH = this.#ghostH;
    const maxLeft = Math.max(0, window.innerWidth - ghostW);
    const maxTop = Math.max(0, window.innerHeight - ghostH);

    let ghostLeft = this.#inputX - this.#offsetX;
    let ghostTop = this.#inputY - this.#offsetY;

    const constrainedLeft = Math.max(0, Math.min(ghostLeft, maxLeft));
    const constrainedTop = Math.max(0, Math.min(ghostTop, maxTop));

    if (constrainedLeft !== ghostLeft) {
      this.#offsetX = this.#inputX - constrainedLeft;
    }
    if (constrainedTop !== ghostTop) {
      this.#offsetY = this.#inputY - constrainedTop;
    }

    ghostLeft = constrainedLeft;
    ghostTop = constrainedTop;

    if (this.#ghostEl) {
      this.#ghostEl.style.transform = `translate3d(${ghostLeft}px, ${ghostTop}px, 0) scale(1.05)`;
    }

    const centerX = ghostLeft + ghostW / 2 + window.scrollX;
    const centerY = ghostTop + ghostH / 2 + window.scrollY;

    const dist =
      Math.abs(centerX - this.#lastCollisionX) + Math.abs(centerY - this.#lastCollisionY);

    if (dist > 1 || scrolled || layoutChanged) {
      this.#updateCollision(centerX, centerY);
      this.#lastCollisionX = centerX;
      this.#lastCollisionY = centerY;
    }

    if (scrolled || this.#needsSnapshot) {
      this.#lastFrameTime = now;
      this.#rafId = requestAnimationFrame(this.#loop);
    } else {
      this.#lastFrameTime = 0;
    }
  };

  #calculateScrollDelta(dt: number): number {
    const viewportY = this.#inputY;
    const viewportH = window.innerHeight;

    if (viewportY < SCROLL_ZONE) {
      const intensity = (SCROLL_ZONE - viewportY) / SCROLL_ZONE;
      return -1 * SCROLL_SPEED_PER_SEC * dt * (intensity * intensity);
    } else if (viewportY > viewportH - SCROLL_ZONE) {
      const intensity = (viewportY - (viewportH - SCROLL_ZONE)) / SCROLL_ZONE;
      return 1 * SCROLL_SPEED_PER_SEC * dt * (intensity * intensity);
    }
    return 0;
  }

  #updateCollision(centerX: number, centerY: number) {
    if (this.type === 'group') {
      this.#resolveGroupCollision(centerY);
    } else {
      this.#resolveSiteCollision(centerX, centerY);
    }
  }

  #resolveGroupCollision(y: number) {
    const validMetas = this.#groupMetas.filter((g) => g.id !== this.draggedId);
    let newIndex = validMetas.length;

    for (let i = 0; i < validMetas.length; i++) {
      const meta = validMetas[i];
      const metaCenterY = (meta.rect.top + meta.rect.bottom) / 2;

      if (y < metaCenterY) {
        newIndex = i;
        break;
      }
    }

    if (this.hoverGroupId !== null) this.hoverGroupId = null;
    if (this.hoverIndex !== newIndex) this.hoverIndex = newIndex;
  }

  #resolveSiteCollision(x: number, y: number) {
    let activeGroup: GroupMeta | null = null;
    let minGroupDist = Infinity;

    for (const meta of this.#groupMetas) {
      let top = meta.rect.top;
      let bottom = meta.rect.bottom;

      if (this.hoverGroupId === meta.id) {
        bottom += VIRTUAL_EXPANSION;
      }

      if (meta.itemCount === 0) {
        bottom = Math.max(bottom, top + 100);
      }

      if (x >= meta.rect.left && x <= meta.rect.right && y >= top && y <= bottom) {
        activeGroup = meta;
        break;
      }

      const centerX = (meta.rect.left + meta.rect.right) / 2;
      const centerY = (top + bottom) / 2;
      const dist = (x - centerX) ** 2 + (y - centerY) ** 2;

      if (dist < minGroupDist) {
        minGroupDist = dist;
        activeGroup = meta;
      }
    }

    if (!activeGroup) return;

    if (this.hoverGroupId !== activeGroup.id) {
      this.hoverGroupId = activeGroup.id;
      this.#needsSnapshot = true;
    }

    if (activeGroup.itemCount === 0) {
      this.hoverIndex = 0;
      return;
    }

    const grid = activeGroup.grid;
    const contentLeft = activeGroup.rect.left + grid.offsetX;
    const contentTop = activeGroup.rect.top + grid.offsetY;

    const relX = x - contentLeft;
    const relY = y - contentTop;

    let col = Math.floor(relX / grid.cellW);
    let row = Math.floor(relY / grid.cellH);

    col = Math.min(Math.max(col, 0), grid.cols - 1);
    row = Math.max(0, row);

    let targetIndex = row * grid.cols + col;

    if (targetIndex > activeGroup.itemCount) {
      targetIndex = activeGroup.itemCount;
    }

    if (this.hoverIndex !== targetIndex) this.hoverIndex = targetIndex;
  }

  #getLayoutRect(el: HTMLElement) {
    let top = 0;
    let left = 0;
    let cur: HTMLElement | null = el;
    while (cur) {
      top += cur.offsetTop;
      left += cur.offsetLeft;
      cur = cur.offsetParent instanceof HTMLElement ? cur.offsetParent : null;
    }
    return {
      top,
      left,
      right: left + el.offsetWidth,
      bottom: top + el.offsetHeight,
      width: el.offsetWidth
    };
  }

  #captureSnapshots() {
    this.#groupMetas = [];

    const stdW = this.#stdW;
    const stdH = this.#stdH;
    if (stdW <= 0 || stdH <= 0) return;

    const groupEls = document.querySelectorAll<HTMLElement>('[data-dnd-group-id]');

    for (const el of groupEls) {
      const rect = this.#getLayoutRect(el);
      const id = el.getAttribute('data-dnd-group-id') ?? '';
      const gridEl = el.querySelector<HTMLElement>('.grid');

      let cols = 1;
      let cellW = stdW;
      let cellH = stdH;
      let offsetX = 0;
      let offsetY = 0;
      let gap = 0;

      let itemCount = 0;

      if (this.type === 'site' && gridEl) {
        const gridRect = this.#getLayoutRect(gridEl);
        const computed = getComputedStyle(gridEl);

        const gapVal = parseFloat(computed.gap || computed.columnGap);
        if (!Number.isNaN(gapVal)) gap = gapVal;

        const rowGapVal = parseFloat(computed.rowGap || computed.gap);
        const rowGap = Number.isNaN(rowGapVal) ? gap : rowGapVal;

        offsetX = gridRect.left - rect.left + parseFloat(computed.paddingLeft || '0');
        offsetY = gridRect.top - rect.top + parseFloat(computed.paddingTop || '0');
        const contentWidth =
          gridRect.width -
          parseFloat(computed.paddingLeft || '0') -
          parseFloat(computed.paddingRight || '0');

        cellW = stdW + gap;
        cellH = stdH + rowGap;

        cols = Math.floor((contentWidth + gap + 1) / cellW);
        if (cols < 1) cols = 1;

        const escapedId = CSS.escape(this.draggedId ?? '');
        itemCount = gridEl.querySelectorAll(
          `[data-dnd-site-id]:not([data-dnd-site-id="${escapedId}"])`
        ).length;
      }

      this.#groupMetas.push({
        id,
        rect: {
          top: rect.top,
          bottom: rect.bottom,
          left: rect.left,
          right: rect.right
        },
        grid: {
          cols,
          cellW,
          cellH,
          offsetX,
          offsetY
        },
        itemCount
      });
    }
  }

  #onUp = (e: PointerEvent) => {
    if (e.pointerId !== this.#pointerId) return;
    if (this.#rafId) {
      cancelAnimationFrame(this.#rafId);
      this.#rafId = null;
    }

    if (this.isDragging && this.onDropCallback && this.draggedId && this.type) {
      this.onDropCallback({
        type: this.type,
        srcId: this.draggedId,
        targetGroupId: this.hoverGroupId,
        targetIndex: this.hoverIndex ?? 0
      });
    }
    this.#reset();
  };

  #onCancel = (e?: Event) => {
    if (e instanceof PointerEvent && e.pointerId !== this.#pointerId) return;
    if (this.#rafId) {
      cancelAnimationFrame(this.#rafId);
      this.#rafId = null;
    }
    this.#reset();
  };

  #onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && this.isDragging) {
      e.preventDefault();
      this.#onCancel();
    }
  };

  #onResize = () => {
    if (this.isDragging) {
      this.#onCancel();
    }
  };

  #reset() {
    this.#active = false;
    this.#needsSnapshot = false;
    this.isDragging = false;
    clearTimeout(this.#hasDraggedTimer);
    this.#hasDraggedTimer = setTimeout(() => {
      this.hasDragged = false;
    }, 50);

    this.draggedId = null;
    this.type = null;
    this.hoverGroupId = null;
    this.hoverIndex = null;
    this.sourceHeight = 0;
    this.#stdW = 0;
    this.#stdH = 0;
    this.#ghostW = 0;
    this.#ghostH = 0;
    this.#lastFrameTime = 0;
    this.#dragNode = null;
    this.#pointerId = null;
    this.#groupMetas = [];
    this.#lastCollisionX = -1;
    this.#lastCollisionY = -1;

    if (this.#ghostEl) {
      this.#ghostEl.remove();
      this.#ghostEl = null;
    }
    document.body.classList.remove('cursor-grabbing');

    for (const off of this.#cleanupListeners) off();
    this.#cleanupListeners = [];
  }

  #createGhost(src: HTMLElement) {
    let target = src;
    if (this.type === 'group') {
      const groupItem = src.closest<HTMLElement>('.group-item');
      if (groupItem) target = groupItem;
    }

    const rect = target.getBoundingClientRect();
    this.#ghostW = rect.width;
    this.#ghostH = rect.height;
    this.#ghostEl = target.cloneNode(true) as HTMLElement;

    this.#ghostEl.removeAttribute('id');
    this.#ghostEl.setAttribute('aria-hidden', 'true');
    this.#ghostEl.removeAttribute('data-dnd-group-id');
    this.#ghostEl.removeAttribute('data-dnd-site-id');
    this.#ghostEl.style.anchorName = '';
    for (const el of this.#ghostEl.querySelectorAll<HTMLElement>(
      '[id], [data-dnd-group-id], [data-dnd-site-id], [style*="anchor-name"]'
    )) {
      el.removeAttribute('id');
      el.removeAttribute('data-dnd-group-id');
      el.removeAttribute('data-dnd-site-id');
      el.style.anchorName = '';
    }

    this.#ghostEl.setAttribute('popover', 'manual');

    Object.assign(this.#ghostEl.style, {
      position: 'fixed',
      top: '0px',
      left: '0px',
      margin: '0px',
      padding: '0px',
      width: `${rect.width}px`,
      height: `${rect.height}px`,
      border: 'none',
      background: 'transparent',
      color: 'inherit',
      overflow: 'visible',
      pointerEvents: 'none',
      transform: `translate3d(${rect.left}px, ${rect.top}px, 0)`,
      boxShadow: '0 20px 40px -5px rgb(0 0 0 / 0.3)',
      transition: 'none',
      opacity: '0.9',
      willChange: 'transform'
    });

    this.#ghostEl.classList.remove('cursor-grab', 'cursor-move');
    document.body.appendChild(this.#ghostEl);
    this.#ghostEl.showPopover();
  }

  setOnDrop(fn: ((payload: DndPayload) => void) | null) {
    this.onDropCallback = fn;
  }

  cancel() {
    if (this.#pointerId !== null || this.isDragging) {
      this.#onCancel();
    }
  }

  isPendingFor(node: HTMLElement): boolean {
    return this.#dragNode === node && !this.#active;
  }
}

export const dndState = new DndEngine();

export function draggable(params: { type: 'group' | 'site'; id: string }): Attachment<HTMLElement> {
  return (element: HTMLElement) => {
    if (!appState.isEditMode) return;

    const desktop = isDesktop.current;
    element.style.cursor = params.type === 'group' ? 'grab' : 'move';
    element.style.userSelect = 'none';
    element.style.touchAction = desktop ? 'none' : '';

    const offs = [
      on(element, 'pointerdown', (e) => dndState.init(e, params.type, params.id, element)),
      on(
        element,
        'click',
        (e) => {
          if (dndState.hasDragged) {
            e.preventDefault();
            e.stopPropagation();
            e.stopImmediatePropagation();
          }
        },
        { capture: true }
      ),
      on(element, 'contextmenu', (e) => {
        e.preventDefault();
        e.stopPropagation();
      })
    ];

    return () => {
      if (!appState.isEditMode || dndState.isPendingFor(element)) {
        dndState.cancel();
      }
      element.style.cursor = '';
      element.style.touchAction = '';
      element.style.userSelect = '';

      for (const off of offs) off();
    };
  };
}
