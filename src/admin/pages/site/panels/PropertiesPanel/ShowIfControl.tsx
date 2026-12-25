/**
 * ShowIfControl: render an element only when a query parameter of the page
 * address, or a field of the loop item (or entry), passes a test.
 *
 * The condition lives on the node as the `showIf` prop and is applied on the
 * server (`@core/templates` → `showIfAllows`). It sits beside the "Show to"
 * rule in the Visibility view; an element renders only when both pass. It
 * protects nothing: anyone can add a query string to an address.
 */
import { useEffect, useId, useRef, useState } from 'react'
import {
  readShowIf,
  SHOW_IF_NAME_REGEX,
  SHOW_IF_PROP_KEY,
  SHOW_IF_VALUE_MAX_LENGTH,
  subtreeHasOutlet,
  type ShowIfSource,
  type ShowIfTest,
} from '@core/templates'
import { selectActiveCanvasPage, useEditorStore } from '@site/store/store'
import { Input } from '@ui/components/Input'
import { Select } from '@ui/components/Select'
import { useT, type TranslationKey } from '@admin/i18n'
import styles from './ShowIfControl.module.css'

type SourceChoice = 'always' | ShowIfSource

const SOURCE_OPTIONS: Array<{ value: SourceChoice; labelKey: TranslationKey }> = [
  { value: 'always', labelKey: 'site.properties.showIf.source.always' },
  { value: 'query', labelKey: 'site.properties.showIf.source.query' },
  { value: 'entry', labelKey: 'site.properties.showIf.source.entry' },
]

const TEST_OPTIONS: Array<{ value: ShowIfTest; labelKey: TranslationKey }> = [
  { value: 'equals', labelKey: 'site.properties.showIf.test.equals' },
  { value: 'notEquals', labelKey: 'site.properties.showIf.test.notEquals' },
  { value: 'filled', labelKey: 'site.properties.showIf.test.filled' },
  { value: 'empty', labelKey: 'site.properties.showIf.test.empty' },
]

const NAME_PLACEHOLDER: Record<ShowIfSource, string> = {
  query: 'commerce',
  entry: 'status',
}

const HINT_KEYS: Record<SourceChoice, TranslationKey> = {
  always: 'site.properties.showIf.hint.always',
  query: 'site.properties.showIf.hint.query',
  entry: 'site.properties.showIf.hint.entry',
}

/** What the author is editing: the stored condition, readable or not. */
interface Draft {
  source: ShowIfSource
  name: string
  test: ShowIfTest
  value: string
}

function readDraft(raw: unknown): Draft | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (r.source !== 'query' && r.source !== 'entry') return null
  const test = TEST_OPTIONS.some((option) => option.value === r.test) ? (r.test as ShowIfTest) : 'equals'
  return {
    source: r.source,
    name: typeof r.name === 'string' ? r.name : '',
    test,
    value: typeof r.value === 'string' ? r.value : '',
  }
}

function isSourceChoice(value: string): value is SourceChoice {
  return SOURCE_OPTIONS.some((option) => option.value === value)
}

function isTest(value: string): value is ShowIfTest {
  return TEST_OPTIONS.some((option) => option.value === value)
}

/**
 * A text field that edits a local draft and saves it on blur or Enter, so a
 * condition is one store write (one undo step) per edit, not one per key.
 *
 * The parent keys it by the node it edits. A change of the stored value from
 * outside (undo, a collaborator) replaces the draft. Selecting another
 * element on the canvas does not blur the field (the canvas keeps focus
 * where it is), so a draft still pending when the field goes away is saved
 * then, through the `onCommit` of the node it was typed for.
 */
function DraftInput({
  id,
  value,
  placeholder,
  disabled,
  normalize,
  onCommit,
}: {
  id: string
  value: string
  placeholder: string
  disabled: boolean
  normalize?: (raw: string) => string
  onCommit: (next: string) => void
}) {
  const [draft, setDraft] = useState(value)
  const [stored, setStored] = useState(value)
  if (value !== stored) {
    setStored(value)
    setDraft(value)
  }
  // Read by the unmount save, which must see the last draft and the last
  // commit target of THIS field, not of whatever is selected by then.
  const pending = useRef({ draft, value, onCommit, normalize })
  useEffect(() => {
    pending.current = { draft, value, onCommit, normalize }
  })

  function commit() {
    const next = normalize ? normalize(draft) : draft
    if (next !== value) onCommit(next)
  }

  useEffect(() => () => {
    const last = pending.current
    const next = last.normalize ? last.normalize(last.draft) : last.draft
    if (next !== last.value) last.onCommit(next)
  }, [])

  return (
    <Input
      id={id}
      fieldSize="sm"
      value={draft}
      placeholder={placeholder}
      disabled={disabled}
      onChange={(event) => setDraft(event.currentTarget.value)}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') commit()
      }}
    />
  )
}

function needsValue(test: ShowIfTest): boolean {
  return test === 'equals' || test === 'notEquals'
}

export function ShowIfControl({
  nodeId,
  props,
  readOnly,
}: {
  nodeId: string
  props: Record<string, unknown>
  readOnly: boolean
}) {
  const t = useT()
  const updateNodeProps = useEditorStore((s) => s.updateNodeProps)
  // An element that holds the page or entry outlet can carry a condition:
  // a query condition makes it a fragment rendered with the page inside it.
  // The page content then loads after the page itself, which the hint says.
  const holdsOutlet = useEditorStore((s) => {
    const page = selectActiveCanvasPage(s)
    return page ? subtreeHasOutlet(page.nodes, nodeId) : false
  })
  const pageId = useEditorStore((s) => selectActiveCanvasPage(s)?.id)
  const sourceId = useId()
  const nameId = useId()
  const testId = useId()
  const valueId = useId()
  const draft = readDraft(props[SHOW_IF_PROP_KEY])
  const rule = readShowIf(props)
  const choice: SourceChoice = draft?.source ?? 'always'

  // An unfinished condition (no name yet) is stored as typed; the publisher
  // reads it as "never", which is the safe side, and the hint says so.
  function save(next: Draft | undefined) {
    // A pending field can unmount after its node was deleted, a different
    // document was opened, or another editor already replaced its condition.
    const page = selectActiveCanvasPage(useEditorStore.getState())
    const node = page?.nodes[nodeId]
    if (!node || page?.id !== pageId || node.props[SHOW_IF_PROP_KEY] !== props[SHOW_IF_PROP_KEY]) return
    updateNodeProps(nodeId, {
      [SHOW_IF_PROP_KEY]: next
        ? {
            source: next.source,
            name: next.name,
            test: next.test,
            ...(needsValue(next.test) ? { value: next.value } : {}),
          }
        : undefined,
    })
  }

  function pickSource(next: SourceChoice) {
    if (next === 'always') save(undefined)
    else save({ source: next, name: draft?.name ?? '', test: draft?.test ?? 'equals', value: draft?.value ?? '' })
  }

  const nameIsValid = draft !== null && SHOW_IF_NAME_REGEX.test(draft.name)
  const valueTooLong = draft !== null && needsValue(draft.test) && draft.value.length > SHOW_IF_VALUE_MAX_LENGTH
  const unreadable = t('site.properties.showIf.unreadable')
  const problem = draft === null
    ? (rule === 'never' ? unreadable : null)
    : draft.name === ''
      ? t('site.properties.showIf.nameRequired')
      : !nameIsValid
        ? t('site.properties.showIf.nameInvalid')
        : valueTooLong
          ? t('site.properties.showIf.valueTooLong', { max: SHOW_IF_VALUE_MAX_LENGTH })
          : rule === 'never'
            ? unreadable
            : null
  const outletNote = holdsOutlet && draft?.source === 'query'
    ? ` ${t('site.properties.showIf.outletNote')}`
    : ''
  const hint = problem ?? `${t(HINT_KEYS[choice])}${outletNote}`
  const locked = readOnly

  return (
    <section className={styles.root} aria-label={t('site.properties.showIf.aria')} data-testid="show-if-control">
      <label htmlFor={sourceId} className={styles.label}>{t('site.properties.showIf.showIf')}</label>
      <Select
        id={sourceId}
        fieldSize="sm"
        value={draft === null && rule === 'never' ? '' : choice}
        options={SOURCE_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
        disabled={locked}
        onChange={(event) => {
          const next = event.currentTarget.value
          if (isSourceChoice(next)) pickSource(next)
        }}
      />
      {draft && (
        <>
          <label htmlFor={nameId} className={styles.label}>
            {draft.source === 'query'
              ? t('site.properties.showIf.parameter')
              : t('site.properties.showIf.field')}
          </label>
          <DraftInput
            key={`${pageId}:${nodeId}:name`}
            id={nameId}
            value={draft.name}
            placeholder={NAME_PLACEHOLDER[draft.source]}
            disabled={locked}
            normalize={(raw) => raw.trim()}
            onCommit={(name) => save({ ...draft, name })}
          />
          <label htmlFor={testId} className={styles.label}>{t('site.properties.showIf.testLabel')}</label>
          <Select
            id={testId}
            fieldSize="sm"
            value={draft.test}
            options={TEST_OPTIONS.map((option) => ({ value: option.value, label: t(option.labelKey) }))}
            disabled={locked}
            onChange={(event) => {
              const next = event.currentTarget.value
              if (isTest(next)) save({ ...draft, test: next })
            }}
          />
          {needsValue(draft.test) && (
            <>
              <label htmlFor={valueId} className={styles.label}>{t('site.properties.showIf.value')}</label>
              <DraftInput
                key={`${pageId}:${nodeId}:value`}
                id={valueId}
                value={draft.value}
                placeholder={draft.source === 'query' ? 'plan_changed' : 'active'}
                disabled={locked}
                onCommit={(value) => save({ ...draft, value })}
              />
            </>
          )}
        </>
      )}
      <p className={styles.hint} data-tone={problem ? 'danger' : undefined}>
        {hint}
      </p>
    </section>
  )
}
