// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Top bar Open button: drop-down with File/s… and Folder…

import { useRef, useState } from 'react'
import type { OpenKind } from '../bridge'
import { useClickOutside } from '../utils'
import { ChevronDownIcon } from './Icons'

export default function OpenButton({ onOpen }: { onOpen: (kind: OpenKind) => void }) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLDivElement>(null)
  useClickOutside(anchor, open, () => setOpen(false))

  function choose(kind: OpenKind) {
    setOpen(false)
    onOpen(kind)
  }

  return (
    <div className="open-anchor" ref={anchor}>
      {/* Arrow flips while open */}
      <button className={`text-button drop-button${open ? ' is-open' : ''}`} onClick={() => setOpen(!open)}>
        Open
        <ChevronDownIcon size={12} />
      </button>
      {open && (
        <div className="menu-dropdown open-choices" role="menu">
          <button className="menu-item" role="menuitem" onClick={() => choose('files')}>
            File/s…
          </button>
          <button className="menu-item" role="menuitem" onClick={() => choose('folder')}>
            Folder…
          </button>
        </div>
      )}
    </div>
  )
}
