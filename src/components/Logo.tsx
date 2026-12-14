// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// The logo mark (M made of two notes) without the purple tile.
// Same numbers as icons/logo.svg, viewBox cropped to the mark
// (x 231-791, y 185-838 of the 1024 canvas). Drawn in currentColor.

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="231 185 560 653"
      fill="currentColor"
      stroke="currentColor"
      strokeWidth={8}
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* M: two stems joined by a V */}
      <path d="M 353 189 L 455 189 L 570 380 L 686 257 L 788 257 L 788 730 L 686 730 L 686 408 L 553 549 L 455 388 L 455 662 L 353 662 Z" />
      {/* Noteheads */}
      <ellipse cx="345" cy="681" rx="113" ry="81" transform="rotate(-21 345 681)" />
      <ellipse cx="678" cy="749" rx="113" ry="81" transform="rotate(-21 678 749)" />
    </svg>
  )
}
