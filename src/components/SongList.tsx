// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Left panel: search box (sort arrow on the right end) and the song rows.
// Search/sort only affect what's shown; the songs live in App.

import { useEffect, useState } from 'react'
import { bridge } from '../bridge'
import type { Song } from '../song'
import { songCount } from '../utils'
import { CloseIcon, SearchIcon } from './Icons'
import SortButton, { sortFiles, type SortBy } from './SortButton'

type Props = {
  songs: Song[]
  selectedId: number | null
  onSelect: (id: number) => void
  onClose: (song: Song) => void
}

export default function SongList({ songs, selectedId, onSelect, onClose }: Props) {
  // ---------- Search and sort ----------
  const [search, setSearch] = useState('')
  const [sortBy, setSortBy] = useState<SortBy>('folder')

  // Sort is saved in settings.json
  useEffect(() => {
    bridge.getSort().then((saved) => setSortBy(saved as SortBy))
  }, [])

  function changeSort(by: SortBy) {
    setSortBy(by)
    void bridge.setSort(by)
  }

  // Case-insensitive match on folder/name, then sorted
  const query = search.trim().toLowerCase()
  const found = query
    ? songs.filter((song) => `${song.file.folder}/${song.file.name}`.toLowerCase().includes(query))
    : songs
  const shown = sortFiles(found, sortBy)

  // Keep the selected song in view when the search changes
  useEffect(() => {
    document.querySelector('.song-row.is-selected')?.scrollIntoView({ block: 'nearest' })
  }, [query])

  // ---------- Layout ----------
  return (
    <nav className="song-list">
      {/* Search stays fixed, only the rows scroll */}
      <div className="search">
        <div className="search-field">
          <SearchIcon size={16} />
          <input
            type="search"
            placeholder={`Search ${songCount(songs.length)}`}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          <SortButton by={sortBy} onSort={changeSort} />
        </div>
        {query && (
          <div className="muted small">
            {shown.length.toLocaleString()} of {songs.length.toLocaleString()}
          </div>
        )}
      </div>

      <div className="song-rows">
        {shown.map((song) => (
          <div
            key={song.id}
            className={`song-row${song.id === selectedId ? ' is-selected' : ''}`}
            onClick={() => onSelect(song.id)}
            title={song.file.path}
          >
            <span className="song-name">
              {song.file.name}
              {/* Subfolder, e.g. "Artist/Album" */}
              {song.file.folder && <span className="song-folder">{song.file.folder}</span>}
            </span>
            {song.changed && <span className="changed-dot" title="Unsaved changes" />}
            <button
              className="round-button small"
              title="Close"
              onClick={(event) => {
                event.stopPropagation() // don't select the row too
                onClose(song)
              }}
            >
              <CloseIcon size={12} />
            </button>
          </div>
        ))}
      </div>
    </nav>
  )
}
