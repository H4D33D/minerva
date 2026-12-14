// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Renderer entry point.
//
//   App.tsx         app state + actions (songs, open, save, rename...)
//   components/     TopBar, SongList, TagEditor, StartPage, menus, dialogs, icons
//   song.ts         Song type
//   tags.ts         read/write tags with taglib-wasm
//   fields.ts       default fields + order
//   renameAll.ts    "Artist - Title" file names
//   songList.ts     Make Song List
//   bridge.ts       window.minerva types
//   utils.ts        shared helpers/hooks
//   index.css       all styles

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
