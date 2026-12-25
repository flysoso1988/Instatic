/**
 * Templates: the wording of each email the site sends. A template is a
 * subject and a body, with `{variables}` filled in at send time.
 *
 * It is edited the way a post is: the same TipTap editor, with the same
 * Write / Live switch in the top-left corner. Live edits the email in place
 * inside the layout it is sent in; Write is the bare writing surface. "Send
 * test" shows the email with sample values, rendered by the same code the
 * server sends with.
 */
import { Alert } from '@ui/components/Alert'
import { useId, useRef, useState } from 'react'
import { useAsyncResource } from '@admin/lib/useAsyncResource'
import { useCurrentAdminUser } from '@admin/sessionContext'
import { ContentModeToggle } from '@admin/pages/content/components/ContentModeToggle/ContentModeToggle'
import { TiptapBodyEditor, type TiptapBodyEditorHandle } from '@admin/pages/content/TiptapBodyEditor'
import { StepUpCancelledMessage, useStepUp } from '@admin/shared/StepUp'
import { TemplateNavigation } from './TemplateNavigation'
import { WorkspaceSection } from '@admin/shared/SettingsWorkspace/WorkspaceSection'
import ws from '@admin/shared/SettingsWorkspace/SettingsWorkspace.module.css'
import { t as translateNow, useT } from '@admin/i18n'
import { Switch } from '@ui/components/Switch'
import { Button } from '@ui/components/Button'
import { ContextMenu, ContextMenuItem } from '@ui/components/ContextMenu'
import { Dialog } from '@ui/components/Dialog'
import { Input } from '@ui/components/Input'
import { pushToast } from '@ui/components/Toast'
import { BracesIcon } from 'pixel-art-icons/icons/braces'
import { FileTextSolidIcon } from 'pixel-art-icons/icons/file-text-solid'
import { SendSolidIcon } from 'pixel-art-icons/icons/send-solid'
import {
  MAIL_ADDRESS_PATTERN,
  renderMailTemplate,
  sampleMailVariables,
  unknownMailVariables,
  type MailTemplate,
} from '@core/mail'
import {
  listCmsMailTemplates,
  resetCmsMailTemplate,
  saveCmsMailTemplate,
  setCmsMailTemplateSending,
  testCmsMailTemplate,
} from '@core/persistence'
import { getErrorMessage } from '@core/utils/errorMessage'
import styles from '../EmailPage.module.css'

const ADDRESS_RE = new RegExp(MAIL_ADDRESS_PATTERN)

function isCancelledStepUp(err: unknown): boolean {
  return err instanceof Error && err.message === StepUpCancelledMessage
}

export function TemplatesTab({ initialKey }: { initialKey: string | null }) {
  const t = useT()
  const { data, loading, error, refresh } = useAsyncResource(
    (signal) => listCmsMailTemplates(signal),
    [],
    { fallbackError: t('email.templates.loadError') },
  )
  const [selectedKey, setSelectedKey] = useState<string | null>(initialKey)
  // A save or reset returns the fresh template; keep it so the list and the
  // editor agree without waiting for a reload.
  const [updated, setUpdated] = useState<Record<string, MailTemplate>>({})

  const templates = (data ?? []).map((template) => updated[template.key] ?? template)
  const selected = templates.find((template) => template.key === selectedKey) ?? templates[0]

  return (
    <WorkspaceSection title={t('email.templates.title')}>
      {error && <Alert tone="danger">{error}</Alert>}
      {loading && templates.length === 0 && <p className={ws.emptyState}>{t('email.templates.loading')}</p>}
      {selected && (
        <div className={styles.templatesLayout}>
          <TemplateNavigation templates={templates} selectedKey={selected.key} onSelect={setSelectedKey} />
          <TemplateEditor
            key={`${selected.key}:${selected.customised}:${selected.subject.length}:${selected.body.length}`}
            template={selected}
            onSaved={(template) => {
              setUpdated((current) => ({ ...current, [template.key]: template }))
              refresh()
            }}
          />
        </div>
      )}
    </WorkspaceSection>
  )
}

type Mode = 'write' | 'live'

function TemplateEditor({
  template,
  onSaved,
}: {
  template: MailTemplate
  onSaved: (template: MailTemplate) => void
}) {
  const t = useT()
  const user = useCurrentAdminUser()
  const { runStepUp } = useStepUp()
  const subjectId = useId()
  const testId = useId()
  const editorRef = useRef<TiptapBodyEditorHandle>(null)
  const subjectRef = useRef<HTMLInputElement>(null)
  const [subject, setSubject] = useState(template.subject)
  const [body, setBody] = useState(template.body)
  // The editor is remounted when the mode changes; `mounted.markdown` is the
  // body it starts from, so nothing typed in one mode is lost in the other.
  const [mounted, setMounted] = useState<{ mode: Mode; markdown: string }>({ mode: 'live', markdown: template.body })
  const [lastFocus, setLastFocus] = useState<'subject' | 'body'>('body')
  const [variableMenu, setVariableMenu] = useState<DOMRect | null>(null)
  const [testOpen, setTestOpen] = useState(false)
  const [busy, setBusy] = useState<'save' | 'reset' | 'test' | 'sending' | null>(null)
  const [testTo, setTestTo] = useState(user?.email ?? '')

  const mode = mounted.mode
  const dirty = subject !== template.subject || body !== template.body
  const samples = sampleMailVariables(template.variables)
  const unknown = unknownMailVariables(`${subject}\n${body}`, template.variables)
  const preview = renderMailTemplate({ key: template.key, subject, body, variables: template.variables }, samples)
  const unknownNames = unknown.map((name) => `{${name}}`).join(', ')
  const refusedNames = preview.refused.map((name) => `{${name}}`).join(', ')
  const saveProblem = !subject.trim()
    ? t('email.templates.problems.subject')
    : !body.trim()
      ? t('email.templates.problems.body')
      : unknown.length > 0
        ? t('email.templates.problems.unknownVariable', { names: unknownNames })
        : preview.refused.length > 0
          ? t('email.templates.problems.refused', { names: refusedNames })
        : dirty ? null : t('email.templates.problems.noChanges')

  function insertVariable(name: string) {
    const token = `{${name}}`
    if (lastFocus === 'subject') {
      const input = subjectRef.current
      const at = input?.selectionStart ?? subject.length
      setSubject(`${subject.slice(0, at)}${token}${subject.slice(input?.selectionEnd ?? at)}`)
      input?.focus()
    } else {
      editorRef.current?.insertText(token)
    }
    setVariableMenu(null)
  }

  async function handleSave() {
    setBusy('save')
    try {
      onSaved(await runStepUp(() => saveCmsMailTemplate(template.key, { subject: subject.trim(), body })))
      pushToast({ kind: 'success', title: translateNow('email.templates.saved', { label: template.label }) })
    } catch (err) {
      if (isCancelledStepUp(err)) return
      console.error('[TemplatesTab] save failed:', err)
      pushToast({
        kind: 'error',
        title: translateNow('email.templates.saveFailed'),
        body: getErrorMessage(err, translateNow('email.unknownError')),
      })
    } finally {
      setBusy(null)
    }
  }

  async function handleSending(sendingEnabled: boolean) {
    setBusy('sending')
    try {
      onSaved(await runStepUp(() => setCmsMailTemplateSending(template.key, sendingEnabled)))
    } catch (err) {
      if (isCancelledStepUp(err)) return
      console.error('[TemplatesTab] changing sending failed:', err)
      pushToast({
        kind: 'error',
        title: translateNow('email.templates.sendingFailed'),
        body: getErrorMessage(err, translateNow('email.unknownError')),
      })
    } finally {
      setBusy(null)
    }
  }

  async function handleReset() {
    setBusy('reset')
    try {
      onSaved(await runStepUp(() => resetCmsMailTemplate(template.key)))
      pushToast({ kind: 'success', title: translateNow('email.templates.resetDone', { label: template.label }) })
    } catch (err) {
      if (isCancelledStepUp(err)) return
      console.error('[TemplatesTab] reset failed:', err)
      pushToast({
        kind: 'error',
        title: translateNow('email.templates.resetFailed'),
        body: getErrorMessage(err, translateNow('email.unknownError')),
      })
    } finally {
      setBusy(null)
    }
  }

  async function handleTest() {
    setBusy('test')
    try {
      const status = await testCmsMailTemplate(template.key, testTo.trim())
      setTestOpen(false)
      pushToast(
        status === 'captured'
          ? { kind: 'success', title: translateNow('email.test.capturedTitle'), body: translateNow('email.test.capturedBody') }
          : {
              kind: 'success',
              title: translateNow('email.test.sentTitle'),
              body: translateNow('email.test.sentBody', { email: testTo.trim() }),
            },
      )
    } catch (err) {
      console.error('[TemplatesTab] test send failed:', err)
      pushToast({
        kind: 'error',
        title: translateNow('email.templates.testFailed'),
        body: getErrorMessage(err, translateNow('email.unknownError')),
      })
    } finally {
      setBusy(null)
    }
  }

  const subjectField = (
    <input
      ref={subjectRef}
      id={subjectId}
      className={styles.subjectInput}
      value={subject}
      onChange={(event) => setSubject(event.currentTarget.value)}
      onFocus={() => setLastFocus('subject')}
      maxLength={200}
      placeholder={t('email.templates.subject')}
      aria-label={t('email.templates.subject')}
    />
  )
  const bodyEditor = (
    <div onFocusCapture={() => setLastFocus('body')}>
      <TiptapBodyEditor
        key={mode}
        markdown={mounted.markdown}
        editorRef={editorRef}
        onChange={setBody}
        onInsertDataToken={() => setVariableMenu(subjectRef.current?.getBoundingClientRect() ?? null)}
        ariaLabel={t('email.templates.bodyLabel')}
      />
    </div>
  )

  return (
    <article className={styles.templateEditor} aria-labelledby="template-detail-title">
      <header className={ws.credentialDetailHeader}>
        <div className={ws.credentialDetailIdentity}>
          <span className={ws.providerMark} data-size="lg" aria-hidden="true">
            <FileTextSolidIcon size={22} />
          </span>
          <div>
            <div className={ws.credentialTitleRow}>
              <h2 id="template-detail-title">{template.label}</h2>
            </div>
            <p>{template.description}</p>
          </div>
        </div>
        <div className={styles.headerActions}>
          <Switch className={styles.sendingSwitch} checked={template.sendingEnabled} onCheckedChange={handleSending} disabled={busy !== null}>
            {t('email.templates.sending')}
          </Switch>
          {template.customised && (
            <Button type="button" variant="ghost" size="md" onClick={() => void handleReset()} disabled={busy !== null} busy={busy === 'reset'}>
              {t('email.templates.reset')}
            </Button>
          )}
          <Button type="button" variant="secondary" size="md" onClick={() => setTestOpen(true)} disabled={busy !== null || !template.sendingEnabled}>
            <SendSolidIcon size={14} aria-hidden="true" />
            <span>{t('email.actions.sendTest')}</span>
          </Button>
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={() => void handleSave()}
            disabled={saveProblem !== null || busy !== null}
            busy={busy === 'save'}
            tooltip={saveProblem ?? undefined}
          >
            {t('email.templates.save')}
          </Button>
        </div>
      </header>

      <div className={styles.canvas} data-mode={mode}>
        <ContentModeToggle
          mode={mode}
          onChange={(next) => setMounted({ mode: next, markdown: body })}
        />
        <div className={styles.canvasTools}>
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={(event) => setVariableMenu(event.currentTarget.getBoundingClientRect())}
            tooltip={lastFocus === 'subject' ? t('email.templates.insertIntoSubject') : t('email.templates.insertIntoBody')}
          >
            <BracesIcon size={13} aria-hidden="true" />
            <span>{t('email.templates.insertVariable')}</span>
          </Button>
        </div>

        {mode === 'live' ? (
          <div className={styles.emailStage}>
            <div className={styles.emailCard}>
              <div className={styles.emailSubjectRow}>{subjectField}</div>
              {bodyEditor}
            </div>
            <p className={styles.emailFooter}>{samples['site.name']}</p>
          </div>
        ) : (
          <div className={styles.writeStage}>
            {subjectField}
            {bodyEditor}
          </div>
        )}
      </div>

      {template.wordingProblem !== null && !dirty && (
        <p className={styles.warning} role="alert">
          {t('email.templates.wordingNotUsedBefore')} {template.wordingProblem} {t('email.templates.wordingNotUsedAfter')}
        </p>
      )}
      {unknown.length > 0 && (
        <p className={styles.warning} role="status">
          {t(unknown.length === 1 ? 'email.templates.unknownSingle' : 'email.templates.unknownMany', { names: unknownNames })}{' '}
          <code>{'\\{'}</code> {t('email.templates.unknownAfter')}
        </p>
      )}
      {preview.refused.length > 0 && (
        <p className={styles.warning} role="status">
          {t(preview.refused.length === 1 ? 'email.templates.refusedSingle' : 'email.templates.refusedMany', { names: refusedNames })}
        </p>
      )}

      {variableMenu && (
        <ContextMenu
          x={variableMenu.left}
          y={variableMenu.bottom + 6}
          width={300}
          minWidth={300}
          ariaLabel={t('email.templates.variableMenuLabel')}
          onClose={() => setVariableMenu(null)}
        >
          {template.variables.map((variable) => (
            <ContextMenuItem key={variable.name} onClick={() => insertVariable(variable.name)}>
              <span className={styles.variableLabel}>{variable.label}</span>
              <code className={styles.variableToken}>{`{${variable.name}}`}</code>
            </ContextMenuItem>
          ))}
        </ContextMenu>
      )}

      {testOpen && (
        <Dialog
          open
          onClose={() => setTestOpen(false)}
          title={t('email.test.dialogTitle')}
          size="lg"
          footer={(
            <>
              <Button type="button" variant="secondary" size="sm" onClick={() => setTestOpen(false)} disabled={busy === 'test'}>
                {t('common.cancel')}
              </Button>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => void handleTest()}
                disabled={dirty || !ADDRESS_RE.test(testTo.trim())}
                busy={busy === 'test'}
              >
                {t('email.actions.sendTest')}
              </Button>
            </>
          )}
        >
          <div className={styles.testDialog}>
            <div className={styles.field}>
              <label htmlFor={testId}>{t('email.test.sendTo')}</label>
              <Input id={testId} type="email" value={testTo} onChange={(event) => setTestTo(event.currentTarget.value)} placeholder="you@example.com" />
              <p className={styles.hint}>
                {dirty
                  ? t('email.templates.testHintDirty')
                  : t('email.templates.testHint')}
              </p>
            </div>
            <div className={styles.previewFrame}>
              <p className={styles.previewSubject}>{preview.subject}</p>
              <iframe className={styles.previewBody} title={t('email.templates.previewTitle')} sandbox="" srcDoc={preview.html} />
            </div>
          </div>
        </Dialog>
      )}
    </article>
  )
}
