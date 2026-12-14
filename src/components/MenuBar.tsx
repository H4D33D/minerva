// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// File / Edit / Help menus.
// MenuBar: drawn in the top bar on Windows/Linux. Hovering another menu
// while one is open switches to it.
// useMacMenu: sends the same menus to the macOS menu bar.

import { useEffect, useRef, useState } from 'react'
import type React from 'react'
import { bridge } from '../bridge'
import { isMac, useClickOutside, useEscape } from '../utils'

export type MenuItem = {
  label: string
  shortcut?: string // shown on the right, e.g. "Ctrl+S"
  action?: () => void // no action = disabled
}

export type Menu = {
  label: string
  items: (MenuItem | 'separator')[]
}

// Keeps focus in the current input, so Edit > Paste knows where to paste
const keepFocus = (event: React.MouseEvent) => event.preventDefault()

// ---------- Windows / Linux ----------

export function MenuBar({ menus }: { menus: Menu[] }) {
  const [open, setOpen] = useState<string | null>(null) // label of the open menu
  const bar = useRef<HTMLDivElement>(null)
  useClickOutside(bar, open !== null, () => setOpen(null))
  useEscape(open !== null, () => setOpen(null))

  return (
    <div className="menu-bar" ref={bar}>
      {menus.map((menu) => (
        <div key={menu.label} className="menu">
          <button
            className={`menu-title${open === menu.label ? ' is-open' : ''}`}
            onMouseDown={keepFocus}
            onClick={() => setOpen(open === menu.label ? null : menu.label)}
            onMouseEnter={() => open && setOpen(menu.label)}
          >
            {menu.label}
          </button>

          {open === menu.label && (
            <div className="menu-dropdown" role="menu">
              {menu.items.map((item, index) =>
                item === 'separator' ? (
                  <div key={index} className="menu-separator" />
                ) : (
                  <button
                    key={index}
                    className="menu-item"
                    role="menuitem"
                    onMouseDown={keepFocus}
                    disabled={!item.action}
                    onClick={() => {
                      setOpen(null)
                      item.action?.()
                    }}
                  >
                    <span className="menu-label">{item.label}</span>
                    {item.shortcut && <span className="menu-shortcut">{item.shortcut}</span>}
                  </button>
                ),
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

// ---------- macOS ----------
// Items get ids ("menu:item"). Menus are re-sent when they change; a click
// in the macOS menu comes back as an id and runs the action.

export function useMacMenu(menus: Menu[]) {
  const actions = useRef(new Map<string, () => void>())
  const lastSent = useRef('')

  // Runs after every render, only sends if something changed
  useEffect(() => {
    if (!isMac) return
    actions.current.clear()
    const native = menus.map((menu, m) => ({
      label: menu.label,
      items: menu.items.map((item, i) => {
        if (item === 'separator') return { separator: true }
        const id = `${m}:${i}`
        if (item.action) actions.current.set(id, item.action)
        return {
          id,
          label: item.label,
          shortcut: item.shortcut?.replace('⇧', 'Shift+').replace('⌘', 'CmdOrCtrl+'),
          enabled: !!item.action,
        }
      }),
    }))
    const json = JSON.stringify(native)
    if (json !== lastSent.current) {
      lastSent.current = json
      bridge.setMenu(native)
    }
  })

  // Run the action for a clicked item
  useEffect(() => {
    if (!isMac) return
    return bridge.onMenuAction((id) => actions.current.get(id)?.())
  }, [])
}
