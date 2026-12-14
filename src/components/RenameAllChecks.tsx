// Minerva - Copyright (c) 2026 Hadeed Fawad (H4D33D). All rights reserved.
//
// Rename All confirmations: a warning (!), then a last check (radiation symbol)

import { songCount } from '../utils'
import { ConfirmDialog } from './Dialog'
import { AlertIcon, NukeIcon } from './Icons'

export type RenameAllStep = 'warning' | 'last-check' | null

type Props = {
  step: RenameAllStep
  count: number // songs in the list
  onContinue: () => void // warning -> last check
  onConfirm: () => void
  onCancel: () => void
}

export default function RenameAllChecks({ step, count, onContinue, onConfirm, onCancel }: Props) {
  if (step === 'warning') {
    return (
      <ConfirmDialog
        icon={<AlertIcon size={60} />}
        title={count === 1 ? 'Rename 1 song?' : `Rename all ${count} songs?`}
        text={
          'Each song’s original file is renamed to “Artist - Title”, taken from its tags. No copies are made. ' +
          'Songs missing either tag are skipped, and so is any song whose new name another file already has.\n\n' +
          'This is every song in the list, from every folder you’ve opened. ' +
          'To rename just one folder, restart Minerva and open only that folder.'
        }
        confirmLabel="Continue"
        onConfirm={onContinue}
        onCancel={onCancel}
      />
    )
  }
  if (step === 'last-check') {
    return (
      <ConfirmDialog
        icon={<NukeIcon size={60} />}
        title="Are you sure?"
        text={`This renames the files of the ${songCount(count)} in the list, and nothing else. Minerva can't undo it.`}
        confirmLabel="Rename All"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />
    )
  }
  return null
}
