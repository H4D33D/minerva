// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Default fields and their order.
// taglib normalizes common fields across formats (MP3 TPE1 and FLAC
// ARTIST are both 'artist'). Unknown fields keep the file's own key.

import type { Field } from './tags'

// Always shown, in this order, even if the file doesn't have them
// (empty boxes aren't saved)
export const DEFAULT_FIELDS: { key: string; label: string }[] = [
  { key: 'title', label: 'Title' },
  { key: 'artist', label: 'Artist' },
  { key: 'album', label: 'Album name' },
  { key: 'genre', label: 'Genre' },
  { key: 'trackNumber', label: 'Track number' },
  { key: 'totalTracks', label: 'Track count' },
  { key: 'discNumber', label: 'Disc number' },
  { key: 'totalDiscs', label: 'Disc total' },
  { key: 'lyrics', label: 'Lyrics' },
  { key: 'comment', label: 'Comment' },
  { key: 'albumArtist', label: 'Album artist' },
  { key: 'composer', label: 'Composer' },
  { key: 'date', label: 'Year' },
]

export function isDefaultField(key: string): boolean {
  return DEFAULT_FIELDS.some((field) => field.key === key)
}

// Shown as a textarea
const LONG_FIELDS = ['lyrics', 'comment']

export function isLongField(field: Field): boolean {
  return LONG_FIELDS.includes(field.key) || field.values.some((value) => value.includes('\n'))
}

// Default label, else camelCase split into words ('encodedBy' -> 'Encoded by'),
// else the raw key ('ENCODER')
export function fieldLabel(key: string): string {
  const known = DEFAULT_FIELDS.find((field) => field.key === key)
  if (known) return known.label
  if (/^[a-z][a-zA-Z0-9]*$/.test(key)) {
    const words = key.replace(/([A-Z])/g, ' $1').toLowerCase()
    return words.charAt(0).toUpperCase() + words.slice(1)
  }
  return key
}

// Default fields first (empty if missing), then the file's other fields in file order
export function withDefaults(fileFields: Field[]): Field[] {
  const defaults = DEFAULT_FIELDS.map(
    ({ key }) => fileFields.find((field) => field.key === key) ?? { key, values: [''] },
  )
  const others = fileFields.filter((field) => !isDefaultField(field.key))
  return [...defaults, ...others]
}
