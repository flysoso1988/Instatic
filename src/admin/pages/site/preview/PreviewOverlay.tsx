/**
 * PreviewOverlay — full-screen in-browser preview of the current draft page.
 *
 * Builds the active in-memory draft through the authenticated runtime-preview
 * endpoint, then renders the result into a sandboxed <iframe>. The server path
 * owns request-time concerns such as loop and media prefetch, keeping Preview
 * aligned with the public renderer without publishing the draft.
 *
 * Accessibility (Guideline #225 / WCAG 2.1 AA):
 * - role="dialog" + aria-modal="true"
 * - Focus trapped: close button receives focus on open, returned on close
 * - Esc closes the overlay
 * - Backdrop click closes the overlay
 *
 * Security:
 * - iframe uses sandbox="" — all sandboxing restrictions applied
 *
 * data-testid="preview-overlay" and data-testid="preview-iframe" for Playwright
 */

import { useEffect, useRef } from 'react'
import { t as translateNow, useT } from '@admin/i18n'
import type { Page, SiteDocument } from '@core/page-tree'
import type { TemplateRenderDataContext } from '@core/templates/dynamicBindings'
import { useEditorStore, selectActivePage } from '@site/store/store'
import { useTemplatePreviewContext } from '@site/hooks/useTemplatePreviewContext'
import { EyeSolidIcon } from 'pixel-art-icons/icons/eye-solid'
import { CloseIcon } from 'pixel-art-icons/icons/close'
import { Button } from '@ui/components/Button'
import { EmptyState } from '@ui/components/EmptyState'
import { pushToast } from '@ui/components/Toast'
import { useRuntimePreviewDocument } from './useRuntimePreviewDocument'
import styles from './PreviewOverlay.module.css'

interface PreviewDocumentProps {
  site: SiteDocument
  page: Page
  templatePreviewContext: TemplateRenderDataContext | undefined
}

function PreviewDocument({ site, page, templatePreviewContext }: PreviewDocumentProps) {
  const t = useT()
  const reportedErrorRef = useRef<string | null>(null)
  const { html, error, refresh } = useRuntimePreviewDocument(
    site,
    page,
    templatePreviewContext,
  )

  useEffect(() => {
    if (!error) {
      reportedErrorRef.current = null
      return
    }
    if (reportedErrorRef.current === error) return
    reportedErrorRef.current = error
    pushToast({
      kind: 'error',
      title: translateNow('site.preview.toastTitle'),
      body: error,
      location: 'preview-overlay',
    })
  }, [error])

  if (error) {
    return (
      <EmptyState
        variant="centered"
        title={t('site.preview.unavailable')}
        description={error}
        action={<Button variant="secondary" onClick={refresh}>{t('site.preview.retry')}</Button>}
        role="alert"
        data-testid="preview-error"
      />
    )
  }

  if (!html) {
    return (
      <EmptyState
        variant="centered"
        title={t('site.preview.building')}
        description={t('site.preview.buildingDescription')}
        data-testid="preview-loading"
      />
    )
  }

  return (
    <iframe
      srcDoc={html}
      sandbox=""
      title={t('site.preview.iframeTitle', { title: page.title })}
      data-testid="preview-iframe"
      className={styles.iframe}
    />
  )
}

export function PreviewOverlay() {
  const t = useT()
  const open = useEditorStore((s) => s.previewOpen)
  const closePreview = useEditorStore((s) => s.closePreview)
  const site = useEditorStore((s) => s.site)
  const activePage = useEditorStore(selectActivePage)
  const { context: templatePreviewContext } = useTemplatePreviewContext(activePage)

  const closeBtnRef = useRef<HTMLButtonElement>(null)
  const triggerRef = useRef<HTMLElement | null>(null)

  // Focus management
  useEffect(() => {
    if (open) {
      if (document.activeElement instanceof HTMLElement) {
        triggerRef.current = document.activeElement
      }
      requestAnimationFrame(() => closeBtnRef.current?.focus())
    } else {
      triggerRef.current?.focus()
      triggerRef.current = null
    }
  }, [open])

  // Esc closes the overlay
  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      closePreview()
    }
  }

  if (!open || !site || !activePage) return null

  return (
    <>
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={closePreview}
        className={styles.backdrop}
      />

      {/* Dialog wrapper */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t('site.preview.dialogLabel')}
        data-testid="preview-overlay"
        onKeyDown={handleKeyDown}
        className={styles.dialogWrapper}
      >
        {/* Inner card */}
        <div className={styles.card}>
          {/* ── Header bar ──────────────────────────────────────────────── */}
          <div className={styles.header}>
            <EyeSolidIcon size={14} color="var(--text-muted)" className={styles.headerIcon} />
            <span className={styles.headerTitle}>
              {t('site.preview.headerTitle', { title: activePage.title })}
            </span>

            {/* Close button */}
            <Button
              ref={closeBtnRef}
              variant="ghost"
              size="lg"
              onClick={closePreview}
              aria-label={t('site.preview.closeLabel')}
            >
              <CloseIcon size={12} color="currentColor" aria-hidden="true" />
              {t('common.close')}
            </Button>
          </div>

          {/* ── Sandboxed server-built preview ─────────────────────────── */}
          <div className={styles.previewContent}>
            <PreviewDocument
              site={site}
              page={activePage}
              templatePreviewContext={templatePreviewContext}
            />
          </div>
        </div>
      </div>
    </>
  )
}
