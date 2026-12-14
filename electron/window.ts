// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// The window, the macOS menu bar, and the window buttons / Edit
// commands used by the custom top bar on Windows and Linux.

import { BrowserWindow, dialog, ipcMain, Menu } from 'electron'
import type { MenuItemConstructorOptions } from 'electron'
import path from 'node:path'

const isMac = process.platform === 'darwin'

// ---------- Window ----------

export function createWindow(url: string) {
  const win = new BrowserWindow({
    width: 1200,
    height: 780,
    minWidth: 820,
    minHeight: 520,
    title: 'Minerva',
    backgroundColor: '#000000',
    // Custom top bar. macOS keeps its traffic lights, lined up with the
    // title; Windows/Linux use the app's own buttons
    titleBarStyle: 'hidden',
    ...(isMac ? { trafficLightPosition: { x: 16, y: 17 } } : {}),
    webPreferences: {
      preload: path.join(import.meta.dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  // macOS hides the traffic lights in full screen, so the top bar drops
  // the space it keeps for them
  win.on('enter-full-screen', () => win.webContents.send('window:full-screen', true))
  win.on('leave-full-screen', () => win.webContents.send('window:full-screen', false))

  // No new windows, no navigating away
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (event) => event.preventDefault())

  // The renderer blocks unload when there are unsaved edits; ask here
  win.webContents.on('will-prevent-unload', (event) => {
    const choice = dialog.showMessageBoxSync(win, {
      type: 'question',
      buttons: ['Close Without Saving', 'Cancel'],
      defaultId: 1,
      cancelId: 1,
      message: 'Some files have changes that aren’t saved.',
      detail: 'Close anyway and lose them?',
    })
    if (choice === 0) event.preventDefault() // preventDefault here = close anyway
  })

  win.loadURL(url)
}

// ---------- macOS menu bar ----------
// Built from the same menu list the renderer draws on Windows/Linux.
// Clicks send the item id back to the renderer (menu:invoke).

type NativeMenuItem = { id?: string; label?: string; shortcut?: string; enabled?: boolean; separator?: boolean }
type NativeMenu = { label: string; items: NativeMenuItem[] }

function buildMacMenu(win: BrowserWindow, menus: NativeMenu[]) {
  const toItems = (items: NativeMenuItem[]): MenuItemConstructorOptions[] =>
    items.map((item) =>
      item.separator
        ? { type: 'separator' }
        : {
            label: item.label,
            accelerator: item.shortcut,
            // Shown only; the renderer handles the keys on every platform
            registerAccelerator: false,
            enabled: item.enabled !== false,
            click: () => item.id && win.webContents.send('menu:invoke', item.id),
          },
    )

  // App menu first, native Edit menu, Window right before Help
  const template: MenuItemConstructorOptions[] = [{ role: 'appMenu' }]
  for (const menu of menus) {
    if (menu.label === 'Help') template.push({ role: 'windowMenu' })
    if (menu.label === 'Edit') template.push({ role: 'editMenu' })
    else template.push({ label: menu.label, submenu: toItems(menu.items) })
  }
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

// ---------- Handlers ----------

const EDIT_COMMANDS = ['undo', 'redo', 'cut', 'copy', 'paste', 'selectAll'] as const
type EditCommand = (typeof EDIT_COMMANDS)[number]

export function registerWindowHandlers() {
  // Windows/Linux: menus are drawn in the top bar instead
  if (!isMac) Menu.setApplicationMenu(null)

  ipcMain.on('menu:set', (event, menus: unknown) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (isMac && win && Array.isArray(menus)) buildMacMenu(win, menus as NativeMenu[])
  })

  // Edit menu actions on Windows/Linux, run on the focused input
  ipcMain.on('edit:command', (event, command: unknown) => {
    if (EDIT_COMMANDS.includes(command as EditCommand)) event.sender[command as EditCommand]()
  })

  // Window buttons (Windows/Linux)
  ipcMain.on('window:minimize', (event) => BrowserWindow.fromWebContents(event.sender)?.minimize())
  ipcMain.on('window:close', (event) => BrowserWindow.fromWebContents(event.sender)?.close())
  ipcMain.on('window:toggle-maximize', (event) => {
    const win = BrowserWindow.fromWebContents(event.sender)
    if (win?.isMaximized()) win.unmaximize()
    else win?.maximize()
  })
}
