// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Shown when no song is selected.
// StartPage: nothing opened yet, drop zone + Open buttons.
// Welcome: songs listed but none selected.

import { useEffect, useRef, useState } from 'react'
import type { OpenKind } from '../bridge'
import { LogoMark } from './Logo'

export function StartPage({ dragging, onOpen }: { dragging: boolean; onOpen: (kind: OpenKind) => void }) {
  return (
    <div className={`empty drop-zone${dragging ? ' is-dragging' : ''}`}>
      <DashedEdge />
      <p>Drop music files or a folder here, or</p>
      <div className="start-buttons">
        <button className="text-button accent big" onClick={() => onOpen('files')}>
          Open files
        </button>
        <button className="text-button big" onClick={() => onOpen('folder')}>
          Open folder
        </button>
      </div>
      <p className="muted">MP3 · WAV · FLAC · M4A · OGG · Opus · AIFF and more</p>
    </div>
  )
}

export function Welcome() {
  return (
    <div className="empty">
      <LogoMark className="welcome-mark" />
      <div className="welcome">Welcome!</div>
      <p className="welcome-note">Please Select a Song</p>
    </div>
  )
}

// ---------- Dashed edge ----------
// CSS dashed borders don't line up at rounded corners. This draws each
// side separately (mid-corner to mid-corner) and fits the dash length
// so every corner gets one centered dash. Redrawn on resize.

const DASH = 12 // target dash length (px)
const GAP = 10 // target gap length (px)
const EDGE = 4 // same as --edge
const RADIUS = 14 // same as --radius

function DashedEdge() {
  const box = useRef<SVGSVGElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })

  useEffect(() => {
    const svg = box.current!
    const watcher = new ResizeObserver(() => setSize({ width: svg.clientWidth, height: svg.clientHeight }))
    watcher.observe(svg)
    return () => watcher.disconnect()
  }, [])

  // Stroke is centered on the path, so inset by half the line width
  const inset = EDGE / 2
  const r = RADIUS - inset
  const [left, top] = [inset, inset]
  const [right, bottom] = [size.width - inset, size.height - inset]
  // Inset of the 45° point on each corner arc
  const half = r - r * Math.SQRT1_2
  const arc = `A${r} ${r} 0 0 1`

  // Sides (top, right, bottom, left) with their lengths:
  // straight part + two 1/8 arcs
  const width = right - left - 2 * r
  const height = bottom - top - 2 * r
  const curves = (Math.PI * r) / 2
  const sides = [
    { length: width + curves, d: `M${left + half} ${top + half} ${arc} ${left + r} ${top} H${right - r} ${arc} ${right - half} ${top + half}` },
    { length: height + curves, d: `M${right - half} ${top + half} ${arc} ${right} ${top + r} V${bottom - r} ${arc} ${right - half} ${bottom - half}` },
    { length: width + curves, d: `M${right - half} ${bottom - half} ${arc} ${right - r} ${bottom} H${left + r} ${arc} ${left + half} ${bottom - half}` },
    { length: height + curves, d: `M${left + half} ${bottom - half} ${arc} ${left} ${bottom - r} V${top + r} ${arc} ${left + half} ${top + half}` },
  ]

  return (
    <svg ref={box} className="dashed-edge" aria-hidden="true">
      {size.width > 0 &&
        sides.map(({ length, d }, i) => {
          // Whole number of dash+gap steps, stretched to fit. Starts and
          // ends with half a dash so the corners get one full dash
          const steps = Math.max(1, Math.round(length / (DASH + GAP)))
          const step = length / steps
          const dash = (step * DASH) / (DASH + GAP)
          return <path key={i} d={d} strokeDasharray={`${dash} ${step - dash}`} strokeDashoffset={dash / 2} />
        })}
    </svg>
  )
}
