import { flushSync } from 'svelte';
import { on } from 'svelte/events';
import { prefersReducedMotion } from 'svelte/motion';
import { online } from 'svelte/reactivity/window';
import { IS_ZH } from '../i18n';
import { storage } from '../infra/storage';
import { DEFAULT_ENGINE_ID } from '../search';

const TOAST_DURATION = 3000;

type ToastType = 'info' | 'success' | 'error';

interface ToastState {
  msg: string;
  type: ToastType;
}

export interface ConfirmPayload {
  msg: string;
  onConfirm: () => void;
  confirmLabel?: string;
  isDestructive?: boolean;
  secondaryAction?: {
    label: string;
    onClick: () => void;
    isDestructive?: boolean;
  };
}

export type ModalState =
  | { type: 'config' }
  | { type: 'engines' }
  | { type: 'group'; groupId?: string }
  | { type: 'site'; groupId: string; siteId?: string }
  | ({ type: 'confirm' } & ConfirmPayload)
  | null;

class AppCore {
  isDark = $state(document.documentElement.classList.contains('dark'));

  get isOnline() {
    return online.current ?? true;
  }

  isEditMode = $state(false);
  modal = $state<ModalState>(null);

  toast = $state<ToastState | null>(null);
  #toastTimer: ReturnType<typeof setTimeout> | undefined;

  currentEngineId = $state(storage.engine || DEFAULT_ENGINE_ID);

  constructor() {
    document.documentElement.lang = IS_ZH ? 'zh-CN' : 'en';

    $effect.root(() => {
      $effect(() =>
        on(window.matchMedia('(prefers-color-scheme: dark)'), 'change', (e) => {
          if (!storage.theme) this.isDark = e.matches;
        })
      );

      $effect(() => {
        document.documentElement.classList.toggle('dark', this.isDark);
        document
          .querySelector('meta[name="theme-color"]')
          ?.setAttribute('content', this.isDark ? '#0f0f11' : '#f4f4f5');
      });
    });
  }

  toggleTheme = () => {
    const next = !this.isDark;
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    storage.theme = next === systemDark ? null : next ? 'dark' : 'light';

    if (prefersReducedMotion.current) {
      this.isDark = next;
      return;
    }

    document.startViewTransition(() => {
      flushSync(() => {
        this.isDark = next;
      });
    });
  };

  toggleEditMode = () => {
    this.isEditMode = !this.isEditMode;
    if (!this.isEditMode) {
      this.closeModal();
    }
  };

  openConfig = () => {
    this.modal = { type: 'config' };
  };

  openEngineModal = () => {
    this.modal = { type: 'engines' };
  };

  openGroupModal = (groupId?: string) => {
    this.modal = { type: 'group', groupId };
  };

  openSiteModal = (groupId: string, siteId?: string) => {
    this.modal = { type: 'site', groupId, siteId };
  };

  openConfirm = (payload: ConfirmPayload) => {
    this.modal = { type: 'confirm', ...payload };
  };

  closeModal = () => {
    this.modal = null;
  };

  showToast = (msg: string, type: ToastType = 'info') => {
    clearTimeout(this.#toastTimer);
    this.toast = { msg, type };
    this.#toastTimer = setTimeout(() => {
      this.toast = null;
    }, TOAST_DURATION);
  };

  setEngine = (id: string) => {
    this.currentEngineId = id;
    storage.engine = id;
  };
}

export const appState = new AppCore();
