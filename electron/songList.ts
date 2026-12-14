// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Make Song List, main process side: pick the folder, save the text.
// The renderer reads the tags and builds the text (src/songList.ts).

import { BrowserWindow, dialog, ipcMain } from 'electron'
import { writeFile } from 'node:fs/promises'
import path from 'node:path'
import { listFolder, plainError } from './files.js'

export function registerSongListHandlers() {
  // Folder + its songs (null if cancelled)
  ipcMain.handle('song-list:choose-folder', async (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)!
    const chosen = await dialog.showOpenDialog(win, {
      title: 'Choose a folder to make a song list of',
      properties: ['openDirectory'],
    })
    if (chosen.canceled || !chosen.filePaths[0]) return null
    const folder = chosen.filePaths[0]
    return { folder, files: await listFolder(folder) }
  })

  // Save dialog defaults to <folder>/Song List.txt.
  // Returns the file name (null if cancelled)
  ipcMain.handle('song-list:save', async (event, folder: unknown, text: unknown) => {
    if (typeof folder !== 'string' || typeof text !== 'string') throw new Error('Nothing to save.')
    const win = BrowserWindow.fromWebContents(event.sender)!
    const chosen = await dialog.showSaveDialog(win, {
      defaultPath: path.join(folder, 'Song List.txt'),
      filters: [{ name: 'Text', extensions: ['txt'] }],
    })
    if (chosen.canceled || !chosen.filePath) return null
    try {
      await writeFile(chosen.filePath, text, 'utf8')
    } catch (error) {
      throw plainError(error)
    }
    return path.basename(chosen.filePath)
  })
}
