// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Types for window.minerva, the API exposed by electron/preload.cts.
// The renderer has no file access; everything goes through this.

// folder: subfolder relative to the opened folder, e.g. "Artist/Album"
// created / modified: ms timestamps, 0 if unknown
export type ListedFile = { name: string; path: string; folder: string; created: number; modified: number }

export type ListedFolder = { folder: string; files: ListedFile[] }

export type OpenKind = 'files' | 'folder'

// places = what was opened (files and folders), files = the songs in them
export type Opened = { places: string[]; files: ListedFile[] }

type Placed = { name: string; path: string }

type Bridge = {
  platform: string // 'darwin' | 'win32' | 'linux'

  // ---------- Files (electron/files.ts) ----------
  open: (kind: OpenKind) => Promise<Opened | null> // null = cancelled
  listDropped: (files: File[]) => Promise<Opened>
  listPlaces: (places: string[]) => Promise<ListedFile[]>
  readFile: (filePath: string) => Promise<Uint8Array>
  saveFile: (filePath: string, bytes: Uint8Array) => Promise<void>
  saveFileAs: (fromPath: string, bytes: Uint8Array) => Promise<Placed | null>
  renameFile: (filePath: string, newBase: string) => Promise<Placed> // newBase = name without extension

  // ---------- Settings (electron/settings.ts) ----------
  getMusicFolder: () => Promise<(ListedFolder & { found: boolean }) | null>
  chooseMusicFolder: () => Promise<ListedFolder | null>
  clearMusicFolder: () => Promise<void>
  getSort: () => Promise<string>
  setSort: (sortBy: string) => Promise<void>
  getSuggestions: () => Promise<Record<string, string[]> | null>
  saveSuggestions: (suggestions: Record<string, string[]>) => Promise<void>

  // ---------- Song list (electron/songList.ts) ----------
  chooseListFolder: () => Promise<ListedFolder | null>
  saveSongList: (folder: string, text: string) => Promise<string | null> // saved file name

  // ---------- Window and menus (electron/window.ts) ----------
  setMenu: (menus: unknown) => void // macOS menu bar
  onMenuAction: (callback: (id: string) => void) => () => void
  onFullScreen: (callback: (isFullScreen: boolean) => void) => () => void
  editCommand: (command: string) => void // 'undo' | 'cut' | 'copy' | 'paste' ...
  window: { minimize: () => void; toggleMaximize: () => void; close: () => void }
}

export const bridge = (window as unknown as { minerva: Bridge }).minerva
