// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// File > Make Song List: writes a .txt of every song in a folder, one per line:
//   Artist - Title - Album - Year - Genre - Created
// Values come straight from the tags (missing = blank). Created = file
// creation date. Unreadable files are listed at the end.

import { bridge } from './bridge'
import { readTags, type Field } from './tags'

const COLUMNS = 'Artist - Title - Album - Year - Genre - Created'

// Values joined, e.g. two artists -> "A, B"
function value(fields: Field[], key: string): string {
  return fields.find((field) => field.key === key)?.values.join(', ') ?? ''
}

// ms timestamp -> "2026-03-14" (local time), '' if 0
function day(time: number): string {
  if (!time) return ''
  const date = new Date(time)
  const two = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`
}

// Returns the top bar message when done, or null if cancelled
export async function makeSongList(progress: (text: string) => void): Promise<string | null> {
  const chosen = await bridge.chooseListFolder()
  if (!chosen) return null
  const { folder, files } = chosen
  if (files.length === 0) return 'No music files found there'

  const lines: string[] = []
  const unread: string[] = []
  for (const [i, file] of files.entries()) {
    progress(`Reading songs… ${i + 1} of ${files.length}`)
    try {
      const { fields } = await readTags(await bridge.readFile(file.path))
      const columns = ['artist', 'title', 'album', 'date', 'genre'].map((key) => value(fields, key))
      lines.push([...columns, day(file.created)].join(' - '))
    } catch {
      unread.push(file.folder ? `${file.folder}/${file.name}` : file.name)
    }
  }

  // Sort by artist, then title (numeric aware)
  lines.sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))

  let text = `${COLUMNS}\n\n${lines.join('\n')}\n`
  if (unread.length > 0) {
    text += `\nCouldn't read these (not music files, or damaged):\n${unread.join('\n')}\n`
  }

  progress('')
  const saved = await bridge.saveSongList(folder, text)
  return saved ? `Saved ${saved} (${lines.length} songs)` : null
}
