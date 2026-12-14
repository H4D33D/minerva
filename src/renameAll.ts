// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// "Artist - Title" file names, from the song's own tags.
// Used by the rename box button and File > Rename All. Songs missing
// either tag are skipped, existing files are never overwritten.

import { bridge, type ListedFile } from './bridge'
import { readTags, type Field } from './tags'
import { songCount } from './utils'

type Placed = { name: string; path: string }

// Not allowed in file names on Windows/macOS
const NOT_ALLOWED = /[\\/:*?"<>|]/g

// Values joined, e.g. two artists -> "A, B"
function value(fields: Field[], key: string): string {
  const values = fields.find((field) => field.key === key)?.values ?? []
  return values.map((v) => v.trim()).filter(Boolean).join(', ')
}

// "Artist - Title" as a file name (no extension), or null without both.
// Illegal characters -> "-" (AC/DC -> AC-DC), whitespace collapsed,
// leading dots removed (they'd hide the file)
export function nameFromTags(fields: Field[]): string | null {
  const artist = value(fields, 'artist')
  const title = value(fields, 'title')
  if (!artist || !title) return null
  const name = `${artist} - ${title}`.replace(NOT_ALLOWED, '-').replace(/\s+/g, ' ').replace(/^\.+/, '').trim()
  return name || null
}

// "01 Song.mp3" -> "01 Song"
function baseName(name: string): string {
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(0, dot) : name
}

// Renames every file to "Artist - Title" using the tags in the file.
// Returns old path -> new name/path, plus a summary for the top bar
export async function renameAll(
  files: ListedFile[],
  progress: (text: string) => void,
): Promise<{ renamed: Map<string, Placed>; summary: string }> {
  const renamed = new Map<string, Placed>()
  let noTags = 0 // missing Artist or Title
  let taken = 0 // another file already has that name
  let failed = 0 // couldn't be read or renamed

  for (const [i, file] of files.entries()) {
    progress(`Renaming… ${i + 1} of ${files.length}`)
    let name: string | null
    try {
      name = nameFromTags((await readTags(await bridge.readFile(file.path))).fields)
    } catch {
      failed++
      continue
    }
    if (!name) {
      noTags++
      continue
    }
    if (name === baseName(file.name)) continue // already named
    try {
      renamed.set(file.path, await bridge.renameFile(file.path, name))
    } catch (error) {
      if (String(error).includes("There's already a file")) taken++
      else failed++
    }
  }

  const parts = [`Renamed ${songCount(renamed.size)}`]
  if (noTags) parts.push(`${noTags} skipped, no Artist or Title`)
  if (taken) parts.push(`${taken} skipped, name already taken`)
  if (failed) parts.push(`${failed} couldn't be read or renamed`)
  return { renamed, summary: parts.join(' · ') }
}
