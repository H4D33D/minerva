// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Saved settings: music folder and list sort (settings.json), and the
// typing suggestions (suggestions.json). Both in userData
// (macOS: ~/Library/Application Support/minerva/)

import { app, BrowserWindow, dialog, ipcMain } from 'electron'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { isFolder, listFolder } from './files.js'

// ---------- Types and constants ----------

type Settings = {
  startupFolder: string | null // music folder, listed on startup
  sortBy: string // one of SORTS
}

// Same values as SortBy in src/components/SortButton.tsx
const SORTS = ['folder', 'name', 'created', 'modified']

const DEFAULTS: Settings = { startupFolder: null, sortBy: 'folder' }

// ---------- Reading and writing ----------

const settingsFile = () => path.join(app.getPath('userData'), 'settings.json')
const suggestionsFile = () => path.join(app.getPath('userData'), 'suggestions.json')

// Missing or invalid values fall back to defaults
async function readSettings(): Promise<Settings> {
  try {
    const saved = JSON.parse(await readFile(settingsFile(), 'utf8')) as Partial<Settings>
    return {
      startupFolder: typeof saved.startupFolder === 'string' ? saved.startupFolder : null,
      sortBy: typeof saved.sortBy === 'string' && SORTS.includes(saved.sortBy) ? saved.sortBy : 'folder',
    }
  } catch {
    return DEFAULTS
  }
}

// Merges changes into the saved settings
async function writeSettings(changes: Partial<Settings>) {
  const settings = { ...(await readSettings()), ...changes }
  await mkdir(path.dirname(settingsFile()), { recursive: true })
  await writeFile(settingsFile(), JSON.stringify(settings, null, 2), 'utf8')
}

// ---------- Handlers ----------

export function registerSettingsHandlers() {
  // Music folder + its songs, or null if not set.
  // found = false if the folder was moved or deleted
  ipcMain.handle('settings:music-folder', async () => {
    const { startupFolder } = await readSettings()
    if (!startupFolder) return null
    const found = await isFolder(startupFolder)
    return { folder: startupFolder, files: found ? await listFolder(startupFolder) : [], found }
  })

  // File > Set Music Folder… (null if cancelled)
  ipcMain.handle('settings:choose-music-folder', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)!
    const chosen = await dialog.showOpenDialog(win, {
      title: 'Choose Your Music Folder',
      buttonLabel: 'Set Music Folder',
      properties: ['openDirectory'],
    })
    if (chosen.canceled || !chosen.filePaths[0]) return null
    const folder = chosen.filePaths[0]
    await writeSettings({ startupFolder: folder })
    return { folder, files: await listFolder(folder) }
  })

  // File > Clear Music Folder
  ipcMain.handle('settings:clear-music-folder', () => writeSettings({ startupFolder: null }))

  ipcMain.handle('settings:sort', async () => (await readSettings()).sortBy)
  ipcMain.handle('settings:set-sort', async (_event, sortBy: unknown) => {
    if (typeof sortBy === 'string' && SORTS.includes(sortBy)) await writeSettings({ sortBy })
  })

  // Typing suggestions (src/suggestions.ts), null if none saved yet
  ipcMain.handle('suggestions:get', async () => {
    try {
      return JSON.parse(await readFile(suggestionsFile(), 'utf8'))
    } catch {
      return null
    }
  })
  ipcMain.handle('suggestions:save', async (_event, suggestions: unknown) => {
    if (typeof suggestions !== 'object' || suggestions === null) return
    await mkdir(path.dirname(suggestionsFile()), { recursive: true })
    await writeFile(suggestionsFile(), JSON.stringify(suggestions), 'utf8')
  })
}
