// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// About dialog. Opened from the title or Help > About Minerva.
// Version comes from package.json.

import { version } from '../../package.json'
import { Dialog } from './Dialog'
import { LogoMark } from './Logo'

export default function About({ onClose }: { onClose: () => void }) {
  return (
    <Dialog label="About Minerva" onClose={onClose}>
      {/* Same tile as icons/logo.svg */}
      <div className="about-logo">
        <LogoMark />
      </div>
      <h2>Minerva</h2>
      <p className="muted">
        Version {version}
        <br />A simple music tag editor
        <br />
        <br />
        Created By: Hadeed Fawad (H4D33D)
      </p>
      <div className="dialog-buttons">
        <button className="text-button" onClick={onClose}>
          Close
        </button>
      </div>
    </Dialog>
  )
}
