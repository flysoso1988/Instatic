import { useState, type FormEvent, type ReactNode } from 'react'
import { t as translateNow, useT, type TranslationKey } from '@admin/i18n'
import { useEditorStore } from '@site/store/store'
import { breakpointMediaQuery, defaultBreakpointMediaQuery, conditionLabel, type Breakpoint, type Condition, type ConditionDef } from '@core/page-tree'
import { Dialog } from '@ui/components/Dialog'
import { Input } from '@ui/components/Input'
import { Button } from '@ui/components/Button'
import { Select } from '@ui/components/Select'
import { Switch } from '@ui/components/Switch'
import { SegmentedControl } from '@ui/components/SegmentedControl'
import { ConditionBuilder, type ConditionKind } from './ConditionBuilder'
import { SmartphoneSolidIcon } from 'pixel-art-icons/icons/smartphone-solid'
import { TabletSolidIcon } from 'pixel-art-icons/icons/tablet-solid'
import { MonitorSolidIcon } from 'pixel-art-icons/icons/monitor-solid'
import { LaptopSolidIcon } from 'pixel-art-icons/icons/laptop-solid'
import { TvSolidIcon } from 'pixel-art-icons/icons/tv-solid'
import styles from './CanvasContextDialog.module.css'

export type ContextDialogMode = 'add' | { bp: Breakpoint } | { def: ConditionDef }

/** Dialog segments: a viewport context, or one of the three condition kinds. */
type SegmentKind = 'breakpoint' | ConditionKind

const CONDITION_KIND_OPTIONS = [
  {
    value: 'media',
    labelKey: 'site.canvas.contextDialog.kinds.media.label',
    ariaLabelKey: 'site.canvas.contextDialog.kinds.media.aria',
  },
  {
    value: 'container',
    labelKey: 'site.canvas.contextDialog.kinds.container.label',
    ariaLabelKey: 'site.canvas.contextDialog.kinds.container.aria',
  },
  {
    value: 'supports',
    labelKey: 'site.canvas.contextDialog.kinds.supports.label',
    ariaLabelKey: 'site.canvas.contextDialog.kinds.supports.aria',
  },
] satisfies ReadonlyArray<{ value: SegmentKind; labelKey: TranslationKey; ariaLabelKey: TranslationKey }>

const BREAKPOINT_SEGMENT = {
  value: 'breakpoint',
  labelKey: 'site.canvas.contextDialog.kinds.breakpoint.label',
  ariaLabelKey: 'site.canvas.contextDialog.kinds.breakpoint.aria',
} as const satisfies { value: SegmentKind; labelKey: TranslationKey; ariaLabelKey: TranslationKey }

const ICON_OPTIONS = [
  { value: 'smartphone', labelKey: 'site.canvas.contextDialog.icons.smartphone', icon: <SmartphoneSolidIcon size={13} /> },
  { value: 'tablet', labelKey: 'site.canvas.contextDialog.icons.tablet', icon: <TabletSolidIcon size={13} /> },
  { value: 'monitor', labelKey: 'site.canvas.contextDialog.icons.monitor', icon: <MonitorSolidIcon size={13} /> },
  { value: 'laptop', labelKey: 'site.canvas.contextDialog.icons.laptop', icon: <LaptopSolidIcon size={13} /> },
  { value: 'tv', labelKey: 'site.canvas.contextDialog.icons.tv', icon: <TvSolidIcon size={13} /> },
] satisfies ReadonlyArray<{ value: string; labelKey: TranslationKey; icon: ReactNode }>

const CONDITION_FORM_ID = 'add-condition-form'

/** Detect a pure width media query. Returns the pixel width, or null. */
function detectWidthPx(query: string): number | null {
  const m = query.trim().match(/^\(?\s*(?:min|max)-width\s*:\s*(\d+(?:\.\d+)?)\s*px\s*\)?$/i)
  if (!m) return null
  const n = Number(m[1])
  return Number.isFinite(n) && n > 0 ? n : null
}

/**
 * Validate that a query parses inside its @-rule via the browser CSS engine,
 * after a structural-safety reject (braces / `;` / `</` could break out of the
 * emitted block or the <style> element — mirrors the publisher's guard).
 */
function isValidConditionQuery(kind: ConditionKind, query: string): boolean {
  const q = query.trim()
  if (!q) return false
  if (/[{}]/.test(q) || /<\//.test(q) || /;/.test(q)) return false
  if (typeof CSSStyleSheet === 'undefined') return true
  const wrapped =
    kind === 'media' ? `@media ${q} {}`
    : kind === 'container' ? `@container ${ensureParens(q)} {}`
    : `@supports ${ensureParens(q)} {}`
  try {
    const sheet = new CSSStyleSheet()
    sheet.insertRule(wrapped)
    return sheet.cssRules.length > 0
  } catch {
    return false
  }
}

function ensureParens(q: string): string {
  const t = q.trim()
  return t.startsWith('(') ? t : `(${t})`
}

export default function CanvasContextDialog({ mode, onClose }: { mode: ContextDialogMode; onClose: () => void }) {
  const t = useT()
  const addCondition = useEditorStore((s) => s.addCondition)
  const updateCondition = useEditorStore((s) => s.updateCondition)
  const addBreakpoint = useEditorStore((s) => s.addBreakpoint)
  const updateBreakpoint = useEditorStore((s) => s.updateBreakpoint)
  const setActiveBreakpoint = useEditorStore((s) => s.setActiveBreakpoint)
  const setActiveConditionId = useEditorStore((s) => s.setActiveConditionId)

  const editBp = mode !== 'add' && 'bp' in mode ? mode.bp : null
  const editDef = mode !== 'add' && 'def' in mode ? mode.def : null

  const [segment, setSegment] = useState<SegmentKind>(
    editBp ? 'breakpoint' : editDef ? editDef.condition.kind : 'breakpoint',
  )
  // Shared display name (breakpoint label / condition label).
  const [label, setLabel] = useState(editBp ? editBp.label : editDef ? editDef.label : '')
  // Condition fields.
  const [query, setQuery] = useState(editDef ? editDef.condition.query : '')
  const [containerName, setContainerName] = useState(
    editDef && editDef.condition.kind === 'container' ? (editDef.condition.name ?? '') : '',
  )
  const [range, setRange] = useState({ min: '', max: '', unit: 'px' })
  // Breakpoint fields.
  const [bpWidth, setBpWidth] = useState(editBp ? editBp.width : 768)
  const [bpMediaQuery, setBpMediaQuery] = useState(
    editBp ? breakpointMediaQuery(editBp) : defaultBreakpointMediaQuery(768),
  )
  const [bpIcon, setBpIcon] = useState(editBp ? editBp.icon : 'tablet')
  const [bpPreview, setBpPreview] = useState(editBp ? editBp.previewFrame !== false : true)
  const [error, setError] = useState<string | null>(null)

  const isEditBp = editBp !== null
  const isEditDef = editDef !== null
  const onBreakpoint = segment === 'breakpoint'

  // Segments offered: editing locks the entity; adding offers all four.
  const segOptions = (isEditBp
    ? [BREAKPOINT_SEGMENT]
    : isEditDef
      ? CONDITION_KIND_OPTIONS
      : [BREAKPOINT_SEGMENT, ...CONDITION_KIND_OPTIONS]
  ).map((option) => ({
    value: option.value,
    label: t(option.labelKey),
    ariaLabel: t(option.ariaLabelKey),
  }))
  const iconOptions = ICON_OPTIONS.map((option) => ({
    value: option.value,
    label: t(option.labelKey),
    icon: option.icon,
  }))

  function handleViewportWidthChange(width: number) {
    const previousDefault = defaultBreakpointMediaQuery(bpWidth)
    setBpWidth(width)
    setError(null)
    if (bpMediaQuery === previousDefault) {
      setBpMediaQuery(defaultBreakpointMediaQuery(width))
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (onBreakpoint) {
      if (!(bpWidth > 0)) { setError(translateNow('site.canvas.contextDialog.widthRequired')); return }
      const mediaQuery = bpMediaQuery.trim() || defaultBreakpointMediaQuery(bpWidth)
      if (!isValidConditionQuery('media', mediaQuery)) {
        setError(translateNow('site.canvas.contextDialog.mediaInvalid'))
        return
      }
      const name = label.trim() || `${bpWidth}px`
      if (isEditBp && editBp) {
        updateBreakpoint(editBp.id, {
          label: name,
          width: bpWidth,
          mediaQuery,
          icon: bpIcon,
          previewFrame: bpPreview,
        })
        setActiveBreakpoint(editBp.id)
      } else {
        const bp = addBreakpoint({
          label: name,
          width: bpWidth,
          mediaQuery,
          icon: bpIcon,
          previewFrame: bpPreview,
        })
        setActiveBreakpoint(bp.id)
      }
      onClose()
      return
    }

    const kind = segment as ConditionKind
    const q = query.trim()
    if (!isValidConditionQuery(kind, q)) {
      setError(translateNow('site.canvas.contextDialog.queryInvalid'))
      return
    }
    const condition: Condition =
      kind === 'media' ? { kind: 'media', query: q }
      : kind === 'container' ? { kind: 'container', query: q, ...(containerName.trim() ? { name: containerName.trim() } : {}) }
      : { kind: 'supports', query: q }
    if (isEditDef && editDef) {
      updateCondition(editDef.id, condition, label.trim() || undefined)
      setActiveConditionId(editDef.id)
    } else {
      const id = addCondition(condition, label.trim() || undefined)
      setActiveConditionId(id)
    }
    onClose()
  }

  // Live label preview for conditions.
  const previewLabel = !onBreakpoint && query.trim()
    ? conditionLabel(
        segment === 'container'
          ? { kind: 'container', query: query.trim(), ...(containerName.trim() ? { name: containerName.trim() } : {}) }
          : { kind: segment as ConditionKind, query: query.trim() },
      )
    : ''
  // Nudge width media queries toward the Viewport segment.
  const widthInMedia = segment === 'media' && detectWidthPx(query) !== null
  const title = isEditBp
    ? t('site.canvas.contextDialog.editViewport')
    : isEditDef
      ? t('site.canvas.contextDialog.editCondition')
      : t('site.canvas.contextDialog.addContext')
  const submitDisabled = onBreakpoint ? !(bpWidth > 0) || !bpMediaQuery.trim() : !query.trim()
  const submitLabel = isEditBp || isEditDef
    ? t('common.save')
    : onBreakpoint
      ? t('site.canvas.contextDialog.addViewport')
      : t('common.add')

  return (
    <Dialog
      open
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="secondary" size="sm" type="button" onClick={onClose}>{t('common.cancel')}</Button>
          <Button variant="primary" size="sm" type="submit" form={CONDITION_FORM_ID} disabled={submitDisabled}>
            {submitLabel}
          </Button>
        </>
      }
    >
      <form id={CONDITION_FORM_ID} className={styles.form} onSubmit={handleSubmit}>
        {segOptions.length > 1 && (
          <SegmentedControl<SegmentKind>
            value={segment}
            options={segOptions}
            onChange={(k) => { setSegment(k); setError(null) }}
            size="sm"
            fullWidth
            aria-label={t('site.canvas.contextDialog.contextTypeAria')}
          />
        )}

        <div className={styles.field}>
          <span className={styles.label}>{t('shared.fields.name')}</span>
          <Input
            fieldSize="sm"
            value={label}
            placeholder={onBreakpoint
              ? t('site.canvas.contextDialog.namePlaceholderViewport', { width: bpWidth || 0 })
              : t('site.canvas.contextDialog.namePlaceholder')}
            autoComplete="off"
            spellCheck={false}
            aria-label={t('site.canvas.contextDialog.displayNameAria')}
            onChange={(e) => setLabel(e.target.value)}
          />
        </div>

        {onBreakpoint ? (
          <>
            <div className={styles.field}>
              <span className={styles.label}>{t('site.canvas.contextDialog.frameWidth')}</span>
              <Input
                fieldSize="sm"
                type="number"
                inputMode="numeric"
                value={bpWidth}
                min={1}
                aria-label={t('site.canvas.contextDialog.frameWidthAria')}
                onChange={(e) => handleViewportWidthChange(Number(e.target.value))}
              />
            </div>
            <div className={styles.field}>
              <span className={styles.label}>{t('site.canvas.contextDialog.mediaQuery')}</span>
              <Input
                fieldSize="sm"
                value={bpMediaQuery}
                placeholder={t('site.canvas.contextDialog.mediaQueryPlaceholder')}
                autoComplete="off"
                spellCheck={false}
                aria-label={t('site.canvas.contextDialog.mediaQueryAria')}
                onChange={(e) => { setBpMediaQuery(e.target.value); setError(null) }}
              />
              <div className={styles.chips}>
                <Button
                  type="button"
                  size="micro"
                  variant={bpMediaQuery.trim() === defaultBreakpointMediaQuery(bpWidth) ? 'primary' : 'secondary'}
                  onClick={() => { setBpMediaQuery(defaultBreakpointMediaQuery(bpWidth)); setError(null) }}
                >
                  {t('site.canvas.contextDialog.maxWidth')}
                </Button>
                <Button
                  type="button"
                  size="micro"
                  variant={bpMediaQuery.trim() === `(min-width: ${bpWidth}px)` ? 'primary' : 'secondary'}
                  onClick={() => { setBpMediaQuery(`(min-width: ${bpWidth}px)`); setError(null) }}
                >
                  {t('site.canvas.contextDialog.minWidth')}
                </Button>
              </div>
            </div>
            <div className={styles.field}>
              <span className={styles.label}>{t('site.canvas.contextDialog.icon')}</span>
              <Select
                value={bpIcon}
                fieldSize="sm"
                aria-label={t('site.canvas.contextDialog.iconAria')}
                options={iconOptions}
                onChange={(e) => setBpIcon(e.target.value)}
              />
            </div>
            <div className={styles.toggleRow}>
              <span className={styles.label}>{t('site.canvas.contextDialog.previewFrame')}</span>
              <Switch
                checked={bpPreview}
                onCheckedChange={setBpPreview}
                aria-label={t('site.canvas.contextDialog.previewFrameAria')}
              />
            </div>
          </>
        ) : (
          <>
            <ConditionBuilder
              kind={segment as ConditionKind}
              query={query}
              onQueryChange={(q) => { setQuery(q); setError(null) }}
              name={containerName}
              onNameChange={setContainerName}
              range={range}
              onRangeChange={setRange}
            />
            {widthInMedia && (
              <p className={styles.hint} role="status">
                {t('site.canvas.contextDialog.viewportTip')}
              </p>
            )}
            {previewLabel && (
              <p className={styles.hint} role="status">
                {t('site.canvas.contextDialog.savesAs', { label: previewLabel })}
              </p>
            )}
          </>
        )}

        {error && <p role="alert" className={styles.error}>{error}</p>}
      </form>
    </Dialog>
  )
}
