export type DockPanel = 'chat' | 'callback' | null;

export const DOCK_EVENT = 'gb:dock';

export const DOCK_MENU_EVENT = 'mx:dock-menu';

export const toggleDockMenu = () => window.dispatchEvent(new Event(DOCK_MENU_EVENT));

export const openDock = (panel: Exclude<DockPanel, null>) =>
  window.dispatchEvent(new CustomEvent<DockPanel>(DOCK_EVENT, { detail: panel }));
