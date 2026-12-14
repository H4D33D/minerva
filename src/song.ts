// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// A song in the list.
// bytes/tags are only loaded while the song is selected (or has unsaved
// edits), so big folders stay light. tags = what's in the file,
// fields/pictures = what's on screen, written on Save.

import type { Picture } from 'taglib-wasm'
import type { ListedFile } from './bridge'
import { withDefaults } from './fields'
import type { Field, Tags } from './tags'

export type Song = {
  id: number
  file: ListedFile
  bytes: Uint8Array | null // null = not loaded
  tags: Tags | null // null = not loaded or unreadable
  error?: string // read error
  fields: Field[]
  pictures: Picture[]
  changed: boolean // unsaved edits
}

let nextId = 1

export function newSong(file: ListedFile): Song {
  return { id: nextId++, file, bytes: null, tags: null, fields: [], pictures: [], changed: false }
}

// Drops the loaded data
export function unread(song: Song): Song {
  return { ...song, bytes: null, tags: null, error: undefined, fields: [], pictures: [], changed: false }
}

// State after a read or save: fields reset to what's in the file
export function loaded(bytes: Uint8Array, tags: Tags): Partial<Song> {
  return { bytes, tags, fields: withDefaults(tags.fields), pictures: tags.pictures, changed: false }
}
