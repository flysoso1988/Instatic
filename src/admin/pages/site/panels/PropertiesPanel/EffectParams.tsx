/**
 * EffectParams — the body of an effect's popout.
 *
 * Each effect type brings its own set of fields, and that IS the difference
 * between them: a shadow has offsets, blur, spread and colour; a blur has one
 * number. Rows use the popout's `narrow` label column (52px).
 */

import { useState } from 'react'
import { ControlRow } from '@ui/components/ControlRow'
import { NumericStyleInput } from '@site/property-controls/NumericStyleInput'
import { ColorValueInput } from '@site/property-controls/ColorValueInput'
import type { EffectEntry, ShadowEffect } from './effectsModel'
import { useT } from '@admin/i18n'
import styles from './EffectsSection.module.css'

interface EffectParamsProps {
  onClearPreview: () => void
  effect: EffectEntry
  onChangeShadow: (next: ShadowEffect, preview?: boolean) => void
  onChangeBlur: (next: string, preview?: boolean) => void
}

function LengthInput({ label, inputId, nonNegative = false, value, onCommit, onClearPreview }: { label: string; inputId: string; nonNegative?: boolean; value: string; onClearPreview: () => void; onCommit: (value: string, preview?: boolean) => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  return <NumericStyleInput onScrubPreview={(v) => onCommit(v, true)} onClearPreview={onClearPreview} defaultUnit="px" min={nonNegative ? 0 : undefined} onAdjust={(value) => { setDraft(null); onCommit(value) }} fieldSize="xs" id={inputId} aria-label={label} value={draft ?? value}
    onChange={(event) => setDraft(event.target.value)}
    onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur() }}
    onBlur={() => {
      if (draft === null) return
      const text = draft.trim()
      const length = /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(text) ? text + 'px' : text
      if (length && CSS.supports('box-shadow', nonNegative ? '0 0 ' + length : length + ' 0')) onCommit(length)
      setDraft(null)
    }} />
}

export function EffectParams({ effect, onChangeShadow, onChangeBlur, onClearPreview }: EffectParamsProps) {
  const t = useT()
  const shadow = effect.shadow
  const blurLabel = t('site.properties.effects.params.blur')

  if (!shadow) {
    return (
      <div className={styles.params}>
        <ControlRow propKey="blur" inputId="effect-blur" label={blurLabel}>
          <LengthInput onClearPreview={onClearPreview} label={blurLabel} inputId="effect-blur" nonNegative value={effect.blur ?? ''} onCommit={onChangeBlur} />
        </ControlRow>
      </div>
    )
  }

  const patch = (part: Partial<ShadowEffect>, preview?: boolean) => onChangeShadow({ ...shadow, ...part }, preview)

  return (
    <div className={styles.params}>
      <ControlRow propKey="position" inputId="effect-offset-x" label={t('site.properties.effects.params.position')}>
        <div className={styles.pair}>
          <LengthInput onClearPreview={onClearPreview} label={t('site.properties.effects.params.offsetX')} inputId="effect-offset-x" value={shadow.x} onCommit={(value, preview) => patch({ x: value }, preview)} />
          <LengthInput onClearPreview={onClearPreview} label={t('site.properties.effects.params.offsetY')} inputId="effect-offset-y" value={shadow.y} onCommit={(value, preview) => patch({ y: value }, preview)} />
        </div>
      </ControlRow>
      <ControlRow propKey="blur" inputId="effect-blur" label={blurLabel}>
        <LengthInput onClearPreview={onClearPreview} label={blurLabel} inputId="effect-blur" nonNegative value={shadow.blur} onCommit={(value, preview) => patch({ blur: value }, preview)} />
      </ControlRow>
      <ControlRow propKey="spread" inputId="effect-spread" label={t('site.properties.effects.params.spread')}>
        <LengthInput onClearPreview={onClearPreview} label={t('site.properties.effects.params.spread')} inputId="effect-spread" value={shadow.spread} onCommit={(value, preview) => patch({ spread: value }, preview)} />
      </ControlRow>
      <ControlRow propKey="color" label={t('site.properties.effects.params.color')}>
        <ColorValueInput richPicker id="ctrl-color" value={shadow.color} ariaLabel={t('site.properties.effects.params.shadowColor')} swatchLabel={t('site.properties.effects.params.shadowColorSwatch')}
          onChange={(color) => patch({ color })} />
      </ControlRow>
    </div>
  )
}
