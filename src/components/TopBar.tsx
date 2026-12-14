// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Top bar: title (opens About), menus (Windows/Linux), status message,
// Revert / Clear / Save, Open, window buttons (Windows/Linux).
// Empty space drags the window.

import { useEffect, useState } from 'react'
import { bridge, type OpenKind } from '../bridge'
import type { Song } from '../song'
import { isMac } from '../utils'
import { CloseIcon, MaximizeIcon, MinimizeIcon } from './Icons'
import { LogoMark } from './Logo'
import { MenuBar, type Menu } from './MenuBar'
import OpenButton from './OpenButton'

type Props = {
  menus: Menu[]
  message: string
  selected: Song | null
  busy: boolean // saving / renaming
  canClear: boolean
  showOpen: boolean
  onAbout: () => void
  onRevert: () => void
  onClear: () => void
  onSave: () => void
  onOpen: (kind: OpenKind) => void
}

export default function TopBar(props: Props) {
  const { menus, message, selected, busy, canClear, showOpen } = props

  // macOS hides the traffic lights in full screen
  const [fullScreen, setFullScreen] = useState(false)
  useEffect(() => bridge.onFullScreen(setFullScreen), [])

  return (
    <header className={`top-bar${isMac && !fullScreen ? ' is-mac' : ''}`}>
      <div className="top-bar-left">
        {/* Logo mark as the M */}
        <button className="app-title" aria-label="About Minerva" title="About Minerva" onClick={props.onAbout}>
          <LogoMark className="title-mark" />
          INERVA
        </button>
        {/* macOS uses the system menu bar */}
        {!isMac && <MenuBar menus={menus} />}
      </div>

      <div className="top-bar-right">
        {message && <span className="top-message">{message}</span>}
        {selected?.tags && (
          <>
            <button className="text-button" onClick={props.onRevert} disabled={!selected.changed || busy}>
              Revert
            </button>
            <button className="text-button" onClick={props.onClear} disabled={!canClear || busy}>
              Clear
            </button>
            <button className="text-button primary" onClick={props.onSave} disabled={!selected.changed || busy}>
              {busy ? 'Saving…' : 'Save'}
            </button>
          </>
        )}
        {showOpen && <OpenButton onOpen={props.onOpen} />}
        {/* Window buttons (Windows/Linux), in macOS traffic light colors */}
        {!isMac && (
          <>
            <span className="top-bar-gap" />
            <button className="round-button window-button is-minimize" title="Minimize" onClick={bridge.window.minimize}>
              <MinimizeIcon />
            </button>
            <button className="round-button window-button is-maximize" title="Maximize" onClick={bridge.window.toggleMaximize}>
              <MaximizeIcon />
            </button>
            <button className="round-button window-button is-close" title="Close" onClick={bridge.window.close}>
              <CloseIcon />
            </button>
          </>
        )}
      </div>
    </header>
  )
}
