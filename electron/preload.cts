// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Preload: exposes window.minerva, the only API the renderer gets.
// Types are in src/bridge.ts. CommonJS (.cts) because the preload is
// sandboxed. invoke = request/response, send = one-way.

import { contextBridge, ipcRenderer, webUtils } from 'electron'

// Subscribes to a channel, returns an unsubscribe function
function listen<T>(channel: string, callback: (value: T) => void) {
  const listener = (_event: unknown, value: T) => callback(value)
  ipcRenderer.on(channel, listener)
  return () => {
    ipcRenderer.removeListener(channel, listener)
  }
}

contextBridge.exposeInMainWorld('minerva', {
  platform: process.platform,

  // ---------- Files (electron/files.ts) ----------
  open: (kind: 'files' | 'folder') => ipcRenderer.invoke('files:open', kind),
  listDropped: (files: File[]) =>
    ipcRenderer.invoke('files:list-dropped', files.map((file) => webUtils.getPathForFile(file))),
  listPlaces: (places: string[]) => ipcRenderer.invoke('files:list', places),
  readFile: (filePath: string) => ipcRenderer.invoke('files:read', filePath),
  saveFile: (filePath: string, bytes: Uint8Array) => ipcRenderer.invoke('files:save', filePath, bytes),
  saveFileAs: (fromPath: string, bytes: Uint8Array) => ipcRenderer.invoke('files:save-as', fromPath, bytes),
  renameFile: (filePath: string, newBase: string) => ipcRenderer.invoke('files:rename', filePath, newBase),

  // ---------- Settings (electron/settings.ts) ----------
  getMusicFolder: () => ipcRenderer.invoke('settings:music-folder'),
  chooseMusicFolder: () => ipcRenderer.invoke('settings:choose-music-folder'),
  clearMusicFolder: () => ipcRenderer.invoke('settings:clear-music-folder'),
  getSort: () => ipcRenderer.invoke('settings:sort'),
  setSort: (sortBy: string) => ipcRenderer.invoke('settings:set-sort', sortBy),
  getSuggestions: () => ipcRenderer.invoke('suggestions:get'),
  saveSuggestions: (suggestions: unknown) => ipcRenderer.invoke('suggestions:save', suggestions),

  // ---------- Song list (electron/songList.ts) ----------
  chooseListFolder: () => ipcRenderer.invoke('song-list:choose-folder'),
  saveSongList: (folder: string, text: string) => ipcRenderer.invoke('song-list:save', folder, text),

  // ---------- Window and menus (electron/window.ts) ----------
  setMenu: (menus: unknown) => ipcRenderer.send('menu:set', menus),
  onMenuAction: (callback: (id: string) => void) => listen('menu:invoke', callback),
  onFullScreen: (callback: (isFullScreen: boolean) => void) => listen('window:full-screen', callback),
  editCommand: (command: string) => ipcRenderer.send('edit:command', command),
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    toggleMaximize: () => ipcRenderer.send('window:toggle-maximize'),
    close: () => ipcRenderer.send('window:close'),
  },
})
