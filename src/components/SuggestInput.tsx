// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Text input with a suggestion drop-down under it.
// Arrow keys move through the list, Enter or click picks, Escape closes.

import { useState } from 'react'
import { matches } from '../suggestions'

type Props = {
  value: string
  options: string[]
  onChange: (value: string) => void
}

export default function SuggestInput({ value, options, onChange }: Props) {
  const [open, setOpen] = useState(false) // only opens after typing
  const [active, setActive] = useState(0) // highlighted row
  const shown = open ? matches(options, value) : []

  function pick(option: string) {
    onChange(option)
    setOpen(false)
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (shown.length === 0) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActive((active + step + shown.length) % shown.length)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      pick(shown[active])
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="suggest">
      <input
        value={value}
        onChange={(event) => {
          onChange(event.target.value)
          setOpen(true)
          setActive(0)
        }}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
      />
      {shown.length > 0 && (
        <div className="menu-dropdown suggestions" role="listbox">
          {shown.map((option, i) => (
            <button
              key={option}
              className={`menu-item${i === active ? ' is-active' : ''}`}
              role="option"
              // mousedown + preventDefault so the input keeps focus (no blur first)
              onMouseDown={(event) => {
                event.preventDefault()
                pick(option)
              }}
              onMouseEnter={() => setActive(i)}
            >
              {option}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
