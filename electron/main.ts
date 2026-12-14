// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Main process entry point.
// Blocks all network access, serves dist/ over app://, registers the
// IPC handlers and opens the window.
//
//   files.ts     list / read / save / rename songs
//   settings.ts  music folder + sort (settings.json)
//   songList.ts  Make Song List
//   window.ts    window, macOS menu bar, window buttons

import { app, BrowserWindow, net, protocol, session } from 'electron'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { registerFileHandlers } from './files.js'
import { registerSettingsHandlers } from './settings.js'
import { registerSongListHandlers } from './songList.js'
import { createWindow, registerWindowHandlers } from './window.js'

// ---------- Constants ----------

// Set by scripts/dev.mjs on `npm start`, otherwise load the build from dist/
const DEV_SERVER_URL = process.env.VITE_DEV_SERVER_URL

// app:// instead of file:// because taglib-wasm loads its .wasm with fetch()
const APP_SCHEME = 'app'
const DIST = path.join(import.meta.dirname, '../dist')
const START_URL = DEV_SERVER_URL ?? `${APP_SCHEME}://minerva/index.html`

// ---------- Before ready ----------
// Both of these have to run before app.whenReady()

protocol.registerSchemesAsPrivileged([
  { scheme: APP_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true } },
])

// Spell checker off: on Windows/Linux it downloads dictionaries at startup
app.on('session-created', (created) => {
  created.setSpellCheckerEnabled(false)
  created.setSpellCheckerLanguages([])
})

// ---------- Ready ----------

app.whenReady().then(() => {
  // Serve files from dist/ only
  protocol.handle(APP_SCHEME, (request) => {
    const wanted = decodeURIComponent(new URL(request.url).pathname)
    const file = path.resolve(DIST, `.${wanted}`)
    const inside = path.relative(DIST, file)
    if (!inside || inside.startsWith('..') || path.isAbsolute(inside)) {
      return new Response('Not found', { status: 404 })
    }
    return net.fetch(pathToFileURL(file).toString())
  })

  // Cancel every web request (except the local Vite server in dev)
  const devHost = DEV_SERVER_URL ? new URL(DEV_SERVER_URL).host : null
  session.defaultSession.webRequest.onBeforeRequest((details, callback) => {
    const url = new URL(details.url)
    const isWeb = ['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol)
    callback({ cancel: isWeb && url.host !== devHost })
  })

  registerFileHandlers()
  registerSettingsHandlers()
  registerSongListHandlers()
  registerWindowHandlers()

  createWindow(START_URL)

  // macOS: reopen the window from the Dock
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow(START_URL)
  })
})

app.on('window-all-closed', () => app.quit())
