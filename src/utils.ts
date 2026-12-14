// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Shared helpers and hooks

import { useEffect, type RefObject } from 'react'
import { bridge } from './bridge'

// ---------- Text ----------

export const isMac = bridge.platform === 'darwin'

// "⌘S" / "⇧⌘S" on macOS, "Ctrl+S" / "Ctrl+Shift+S" elsewhere
export function shortcut(key: string, shift = false): string {
  return isMac ? `${shift ? '⇧' : ''}⌘${key}` : `Ctrl+${shift ? 'Shift+' : ''}${key}`
}

// Error message without Electron's "Error invoking remote method ...: Error: " prefix
export function errorText(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  return message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '')
}

// "/Users/me/Music" -> "Music"
export function folderName(place: string): string {
  return place.split(/[\\/]/).filter(Boolean).pop() ?? place
}

// "1 song", "1,200 songs"
export function songCount(count: number): string {
  return `${count.toLocaleString()} ${count === 1 ? 'song' : 'songs'}`
}

// ---------- Hooks ----------

// Calls onOutside on a click outside ref (used to close drop-downs)
export function useClickOutside(ref: RefObject<HTMLElement | null>, active: boolean, onOutside: () => void) {
  useEffect(() => {
    if (!active) return
    const onPointerDown = (event: PointerEvent) => {
      if (!ref.current?.contains(event.target as Node)) onOutside()
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [active])
}

export function useEscape(active: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!active) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onEscape()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [active, onEscape])
}
