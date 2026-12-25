/**
 * SpotlightFooter — keyboard hint strip at the bottom of the palette.
 *
 * Phase 2: context-aware hints based on arg mode and scope stack depth.
 */

import type { ReactNode } from 'react'
import { Kbd } from '@ui/components/Kbd'
import { useT, type TranslationKey } from '@admin/i18n'
import styles from './Spotlight.module.css'

interface SpotlightFooterProps {
  isArgMode?: boolean
  hasScopeStack?: boolean
}

interface FooterHint {
  keys: string
  keysKey?: TranslationKey
  labelKey: TranslationKey
}

const ROOT_HINTS: FooterHint[] = [
  { keys: '↑↓', labelKey: 'spotlight.footer.navigate' },
  { keys: '⏎', labelKey: 'spotlight.footer.run' },
  { keys: 'Tab', labelKey: 'spotlight.footer.enter' },
  { keys: '⌫', labelKey: 'spotlight.footer.back' },
  { keys: 'esc', labelKey: 'spotlight.footer.close' },
]

const SCOPE_HINTS: FooterHint[] = [
  { keys: '↑↓', labelKey: 'spotlight.footer.navigate' },
  { keys: '⏎', labelKey: 'spotlight.footer.run' },
  { keys: '⌫', labelKey: 'spotlight.footer.back' },
  { keys: 'esc', labelKey: 'spotlight.footer.close' },
]

const ARG_HINTS: FooterHint[] = [
  { keys: '⏎', labelKey: 'spotlight.footer.next' },
  { keys: '⌫', keysKey: 'spotlight.footer.backEmptyKey', labelKey: 'spotlight.footer.back' },
  { keys: 'esc', labelKey: 'spotlight.footer.cancel' },
]

export function SpotlightFooter({ isArgMode, hasScopeStack }: SpotlightFooterProps): ReactNode {
  const t = useT()
  const hints = isArgMode ? ARG_HINTS : hasScopeStack ? SCOPE_HINTS : ROOT_HINTS

  return (
    <footer className={styles.footer} aria-hidden="true">
      {hints.map((hint, i) => (
        <span key={hint.keys} className={styles.footerHint}>
          {i > 0 && <span className={styles.footerSeparator}>·</span>}
          <Kbd>{hint.keysKey ? t(hint.keysKey) : hint.keys}</Kbd>
          <span>{t(hint.labelKey)}</span>
        </span>
      ))}
    </footer>
  )
}
