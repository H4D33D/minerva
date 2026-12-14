// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// SVG icons on a 24x24 grid, drawn in currentColor.
// Centered so they sit in the middle of round buttons.

import type { ReactNode } from 'react'

type IconProps = { size?: number }

function Icon({ size = 16, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

// Backspace key shape, empties a default field
export const BackspaceIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7z" />
  </Icon>
)

// Filled icons (no stroke) for the dialogs
function SolidIcon({ size = 16, children }: IconProps & { children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      {children}
    </svg>
  )
}

// "!" for the Rename All warning.
// Bar: 4 wide at the top (x 10-14), straight to y 6, tapers to 2.8 wide at y 16.3.
// Dot: 4 x 3.5 block below
export const AlertIcon = (p: IconProps) => (
  <SolidIcon {...p}>
    <path d="M10 2H14V6L13.4 16.3H10.6L10 6Z" />
    <path d="M10 18.5H14V22H10Z" />
  </SolidIcon>
)

// Radiation symbol for the last Rename All check.
// Center dot + three blades, each a 60° slice of a ring from r=4 to r=10,
// pointing down, up-right and up-left
export const NukeIcon = (p: IconProps) => (
  <SolidIcon {...p}>
    <circle cx="12" cy="12" r="2.2" />
    <path d="M10 15.46L7 20.66A10 10 0 0 0 17 20.66L14 15.46A4 4 0 0 1 10 15.46Z" />
    <path d="M16 12L22 12A10 10 0 0 0 17 3.34L14 8.54A4 4 0 0 1 16 12Z" />
    <path d="M10 8.54L7 3.34A10 10 0 0 0 2 12L8 12A4 4 0 0 1 10 8.54Z" />
  </SolidIcon>
)

// Search box (same drawing as Local Lineage's)
export const SearchIcon = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="10.5" cy="10.5" r="6" />
    <path d="M19.5 19.5l-4.5-4.5" />
  </Icon>
)

// Rename
export const PencilIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4.5 19.5l4-1 11-11-3-3L5.5 15.5l-1 4z" />
  </Icon>
)

// Drop-down arrow
export const ChevronDownIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 9l6 6 6-6" />
  </Icon>
)

// Window buttons (Windows/Linux)

export const MinimizeIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 12h12" />
  </Icon>
)

export const MaximizeIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
  </Icon>
)

export const CloseIcon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
)
