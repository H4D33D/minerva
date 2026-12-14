// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Dialog: centered box over a dark backdrop. Escape or clicking
// outside closes it. ConfirmDialog: icon, title, text, Cancel / confirm.

import type { ReactNode } from 'react'
import { useEscape } from '../utils'

export function Dialog({ label, onClose, children }: { label: string; onClose: () => void; children: ReactNode }) {
  useEscape(true, onClose)
  return (
    <div className="dialog-backdrop" onClick={onClose}>
      <div className="dialog" role="dialog" aria-label={label} onClick={(event) => event.stopPropagation()}>
        {children}
      </div>
    </div>
  )
}

type ConfirmProps = {
  icon: ReactNode
  title: string
  text: string // "\n\n" for a new paragraph
  confirmLabel: string
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({ icon, title, text, confirmLabel, onConfirm, onCancel }: ConfirmProps) {
  return (
    <Dialog label={title} onClose={onCancel}>
      <div className="dialog-icon">{icon}</div>
      <h2>{title}</h2>
      <p className="muted">{text}</p>
      <div className="dialog-buttons">
        <button className="text-button" onClick={onCancel} autoFocus>
          Cancel
        </button>
        <button className="text-button accent" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </Dialog>
  )
}
