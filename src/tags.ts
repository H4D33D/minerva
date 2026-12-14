// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Reads and writes tags with taglib-wasm (TagLib compiled to WebAssembly).
// Supports MP3, WAV, FLAC, M4A, OGG, Opus, AIFF and more. Shows exactly
// what's in the file, nothing is filled in.

import { TagLib, type Picture, type PropertyMap } from 'taglib-wasm'
import wasmUrl from 'taglib-web.wasm?url'

// One tag, e.g. { key: 'artist', values: ['Daft Punk'] }. Can hold several values
export type Field = { key: string; values: string[] }

// Audio properties, read-only
export type AudioInfo = {
  seconds: number
  bitrate: number // kb/s
  sampleRate: number // Hz
  channels: number
  codec: string
}

export type Tags = {
  format: string // taglib's name: 'MP3', 'MP4' (m4a), 'FLAC', 'OGG', 'ASF' (wma)...
  info: AudioInfo | null
  fields: Field[]
  pictures: Picture[] // cover art, first one is shown
}

// Formats taglib-wasm can write cover art to. Others (WAV, AIFF, Opus,
// WMA...) keep their existing pictures untouched
const PICTURE_FORMATS = ['MP3', 'MP4', 'FLAC', 'OGG']

export function canHoldPictures(format: string): boolean {
  return PICTURE_FORMATS.includes(format)
}

// taglib's format name -> the usual name
export function formatName(format: string): string {
  return { MP4: 'M4A', ASF: 'WMA', WV: 'WavPack' }[format] ?? format
}

// ---------- Track / disc numbers ----------
// FLAC/OGG/Opus store number and total separately. MP3, M4A, WAV, AIFF
// store them as one "3/12" value, which is where players look. So "3/12"
// is split into two boxes on read and joined back on write.
const SEPARATE_TOTALS = ['FLAC', 'OGG', 'OPUS']

const PAIRS = [
  { number: 'trackNumber', total: 'totalTracks' },
  { number: 'discNumber', total: 'totalDiscs' },
]

// "3/12" -> number 3, total 12 (unless the file already has a total)
function splitPairs(map: PropertyMap): PropertyMap {
  const result = { ...map }
  for (const { number, total } of PAIRS) {
    const [first] = result[number] ?? []
    if (first?.includes('/') && !result[total]?.length) {
      const [n, t] = first.split('/')
      result[number] = [n.trim()]
      result[total] = [t.trim()]
    }
  }
  return result
}

// number + total -> "3/12" for formats that combine them
// (a total without a number stays separate)
function joinPairs(map: PropertyMap, format: string): PropertyMap {
  if (SEPARATE_TOTALS.includes(format)) return map
  const result = { ...map }
  for (const { number, total } of PAIRS) {
    const n = result[number]?.[0]
    const t = result[total]?.[0]
    if (n && t) {
      result[number] = [`${n}/${t}`]
      delete result[total]
    }
  }
  return result
}

// Initialized once on first use
let engine: Promise<TagLib> | null = null

function getEngine(): Promise<TagLib> {
  engine ??= TagLib.initialize({ wasmUrl, forceWasmType: 'emscripten' })
  return engine
}

// Opens a copy of the bytes (taglib may keep the buffer).
// Replaces taglib's error with a readable one
async function openFile(bytes: Uint8Array) {
  const taglib = await getEngine()
  try {
    return await taglib.open(bytes.slice())
  } catch {
    throw new Error("This isn't a music file Minerva can read, or it's damaged.")
  }
}

export async function readTags(bytes: Uint8Array): Promise<Tags> {
  const file = await openFile(bytes)
  try {
    const fields = Object.entries(splitPairs(file.properties()))
      .filter((entry): entry is [string, string[]] => Array.isArray(entry[1]))
      .map(([key, values]) => ({ key, values: [...values] }))
    // Lyrics aren't in properties(), taglib keeps them separate
    const lyrics = file.getLyrics().map((entry) => entry.text).filter((text) => text !== '')
    if (lyrics.length > 0) fields.push({ key: 'lyrics', values: lyrics })

    const sound = file.audioProperties()
    return {
      format: file.getFormat(),
      info: sound
        ? {
            seconds: sound.duration,
            bitrate: sound.bitrate,
            sampleRate: sound.sampleRate,
            channels: sound.channels,
            codec: sound.codec,
          }
        : null,
      fields,
      pictures: canHoldPictures(file.getFormat()) ? file.getPictures() : [],
    }
  } finally {
    file.dispose() // free wasm memory
  }
}

// Returns new bytes with these fields as the file's full tag set: missing
// fields get removed, empty values dropped
export async function writeTags(
  bytes: Uint8Array,
  fields: Field[],
  pictures: Picture[],
): Promise<Uint8Array> {
  const file = await openFile(bytes)
  try {
    const map: PropertyMap = {}
    for (const field of fields) {
      const values = field.values.filter((value) => value.trim() !== '')
      if (values.length > 0) map[field.key] = values
    }
    // Lyrics go through setLyrics, not setProperties
    const lyrics = map.lyrics ?? []
    delete map.lyrics
    file.setProperties(joinPairs(map, file.getFormat()))
    file.setLyrics(lyrics.map((text) => ({ text })))
    if (canHoldPictures(file.getFormat())) file.setPictures(pictures)
    if (!file.save()) throw new Error('The tag library could not save this file.')
    return file.getFileBuffer()
  } finally {
    file.dispose()
  }
}
