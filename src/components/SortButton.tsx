// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Sort arrow on the right end of the search box.
// Sorts by file data only (name, folder, dates), so it's instant.

import { useRef, useState } from 'react'
import type { ListedFile } from '../bridge'
import { useClickOutside } from '../utils'
import { ChevronDownIcon } from './Icons'

export type SortBy = 'folder' | 'name' | 'created' | 'modified'

const SORTS: { by: SortBy; label: string }[] = [
  { by: 'folder', label: 'Folder' }, // listing order
  { by: 'name', label: 'Name' }, // A-Z
  { by: 'created', label: 'Date Created' }, // newest first
  { by: 'modified', label: 'Date Modified' }, // newest first
]

// Returns a sorted copy
export function sortFiles<T extends { file: ListedFile }>(items: T[], by: SortBy): T[] {
  if (by === 'folder') return items
  if (by === 'name') {
    return [...items].sort((a, b) =>
      a.file.name.localeCompare(b.file.name, undefined, { numeric: true, sensitivity: 'base' }),
    )
  }
  // Newest first, unknown dates (0) last
  return [...items].sort((a, b) => b.file[by] - a.file[by])
}

export default function SortButton({ by, onSort }: { by: SortBy; onSort: (by: SortBy) => void }) {
  const [open, setOpen] = useState(false)
  const anchor = useRef<HTMLDivElement>(null)
  useClickOutside(anchor, open, () => setOpen(false))

  const label = SORTS.find((sort) => sort.by === by)!.label

  return (
    <div className="sort-anchor" ref={anchor}>
      <button className="sort-button" title={`Sort: ${label}`} aria-label={`Sort: ${label}`} onClick={() => setOpen(!open)}>
        <ChevronDownIcon size={14} />
      </button>
      {open && (
        <div className="menu-dropdown sort-choices" role="menu">
          {SORTS.map((sort) => (
            <button
              key={sort.by}
              // Current sort is purple
              className={`menu-item${sort.by === by ? ' is-current' : ''}`}
              role="menuitem"
              onClick={() => {
                setOpen(false)
                onSort(sort.by)
              }}
            >
              {sort.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
