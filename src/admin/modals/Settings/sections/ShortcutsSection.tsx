/**
 * ShortcutsSection — keyboard shortcut reference.
 *
 * Renders <HelpKeybindingsList /> which is generated from the keybindings
 * registry (src/admin/spotlight/keybindings.ts).
 *
 * The previous hand-written SHORTCUTS table has been deleted. The registry
 * is the single source of truth — adding a new binding to keybindings.ts
 * automatically appears here.
 */
import { useT } from '@admin/i18n'
import { HelpKeybindingsList } from '@admin/spotlight/HelpKeybindingsList'
import s from '../SettingsModal.module.css'

export function ShortcutsSection() {
  const t = useT()
  return (
    <div>
      <p className={s.sectionDescription}>{t('shared.settings.shortcuts.description')}</p>
      <HelpKeybindingsList />
    </div>
  )
}
