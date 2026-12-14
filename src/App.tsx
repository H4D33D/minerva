// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Root component. Owns the song list and every action on it
// (open, select, edit, save, rename, close).
// Hooks must stay top-level (same order every render), sections can move.

import { useEffect, useRef, useState } from 'react'
import type { Picture } from 'taglib-wasm'
import { bridge, type ListedFile, type Opened, type OpenKind } from './bridge'
import About from './components/About'
import { useMacMenu, type Menu } from './components/MenuBar'
import RenameAllChecks, { type RenameAllStep } from './components/RenameAllChecks'
import SongList from './components/SongList'
import { StartPage, Welcome } from './components/StartPage'
import TagEditor from './components/TagEditor'
import TopBar from './components/TopBar'
import { withDefaults } from './fields'
import { renameAll } from './renameAll'
import { loaded, newSong, unread, type Song } from './song'
import { makeSongList } from './songList'
import { addValues, type Suggestions } from './suggestions'
import { readTags, writeTags, type Field } from './tags'
import { errorText, folderName, shortcut, songCount } from './utils'

export default function App() {
  // ---------- State ----------
  const [songs, setSongs] = useState<Song[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [message, setMessage] = useState('') // top bar status text
  const [busy, setBusy] = useState(false) // saving / renaming
  const [listing, setListing] = useState(false) // making a song list
  const [dragging, setDragging] = useState(false) // files dragged over the window
  const [musicFolder, setMusicFolder] = useState<string | null>(null)
  const [places, setPlaces] = useState<string[]>([]) // files/folders opened, for Refresh List
  const [showAbout, setShowAbout] = useState(false)
  const [renameAllStep, setRenameAllStep] = useState<RenameAllStep>(null)
  const [renaming, setRenaming] = useState(false) // rename box open
  const [suggestions, setSuggestions] = useState<Suggestions>({})

  const selected = songs.find((song) => song.id === selectedId) ?? null

  function updateSong(id: number, changes: Partial<Song>) {
    setSongs((current) => current.map((song) => (song.id === id ? { ...song, ...changes } : song)))
  }

  // Adds a song's values to the suggestions and saves them if anything is new
  function remember(fields: Field[]) {
    setSuggestions((current) => {
      const next = addValues(current, fields)
      if (next !== current) void bridge.saveSuggestions(next)
      return next
    })
  }

  // ---------- Startup ----------

  useEffect(() => {
    bridge.getSuggestions().then((saved) => setSuggestions(saved ?? {}))
  }, [])

  // Load the music folder. Ref guard because StrictMode runs effects twice in dev
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    bridge.getMusicFolder().then((music) => {
      if (!music) return
      setMusicFolder(music.folder)
      if (!music.found) return setMessage(`Music folder ${folderName(music.folder)} wasn't found`)
      setSongs(music.files.map(newSong))
      setPlaces([music.folder])
    })
  }, [])

  // ---------- Opening ----------

  // Adds new songs (skips ones already listed) and selects the first
  function addFiles({ places: opened, files }: Opened) {
    setPlaces((current) => [...current, ...opened.filter((place) => !current.includes(place))])
    if (files.length === 0) return
    const known = new Map(songs.map((song) => [song.file.path, song.id]))
    const added = files.filter((file) => !known.has(file.path)).map(newSong)
    setSongs((current) => [...current, ...added])
    select(added[0]?.id ?? known.get(files[0].path)!)
    setMessage('')
  }

  async function openSongs(kind: OpenKind) {
    try {
      const opened = await bridge.open(kind)
      if (!opened) return // cancelled
      if (opened.files.length === 0) setMessage('No music files found there')
      else addFiles(opened)
    } catch (error) {
      setMessage(errorText(error))
    }
  }

  function dropFiles(dropped: FileList) {
    bridge.listDropped([...dropped]).then(addFiles, (error) => setMessage(errorText(error)))
  }

  // File > Set Music Folder…
  async function chooseMusicFolder() {
    try {
      const music = await bridge.chooseMusicFolder()
      if (!music) return // cancelled
      setMusicFolder(music.folder)
      addFiles({ places: [music.folder], files: music.files })
      setMessage(`${folderName(music.folder)} will open every time Minerva starts`)
    } catch (error) {
      setMessage(errorText(error))
    }
  }

  // File > Refresh List: lists the opened files/folders again. New songs
  // are added, deleted ones removed (unless they have unsaved edits),
  // everything else keeps its state
  async function refreshList() {
    try {
      const files = await bridge.listPlaces(places)
      const current = new Map(songs.map((song) => [song.file.path, song]))
      const found = new Set(files.map((file) => file.path))
      const kept = songs
        .filter((song) => found.has(song.file.path) || song.changed)
        .map((song) => {
          const file = files.find((item) => item.path === song.file.path)
          return file ? { ...song, file } : song // fresh dates
        })
      const added = files.filter((file) => !current.has(file.path)).map(newSong)
      const removed = songs.length - kept.length
      setSongs([...kept, ...added])
      if (selectedId !== null && !kept.some((song) => song.id === selectedId)) setSelectedId(null)
      setMessage(`List refreshed: ${added.length} added, ${removed} removed`)
    } catch (error) {
      setMessage(errorText(error))
    }
  }

  // File > Clear List (confirms if there are unsaved edits)
  function clearList() {
    const unsaved = songs.filter((song) => song.changed).length
    if (unsaved && !confirm(`${songCount(unsaved)} have changes that aren't saved. Clear the list anyway?`)) return
    setSongs([])
    setPlaces([])
    setSelectedId(null)
    setRenaming(false)
    setMessage('List cleared')
  }

  // File > Clear Music Folder (listed songs stay)
  async function clearMusicFolder() {
    await bridge.clearMusicFolder()
    setMusicFolder(null)
    setMessage('No music folder set')
  }

  // ---------- Selecting / closing ----------

  // Unloads the previous song unless it has unsaved edits. Failed reads
  // get unloaded too so clicking again retries.
  function select(id: number) {
    setSongs((current) =>
      current.map((song) =>
        song.id === selectedId && song.id !== id && !song.changed && (song.bytes || song.error) ? unread(song) : song,
      ),
    )
    setSelectedId(id)
    setRenaming(false)
  }

  // Load the selected song if it isn't loaded
  useEffect(() => {
    if (!selected || selected.bytes || selected.error) return
    const { id, file } = selected
    let stillPicked = true // ignore the result if the selection changed meanwhile
    bridge
      .readFile(file.path)
      .then(async (bytes) => {
        const tags = await readTags(bytes)
        remember(tags.fields)
        if (stillPicked) updateSong(id, loaded(bytes, tags))
      })
      .catch((error) => {
        if (stillPicked) updateSong(id, { error: errorText(error) })
      })
    return () => {
      stillPicked = false
    }
  }, [selected?.id, selected?.bytes, selected?.error])

  // Remove from the list (confirms if there are unsaved edits)
  function closeSong(song: Song) {
    if (song.changed && !confirm(`${song.file.name} has changes that aren't saved. Close it anyway?`)) return
    const rest = songs.filter((item) => item.id !== song.id)
    setSongs(rest)
    if (selectedId === song.id) {
      setSelectedId(rest[0]?.id ?? null)
      setRenaming(false)
    }
    setMessage('')
  }

  // ---------- Editing / saving ----------

  function editSong(id: number, fields: Field[], pictures: Picture[]) {
    updateSong(id, { fields, pictures, changed: true })
    setMessage('')
  }

  function revert() {
    if (!selected?.tags) return
    updateSong(selected.id, loaded(selected.bytes!, selected.tags))
    setMessage('')
  }

  // Empties all tags + cover. Not saved until Save, Revert undoes it
  function clearAll() {
    if (selected?.tags) editSong(selected.id, withDefaults([]), [])
  }

  const canClear =
    !!selected &&
    (selected.fields.some((field) => field.values.some((value) => value.trim() !== '')) || selected.pictures.length > 0)

  // Writes the edits into a copy of the bytes and reads it back, so a
  // file that can't be read again never gets saved
  async function editedFile(song: Song) {
    const bytes = await writeTags(song.bytes!, song.fields, song.pictures)
    const tags = await readTags(bytes)
    return { bytes, tags }
  }

  async function save() {
    if (!selected?.tags || !selected.changed || busy) return
    const song = selected
    setBusy(true)
    try {
      const { bytes, tags } = await editedFile(song)
      await bridge.saveFile(song.file.path, bytes)
      updateSong(song.id, loaded(bytes, tags))
      remember(tags.fields)
      setMessage(`Saved ${song.file.name}`)
    } catch (error) {
      setMessage(`Not saved: ${errorText(error)}`)
    } finally {
      setBusy(false)
    }
  }

  // Saves to a new file; the list entry then points at the new file
  async function saveAs() {
    if (!selected?.tags || busy) return
    const song = selected
    setBusy(true)
    try {
      const { bytes, tags } = await editedFile(song)
      const saved = await bridge.saveFileAs(song.file.path, bytes)
      if (!saved) return // cancelled
      setPlaces((current) => [...current, saved.path])
      const file = { ...saved, folder: '', created: Date.now(), modified: Date.now() }
      updateSong(song.id, { file, ...loaded(bytes, tags) })
      setMessage(`Saved as ${saved.name}`)
    } catch (error) {
      setMessage(`Not saved: ${errorText(error)}`)
    } finally {
      setBusy(false)
    }
  }

  // Unsaved edits are kept. Returns an error message for the rename box, or null
  async function renameSong(newBase: string): Promise<string | null> {
    if (!selected) return null
    const song = selected
    try {
      const renamed = await bridge.renameFile(song.file.path, newBase)
      updateSong(song.id, { file: { ...song.file, ...renamed } })
      if (renamed.name !== song.file.name) setMessage(`Renamed to ${renamed.name}`)
      return null
    } catch (error) {
      return errorText(error)
    }
  }

  // ---------- Rename All / Song List ----------

  // Blocked while anything is unsaved, then two confirm dialogs
  function askRenameAll() {
    if (songs.some((song) => song.changed)) setMessage('Save or revert your changes before Rename All')
    else setRenameAllStep('warning')
  }

  async function renameAllSongs() {
    setRenameAllStep(null)
    setBusy(true)
    try {
      const { renamed, summary } = await renameAll(
        songs.map((song) => song.file),
        setMessage,
      )
      setSongs((current) =>
        current.map((song) => {
          const now = renamed.get(song.file.path)
          return now ? { ...song, file: { ...song.file, ...now } } : song
        }),
      )
      setMessage(summary)
    } finally {
      setBusy(false)
    }
  }

  async function songList() {
    setListing(true)
    try {
      setMessage((await makeSongList(setMessage)) ?? '')
    } catch (error) {
      setMessage(`Song list not saved: ${errorText(error)}`)
    } finally {
      setListing(false)
    }
  }

  // ---------- Menus / keyboard ----------
  // No action = disabled

  const menus: Menu[] = [
    {
      label: 'File',
      items: [
        { label: 'Open Files…', shortcut: shortcut('O'), action: () => openSongs('files') },
        { label: 'Open Folder…', shortcut: shortcut('O', true), action: () => openSongs('folder') },
        { label: 'Refresh List', shortcut: shortcut('R'), action: places.length > 0 && !busy ? refreshList : undefined },
        { label: 'Clear List', action: songs.length > 0 && !busy ? clearList : undefined },
        'separator',
        { label: 'Save', shortcut: shortcut('S'), action: selected?.changed && !busy ? save : undefined },
        { label: 'Save As…', shortcut: shortcut('S', true), action: selected?.tags && !busy ? saveAs : undefined },
        { label: 'Revert', action: selected?.changed && !busy ? revert : undefined },
        { label: 'Rename…', action: selected?.tags ? () => setRenaming(true) : undefined },
        { label: 'Rename All…', action: songs.length > 0 && !busy ? askRenameAll : undefined },
        { label: 'Clear', action: selected?.tags && canClear && !busy ? clearAll : undefined },
        'separator',
        { label: 'Set Music Folder…', action: chooseMusicFolder },
        {
          label: musicFolder ? `Clear Music Folder “${folderName(musicFolder)}”` : 'Clear Music Folder',
          action: musicFolder ? clearMusicFolder : undefined,
        },
        'separator',
        { label: 'Make Song List…', action: listing ? undefined : songList },
        'separator',
        { label: 'Close File', action: selected ? () => closeSong(selected) : undefined },
      ],
    },
    {
      label: 'Edit',
      items: [
        { label: 'Undo', shortcut: shortcut('Z'), action: () => bridge.editCommand('undo') },
        { label: 'Redo', shortcut: shortcut('Y'), action: () => bridge.editCommand('redo') },
        'separator',
        { label: 'Cut', shortcut: shortcut('X'), action: () => bridge.editCommand('cut') },
        { label: 'Copy', shortcut: shortcut('C'), action: () => bridge.editCommand('copy') },
        { label: 'Paste', shortcut: shortcut('V'), action: () => bridge.editCommand('paste') },
        { label: 'Select All', shortcut: shortcut('A'), action: () => bridge.editCommand('selectAll') },
      ],
    },
    {
      label: 'Help',
      items: [
        { label: 'How to Use Minerva' }, // TODO: docs
        { label: 'About Minerva', action: () => setShowAbout(true) },
      ],
    },
  ]
  useMacMenu(menus)

  // Cmd/Ctrl+S save, +Shift save as. Cmd/Ctrl+O open files, +Shift folder.
  // Cmd/Ctrl+R refresh list
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (!(event.metaKey || event.ctrlKey)) return
      const key = event.key.toLowerCase()
      if (key !== 's' && key !== 'o' && key !== 'r') return
      event.preventDefault()
      if (key === 'r') void (places.length > 0 && !busy && refreshList())
      else if (key === 's') void (event.shiftKey ? saveAs() : save())
      else void openSongs(event.shiftKey ? 'folder' : 'files')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Block closing with unsaved edits (main process shows the prompt)
  useEffect(() => {
    function onLeave(event: BeforeUnloadEvent) {
      if (songs.some((song) => song.changed)) event.preventDefault()
    }
    window.addEventListener('beforeunload', onLeave)
    return () => window.removeEventListener('beforeunload', onLeave)
  }, [songs])

  // ---------- Layout ----------
  function mainArea() {
    if (!selected) return songs.length > 0 ? <Welcome /> : <StartPage dragging={dragging} onOpen={openSongs} />
    if (selected.tags) {
      return (
        <TagEditor
          key={selected.id}
          song={selected}
          onChange={(fields, pictures) => editSong(selected.id, fields, pictures)}
          renaming={renaming}
          onRenaming={setRenaming}
          onRename={renameSong}
          suggestions={suggestions}
        />
      )
    }
    if (selected.error) {
      return (
        <div className="empty">
          <p>Couldn't read the tags in {selected.file.name}.</p>
          <p className="muted">{selected.error}</p>
        </div>
      )
    }
    return <div className="empty muted">Reading {selected.file.name}…</div>
  }

  return (
    <div
      className="app-shell"
      onDragOver={(event) => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(event) => {
        if (event.relatedTarget === null) setDragging(false) // left the window
      }}
      onDrop={(event) => {
        event.preventDefault()
        setDragging(false)
        dropFiles(event.dataTransfer.files)
      }}
    >
      <TopBar
        menus={menus}
        message={message}
        selected={selected}
        busy={busy}
        canClear={canClear}
        showOpen={songs.length > 0}
        onAbout={() => setShowAbout(true)}
        onRevert={revert}
        onClear={clearAll}
        onSave={save}
        onOpen={openSongs}
      />

      <div className="workspace">
        {songs.length > 0 && (
          <SongList songs={songs} selectedId={selectedId} onSelect={select} onClose={closeSong} />
        )}
        <main className="main">{mainArea()}</main>
      </div>

      {showAbout && <About onClose={() => setShowAbout(false)} />}
      <RenameAllChecks
        step={renameAllStep}
        count={songs.length}
        onContinue={() => setRenameAllStep('last-check')}
        onConfirm={renameAllSongs}
        onCancel={() => setRenameAllStep(null)}
      />
    </div>
  )
}
