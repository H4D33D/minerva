// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Suggestions while typing: values already used in other songs.
// Built from the tags of every song Minerva reads, and saved to
// suggestions.json so they carry over between launches.

import type { Field } from './tags'

// Field -> pool. Artist, album artist and composer share one pool of names
export const SUGGEST_POOLS: Record<string, string> = {
  artist: 'people',
  albumArtist: 'people',
  composer: 'people',
  album: 'album',
  genre: 'genre',
}

export type Suggestions = Record<string, string[]> // pool -> values

const MAX_PER_POOL = 5000
const MAX_SHOWN = 6

// Adds the fields' values to their pools. Returns the same object if nothing is new
export function addValues(suggestions: Suggestions, fields: Field[]): Suggestions {
  let next = suggestions
  for (const field of fields) {
    const pool = SUGGEST_POOLS[field.key]
    if (!pool) continue
    for (const raw of field.values) {
      const value = raw.trim()
      const known = next[pool] ?? []
      if (!value || known.some((item) => item.toLowerCase() === value.toLowerCase())) continue
      next = { ...next, [pool]: [...known, value].slice(-MAX_PER_POOL) }
    }
  }
  return next
}

// Values containing the text (starts-with first), excluding an exact match
export function matches(options: string[], text: string): string[] {
  const query = text.trim().toLowerCase()
  if (!query) return []
  const found = options.filter((option) => {
    const lower = option.toLowerCase()
    return lower !== query && lower.includes(query)
  })
  const starts = found.filter((option) => option.toLowerCase().startsWith(query))
  const rest = found.filter((option) => !option.toLowerCase().startsWith(query))
  const byName = (a: string, b: string) => a.localeCompare(b, undefined, { sensitivity: 'base' })
  return [...starts.sort(byName), ...rest.sort(byName)].slice(0, MAX_SHOWN)
}
