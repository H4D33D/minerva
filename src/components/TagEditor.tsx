// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Editor for the selected song: name (+ rename box), file info, cover
// art and tag fields. Edits go up through onChange; nothing is written
// until Save.

import { useEffect, useMemo, useRef, useState } from 'react'
import type { Picture } from 'taglib-wasm'
import type { Song } from '../song'
import { fieldLabel, isDefaultField, isLongField } from '../fields'
import { BackspaceIcon, CloseIcon, PencilIcon } from './Icons'
import { nameFromTags } from '../renameAll'
import { SUGGEST_POOLS, type Suggestions } from '../suggestions'
import SuggestInput from './SuggestInput'
import { canHoldPictures, formatName, type Field } from '../tags'

type Props = {
  song: Song
  onChange: (fields: Field[], pictures: Picture[]) => void
  // Rename box (opened by the pencil or File > Rename…)
  renaming: boolean
  onRenaming: (open: boolean) => void
  // Returns an error message, or null on success
  onRename: (newBase: string) => Promise<string | null>
  suggestions: Suggestions
}

export default function TagEditor({ song, onChange, renaming, onRenaming, onRename, suggestions }: Props) {
  const { fields, pictures, tags } = song
  const format = tags!.format

  // ---------- Field edits ----------

  function setValue(fieldIndex: number, valueIndex: number, value: string) {
    const next = fields.map((field, i) =>
      i === fieldIndex
        ? { ...field, values: field.values.map((old, j) => (j === valueIndex ? value : old)) }
        : field,
    )
    onChange(next, pictures)
  }

  // Default fields get emptied (they always show), others get removed
  function deleteField(fieldIndex: number) {
    const field = fields[fieldIndex]
    const next = isDefaultField(field.key)
      ? fields.map((item, i) => (i === fieldIndex ? { ...item, values: [''] } : item))
      : fields.filter((_, i) => i !== fieldIndex)
    onChange(next, pictures)
  }

  return (
    <div className="editor">
      <header className="editor-header">
        {renaming ? (
          <RenameBox name={song.file.name} fields={fields} onClose={() => onRenaming(false)} onRename={onRename} />
        ) : (
          <div className="file-name">
            <h1>{song.file.name}</h1>
            <button className="icon-button" title="Rename this file" onClick={() => onRenaming(true)}>
              <PencilIcon size={16} />
            </button>
          </div>
        )}
        <div className="muted">{describeFile(song)}</div>
      </header>

      <div className="editor-columns">
        <Cover
          format={format}
          pictures={pictures}
          onChange={(next) => onChange(fields, next)}
        />

        <section className="fields">
          <h3>Tags</h3>

          {fields.map((field, fieldIndex) => {
            const empty = field.values.every((value) => value.trim() === '')
            return (
              <div className="field" key={field.key}>
                <div className="field-label">{fieldLabel(field.key)}</div>
                {/* One input per value (usually one; two artists = two) */}
                {field.values.map((value, valueIndex) => (
                  <div className="value-row" key={valueIndex}>
                    {isLongField(field) ? (
                      <textarea
                        rows={6}
                        value={value}
                        onChange={(event) => setValue(fieldIndex, valueIndex, event.target.value)}
                      />
                    ) : SUGGEST_POOLS[field.key] ? (
                      <SuggestInput
                        value={value}
                        options={suggestions[SUGGEST_POOLS[field.key]] ?? []}
                        onChange={(next) => setValue(fieldIndex, valueIndex, next)}
                      />
                    ) : (
                      <input
                        value={value}
                        onChange={(event) => setValue(fieldIndex, valueIndex, event.target.value)}
                      />
                    )}
                    {/* First row only: backspace (empty) for default fields, x (delete) for others */}
                    {valueIndex === 0 ? (
                      <button
                        className={isDefaultField(field.key) ? 'icon-button' : 'round-button small'}
                        title={isDefaultField(field.key) ? 'Empty this field' : 'Delete this field'}
                        disabled={empty && isDefaultField(field.key)}
                        onClick={() => deleteField(fieldIndex)}
                      >
                        {isDefaultField(field.key) ? <BackspaceIcon size={18} /> : <CloseIcon size={12} />}
                      </button>
                    ) : (
                      <span className="round-button-space" />
                    )}
                  </div>
                ))}
              </div>
            )
          })}

          <p className="muted small">Empty boxes aren't saved.</p>
        </section>
      </div>
    </div>
  )
}

// ---------- Rename box ----------
// Replaces the name while renaming. Only the base name is editable, the
// extension stays.
function RenameBox({ name, fields, onClose, onRename }: {
  name: string
  fields: Field[] // on-screen tags, for "Artist - Title"
  onClose: () => void
  onRename: (newBase: string) => Promise<string | null>
}) {
  const dot = name.lastIndexOf('.')
  const extension = dot > 0 ? name.slice(dot) : ''
  const [draft, setDraft] = useState(dot > 0 ? name.slice(0, dot) : name)
  const [error, setError] = useState('')
  const fromTags = nameFromTags(fields) // null without both tags
  const box = useRef<HTMLInputElement>(null)

  function type(text: string) {
    setDraft(text)
    setError('')
  }

  async function rename() {
    const problem = await onRename(draft)
    if (problem) setError(problem)
    else onClose()
  }

  return (
    <div className="rename">
      <div className="file-name">
        <input
          ref={box}
          autoFocus
          value={draft}
          onFocus={(event) => event.target.select()}
          onChange={(event) => type(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void rename()
            if (event.key === 'Escape') onClose()
          }}
        />
        <span className="muted">{extension}</span>
        <button className="text-button primary" onClick={() => void rename()} disabled={draft.trim() === ''}>
          Rename
        </button>
        {/* Fill in "Artist - Title" from the tags */}
        <button
          className="text-button"
          disabled={!fromTags}
          title={fromTags ? `Fill in “${fromTags}”` : 'Needs both an Artist and a Title tag'}
          onClick={() => {
            type(fromTags!)
            box.current?.focus() // so Enter / Esc keep working
          }}
        >
          Artist - Title
        </button>
        <button className="text-button" onClick={onClose}>
          Cancel
        </button>
      </div>
      {error && <p className="rename-error">{error}</p>}
    </div>
  )
}

// ---------- Cover art ----------

// First picture with Add/Replace/Remove. Other pictures are kept as-is
function Cover({ format, pictures, onChange }: {
  format: string
  pictures: Picture[]
  onChange: (pictures: Picture[]) => void
}) {
  const imageInput = useRef<HTMLInputElement>(null)
  const first = pictures[0]

  // Object URL for the <img>
  const url = useMemo(
    () => (first ? URL.createObjectURL(new Blob([first.data as Uint8Array<ArrayBuffer>], { type: first.mimeType })) : null),
    [first],
  )
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url)
  }, [url])

  if (!canHoldPictures(format)) {
    return (
      <section className="cover">
        <h3>Cover art</h3>
        <div className="cover-box muted">Minerva can't change cover art in {formatName(format)} files</div>
      </section>
    )
  }

  async function replace(file: File) {
    const picture: Picture = {
      mimeType: file.type || 'image/jpeg',
      data: new Uint8Array(await file.arrayBuffer()),
      type: first?.type ?? 'FrontCover',
      description: first?.description,
    }
    onChange([picture, ...pictures.slice(1)])
  }

  return (
    <section className="cover">
      <h3>Cover art</h3>
      <div className="cover-box">{url ? <img src={url} alt="Cover art" /> : <span className="muted">No cover art</span>}</div>
      <div className="cover-buttons">
        <button className="text-button" onClick={() => imageInput.current?.click()}>
          {first ? 'Replace' : 'Add'}
        </button>
        {first && (
          <button className="text-button" onClick={() => onChange(pictures.slice(1))}>
            Remove
          </button>
        )}
      </div>
      {pictures.length > 1 && (
        <p className="muted small">
          This file holds {pictures.length - 1} more picture{pictures.length > 2 ? 's' : ''}, kept as they are.
        </p>
      )}
      <input
        ref={imageInput}
        type="file"
        accept="image/jpeg,image/png"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) void replace(file)
        }}
      />
    </section>
  )
}

// ---------- File details ----------

// e.g. "MP3 · 3:45 · 320 kb/s · 44.1 kHz · Stereo · 8.6 MB"
function describeFile(song: Song): string {
  const info = song.tags!.info
  const parts = [formatName(song.tags!.format)]
  if (info) {
    if (info.codec && info.codec !== song.tags!.format && info.codec !== formatName(song.tags!.format)) parts.push(info.codec)
    if (info.seconds) parts.push(`${Math.floor(info.seconds / 60)}:${String(Math.floor(info.seconds % 60)).padStart(2, '0')}`)
    if (info.bitrate) parts.push(`${info.bitrate} kb/s`)
    if (info.sampleRate) parts.push(`${info.sampleRate / 1000} kHz`)
    if (info.channels) parts.push(info.channels === 1 ? 'Mono' : info.channels === 2 ? 'Stereo' : `${info.channels} channels`)
  }
  const bytes = song.bytes?.length ?? 0
  parts.push(bytes < 1_000_000 ? `${Math.ceil(bytes / 1000)} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`)
  return parts.join(' · ')
}
