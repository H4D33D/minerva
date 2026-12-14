// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Listing, reading, saving and renaming songs.
// The only place that touches music files.

import { BrowserWindow, dialog, ipcMain } from 'electron'
import { copyFile, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'

// ---------- Types and constants ----------

// folder: subfolder relative to the opened folder, e.g. "Artist/Album"
// created / modified: ms timestamps, 0 if the OS doesn't have them
export type ListedFile = { name: string; path: string; folder: string; created: number; modified: number }

// Extensions shown in the Open dialog and picked up from folders
export const MUSIC_EXTENSIONS = [
  'mp3', 'wav', 'flac', 'm4a', 'aac', 'ogg', 'oga', 'opus',
  'aiff', 'aif', 'wma', 'ape', 'wv', 'mpc', 'tta',
]

// Readable messages for common fs error codes
const PLAIN_ERRORS: Record<string, string> = {
  ENOENT: "This file isn't there anymore. It may have been moved, renamed or deleted.",
  EACCES: "Minerva isn't allowed to change this file. It may be read-only or locked.",
  EPERM: "Minerva isn't allowed to change this file. It may be read-only or locked.",
  EROFS: "This file is on a disk that can't be written to.",
  EBUSY: 'This file is being used by another app. Close it there and try again.',
  ENOSPC: "There isn't enough space on the disk to save this file.",
  EISDIR: 'That is a folder, not a file.',
}

// ---------- Opened files ----------
// Files read through files:read, with their mtime at read time.
// Only these can be saved or renamed. The mtime catches edits made by
// another app before a save.
const openedFiles = new Map<string, number>()

// Throws unless the path is an opened file
function openedFile(filePath: unknown): string {
  if (typeof filePath !== 'string' || !openedFiles.has(filePath)) {
    throw new Error('Only files opened in Minerva can be changed.')
  }
  return filePath
}

// ---------- Helpers ----------

export function plainError(error: unknown): Error {
  const code = (error as NodeJS.ErrnoException)?.code
  return new Error((code && PLAIN_ERRORS[code]) || (error instanceof Error ? error.message : String(error)))
}

const isMusic = (name: string) => MUSIC_EXTENSIONS.includes(path.extname(name).slice(1).toLowerCase())

export const isFolder = async (place: string) => (await stat(place).catch(() => null))?.isDirectory() ?? false

async function listFile(filePath: string, folder = ''): Promise<ListedFile> {
  const info = await stat(filePath).catch(() => null)
  return {
    name: path.basename(filePath),
    path: filePath,
    folder,
    created: info && info.birthtimeMs > 0 ? info.birthtimeMs : 0,
    modified: info?.mtimeMs ?? 0,
  }
}

// All music files under root, sorted by path. Only stats the files (no
// reading), so big folders list fast. Skips dotfiles and unreadable dirs.
export async function listFolder(root: string): Promise<ListedFile[]> {
  const found: ListedFile[] = []
  async function walk(dir: string) {
    const entries = await readdir(dir, { withFileTypes: true }).catch(() => [])
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) await walk(full)
      else if (entry.isFile() && isMusic(entry.name)) {
        found.push(await listFile(full, path.relative(root, dir).split(path.sep).join('/')))
      }
    }
  }
  await walk(root)
  return found.sort((a, b) => a.path.localeCompare(b.path, undefined, { numeric: true }))
}

// Files as-is, folders expanded with listFolder
async function listPlaces(places: string[]): Promise<ListedFile[]> {
  const files: ListedFile[] = []
  for (const place of places) {
    if (await isFolder(place)) files.push(...(await listFolder(place)))
    else files.push(await listFile(place))
  }
  return files
}

// Overwrite with a hidden backup next to the file. If the write fails
// (disk full etc.) the backup is restored, so it's never half-written.
async function writeSafely(filePath: string, bytes: Uint8Array) {
  const backup = path.join(path.dirname(filePath), `.${path.basename(filePath)}.minerva-backup`)
  await copyFile(filePath, backup)
  try {
    await writeFile(filePath, bytes)
  } catch (error) {
    await copyFile(backup, filePath).catch(() => {})
    throw error
  } finally {
    await rm(backup, { force: true })
  }
}

// ---------- Handlers ----------

export function registerFileHandlers() {
  // Open dialog for files or folders. null if cancelled
  ipcMain.handle('files:open', async (event, kind: unknown) => {
    const win = BrowserWindow.fromWebContents(event.sender)!
    const chosen = await dialog.showOpenDialog(win, {
      properties: [kind === 'folder' ? 'openDirectory' : 'openFile', 'multiSelections'],
      filters: [
        { name: 'Music', extensions: MUSIC_EXTENSIONS },
        { name: 'All Files', extensions: ['*'] },
      ],
    })
    if (chosen.canceled) return null
    return { places: chosen.filePaths, files: await listPlaces(chosen.filePaths) }
  })

  // Dropped paths. Non-music files are ignored
  ipcMain.handle('files:list-dropped', async (_event, places: unknown) => {
    const kept: string[] = []
    for (const place of Array.isArray(places) ? places : []) {
      if (typeof place !== 'string' || !path.isAbsolute(place)) continue
      if (isMusic(place) || (await isFolder(place))) kept.push(place)
    }
    return { places: kept, files: await listPlaces(kept) }
  })

  // Lists the same places again (File > Refresh List)
  ipcMain.handle('files:list', async (_event, places: unknown) => {
    const valid = (Array.isArray(places) ? places : []).filter(
      (place): place is string => typeof place === 'string' && path.isAbsolute(place),
    )
    return listPlaces(valid)
  })

  // Reads a song and marks it as opened (savable)
  ipcMain.handle('files:read', async (_event, filePath: unknown) => {
    if (typeof filePath !== 'string' || !path.isAbsolute(filePath)) throw new Error('Not a file.')
    try {
      const bytes = new Uint8Array(await readFile(filePath))
      openedFiles.set(filePath, (await stat(filePath)).mtimeMs)
      return bytes
    } catch (error) {
      throw plainError(error)
    }
  })

  // Overwrites the original. Refuses if the file was deleted (stat
  // throws ENOENT) or changed by another app since it was read.
  ipcMain.handle('files:save', async (_event, filePath: unknown, bytes: unknown) => {
    const file = openedFile(filePath)
    if (!(bytes instanceof Uint8Array)) throw new Error('Nothing to save.')
    try {
      if ((await stat(file)).mtimeMs !== openedFiles.get(file)) {
        throw new Error(
          'Another app changed this file after Minerva opened it. Click another song and back to see its ' +
            'current tags, or use Save As to keep your edits in a new file.',
        )
      }
      await writeSafely(file, bytes)
      openedFiles.set(file, (await stat(file)).mtimeMs)
    } catch (error) {
      throw plainError(error)
    }
  })

  // Save dialog starting at the original path. Original is untouched.
  // Returns the new name + path, or null if cancelled
  ipcMain.handle('files:save-as', async (event, fromPath: unknown, bytes: unknown) => {
    const file = openedFile(fromPath)
    if (!(bytes instanceof Uint8Array)) throw new Error('Nothing to save.')
    const win = BrowserWindow.fromWebContents(event.sender)!
    const extension = path.extname(file).slice(1)
    const chosen = await dialog.showSaveDialog(win, {
      defaultPath: file,
      filters: extension ? [{ name: extension.toUpperCase(), extensions: [extension] }] : [],
    })
    if (chosen.canceled || !chosen.filePath) return null
    try {
      await writeFile(chosen.filePath, bytes)
      openedFiles.set(chosen.filePath, (await stat(chosen.filePath)).mtimeMs)
    } catch (error) {
      throw plainError(error)
    }
    return { name: path.basename(chosen.filePath), path: chosen.filePath }
  })

  // Renames in place, keeping the extension. Never overwrites another file.
  // Returns the new name + path
  ipcMain.handle('files:rename', async (_event, filePath: unknown, newBase: unknown) => {
    const file = openedFile(filePath)
    const base = typeof newBase === 'string' ? newBase.trim() : ''
    if (base === '') throw new Error('The name is empty.')
    if (/[\\/:*?"<>|]/.test(base)) throw new Error('A file name can\'t have any of these: / \\ : * ? " < > |')
    if (base.startsWith('.')) throw new Error("A file name can't start with a dot (that hides the file).")

    const newName = base + path.extname(file)
    const newPath = path.join(path.dirname(file), newName)
    if (newPath === file) return { name: newName, path: newPath }
    try {
      // Same inode = case-only rename on a case-insensitive disk, allowed
      const there = await stat(newPath).catch(() => null)
      if (there && there.ino !== (await stat(file)).ino) {
        throw new Error(`There's already a file called ${newName} in this folder.`)
      }
      await rename(file, newPath)
    } catch (error) {
      throw plainError(error)
    }
    openedFiles.set(newPath, openedFiles.get(file)!)
    openedFiles.delete(file)
    return { name: newName, path: newPath }
  })
}
