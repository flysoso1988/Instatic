import { useT } from '@admin/i18n'
import { Kbd } from '@ui/components/Kbd'
import styles from './ModuleInserterDialog.module.css'

export function ModuleInserterShortcuts() {
  const t = useT()
  return (
    <div
      className={styles.shortcutFooter}
      aria-label={t('site.modulePicker.shortcuts.aria')}
    >
      <div className={styles.shortcutHint}>
        <Kbd>↑</Kbd>
        <Kbd>↓</Kbd>
        <Kbd>←</Kbd>
        <Kbd>→</Kbd>
        <span>{t('site.modulePicker.shortcuts.navigate')}</span>
      </div>
      <div className={styles.shortcutHint}>
        <Kbd>←</Kbd>
        <span>{t('site.modulePicker.shortcuts.categories')}</span>
        <Kbd>↵</Kbd>
        <span>{t('site.modulePicker.shortcuts.add')}</span>
      </div>
      <div className={styles.shortcutHint}>
        <Kbd>/</Kbd>
        <span>{t('site.modulePicker.shortcuts.search')}</span>
        <Kbd>drag</Kbd>
        <span>{t('site.modulePicker.shortcuts.toCanvas')}</span>
      </div>
    </div>
  )
}
