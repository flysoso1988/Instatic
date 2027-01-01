/**
 * MediaPickerField — shared media-picker affordance.
 *
 * One reusable surface for "currently picked media + Change / Edit / Clear"
 * actions. Used by:
 *   - `MediaLibraryControl` (Image module's `src`, Video module's `poster`
 *     and `videoUrl`) — wraps below the Library/URL segmented control.
 *   - `ContentSettingsPanel` (post Featured media on the Content page).
 *
 * Visual contract: the empty state and the populated state have the **same**
 * shape (border-radius, border style, height, paddings) so the field never
 * shifts when the user picks/clears the asset. Previous design used a dashed
 * border for the empty state and a solid one when populated — inconsistent.
 *
 * The component is pure UI: callers own the picker modal and (optional)
 * MediaViewerWindow state. The component only emits `onBrowse` / `onEdit` /
 * `onClear` events.
 */
import { useT } from '@admin/i18n'
import { Button } from '@ui/components/Button'
import { ImagesSolidIcon } from 'pixel-art-icons/icons/images-solid'
import { EditSolidIcon } from 'pixel-art-icons/icons/edit-solid'
import { VideoSolidIcon } from 'pixel-art-icons/icons/video-solid'
import type { CmsMediaAsset } from '@core/persistence/cmsMedia'
import { blurHashToDataUrl, pickVariantUrl } from '@admin/pages/media/utils/variants'
import styles from './MediaPickerField.module.css'

type MediaPickerFieldKind = 'image' | 'video'

interface MediaPickerFieldProps {
  /** Currently resolved asset, or `null` when empty / not yet loaded. */
  asset: CmsMediaAsset | null
  /**
   * Whether the field carries a value even when no asset is resolved. Lets
   * the tile render a non-empty "Saved reference" state when the asset list
   * is still loading or the asset has been removed.
   */
  hasValue: boolean
  /**
   * Optional plain string fallback shown under the filename when there is a
   * value but no resolved asset (e.g. a saved publicPath or a media ID).
   */
  fallbackLabel?: string
  /** Optional fallback secondary line, defaults to "Saved reference". */
  fallbackHint?: string
  /** Media kind — drives the empty-state icon and labels. */
  mediaKind: MediaPickerFieldKind
  /**
   * Human label for the subject of the picker. Used to construct button
   * labels and aria-labels: "Change {subjectLabel}", "Clear {subjectLabel}",
   * "No {subjectLabel} selected". Defaults to the mediaKind ("image" or
   * "video").
   */
  subjectLabel?: string
  /** Open the picker modal. Always shown. */
  onBrowse: () => void
  /** Open the viewer to edit alt / caption / tags / file. Omit to hide. */
  onEdit?: () => void
  /** Clear the picked value. Omit to hide. */
  onClear?: () => void
  disabled?: boolean
  /**
   * Override for the empty-state browse button label (both visible text and
   * `aria-label`). Defaults to a visible "Browse library…" with an
   * `aria-label` of "Browse {subject} library" so the screen-reader hint
   * carries the kind. Passing an explicit value uses it for both.
   */
  chooseLabel?: string
  /**
   * Override for the populated-state browse button label. Defaults to
   * "Change {subject}" for both visible text and `aria-label`.
   */
  changeLabel?: string
}

export function MediaPickerField({
  asset,
  hasValue,
  fallbackLabel,
  fallbackHint,
  mediaKind,
  subjectLabel,
  onBrowse,
  onEdit,
  onClear,
  disabled = false,
  chooseLabel,
  changeLabel,
}: MediaPickerFieldProps) {
  const t = useT()
  const subject = subjectLabel ?? t(mediaKind === 'image' ? 'media.picker.subjectImage' : 'media.picker.subjectVideo')
  const resolvedFallbackHint = fallbackHint ?? t('media.picker.savedReference')
  const populated = asset !== null || hasValue
  const showEdit = populated && Boolean(asset) && Boolean(onEdit)
  const showClear = populated && Boolean(onClear)

  // Visible text + aria-label for the browse button. When a label override
  // is provided, it's used for both. Otherwise: visible text keeps the
  // historical "Browse library…" copy for the empty state (it reads better
  // in a tight property panel) while the aria-label carries the kind, so
  // screen readers still announce "Browse image library" / "Browse video
  // library" / "Browse featured media library".
  const browseVisible = populated
    ? (changeLabel ?? t('media.picker.change', { subject }))
    : (chooseLabel ?? t('media.picker.browseLibrary'))
  const browseAria = populated
    ? (changeLabel ?? t('media.picker.change', { subject }))
    : (chooseLabel ?? t('media.picker.browseAria', { subject }))

  // Whole-tile click target. When populated and an `onEdit` is wired, the
  // tile opens the viewer (edit alt/caption/tags); otherwise — including
  // every empty/unresolved state — it opens the picker so the author can
  // pick a different (or first) asset without hunting for the action
  // button. The tile keeps a distinct accessible name from the action
  // button so screen-reader / test queries that target one don't
  // accidentally pick up the other.
  const onTileClick = asset && onEdit ? onEdit : onBrowse
  const tileAria = asset && onEdit
    ? t('media.picker.editInViewer', { name: asset.filename })
    : t('media.picker.openLibrary', { subject })
  const tileTooltip = asset && onEdit
    ? t('media.picker.editTooltip')
    : t(populated ? 'media.picker.openLibraryTooltipDifferent' : 'media.picker.openLibraryTooltipPick', { subject })

  return (
    <div className={styles.field}>
      <PickedTile
        asset={asset}
        hasValue={hasValue}
        fallbackLabel={fallbackLabel}
        fallbackHint={resolvedFallbackHint}
        mediaKind={mediaKind}
        subjectLabel={subject}
        onClick={disabled ? null : onTileClick}
        ariaLabel={tileAria}
        tooltip={tileTooltip}
      />
      <div className={styles.actions}>
        <Button
          variant="secondary"
          size="sm"
          disabled={disabled}
          onClick={onBrowse}
          aria-label={browseAria}
        >
          <ImagesSolidIcon size={13} />
          <span>{browseVisible}</span>
        </Button>
        {showEdit && onEdit && (
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={onEdit}
            aria-label={t('media.picker.editSubjectInViewer', { subject })}
            tooltip={t('media.picker.editAssetTooltip')}
          >
            <EditSolidIcon size={13} />
            <span>{t('common.edit')}</span>
          </Button>
        )}
        {showClear && onClear && (
          <Button
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={onClear}
            aria-label={t('media.picker.clear', { subject })}
          >
            {t('media.picker.clearLabel')}
          </Button>
        )}
      </div>
    </div>
  )
}

interface PickedTileProps {
  asset: CmsMediaAsset | null
  hasValue: boolean
  fallbackLabel?: string
  fallbackHint: string
  mediaKind: MediaPickerFieldKind
  subjectLabel: string
  /**
   * Click handler — when set, the tile renders as a Button primitive. When
   * null, the tile is a non-interactive `<div>` (used when the field is
   * disabled).
   */
  onClick: (() => void) | null
  /** Accessible name for the tile button. */
  ariaLabel: string
  /** Hover tooltip text. */
  tooltip: string
}

function PickedTile({
  asset,
  hasValue,
  fallbackLabel,
  fallbackHint,
  mediaKind,
  subjectLabel,
  onClick,
  ariaLabel,
  tooltip,
}: PickedTileProps) {
  const t = useT()
  // Build the tile's inner content for the current state. The empty,
  // fallback, and populated branches all produce the same outer shell
  // (thumb + meta column) — only the inner text and the thumb contents
  // differ. The shell is then rendered as either a Button primitive
  // (clickable) or a `<div>` (disabled), keeping a single source of truth
  // for the layout.
  let body: React.ReactNode
  if (!asset && !hasValue) {
    // Empty.
    body = (
      <>
        <span className={styles.thumb} aria-hidden="true">
          {mediaKind === 'image' ? <ImagesSolidIcon size={18} /> : <VideoSolidIcon size={18} />}
        </span>
        <span className={styles.meta}>
          <span className={styles.empty}>{t('media.picker.noneSelected', { subject: subjectLabel })}</span>
        </span>
      </>
    )
  } else if (!asset) {
    // Fallback: value saved but asset not yet resolved (loading or deleted).
    body = (
      <>
        <span className={styles.thumb} aria-hidden="true">
          {mediaKind === 'image' ? <ImagesSolidIcon size={18} /> : <VideoSolidIcon size={18} />}
        </span>
        <span className={styles.meta}>
          <span className={styles.name}>{fallbackLabel ?? t('media.picker.unresolved', { subject: subjectLabel })}</span>
          <span className={styles.sub}>{fallbackHint}</span>
        </span>
      </>
    )
  } else {
    // Populated.
    const thumbUrl = mediaKind === 'image' || asset.mimeType.startsWith('image/')
      ? pickVariantUrl(asset, 48)
      : null
    const blurUrl = thumbUrl ? blurHashToDataUrl(asset.blurHash) : null
    const thumbStyle = blurUrl
      ? ({ backgroundImage: `url(${blurUrl})`, backgroundSize: 'cover' } as React.CSSProperties)
      : undefined
    const dimensions = asset.width && asset.height ? `${asset.width} × ${asset.height}` : null
    const subParts = [asset.mimeType, formatBytes(asset.sizeBytes), dimensions]
      .filter(Boolean)
      .join(' · ')
    body = (
      <>
        <span className={styles.thumb} aria-hidden="true" style={thumbStyle}>
          {thumbUrl ? (
            <img src={thumbUrl} alt="" loading="lazy" decoding="async" />
          ) : (
            <VideoSolidIcon size={18} />
          )}
        </span>
        <span className={styles.meta}>
          <span className={styles.name}>{asset.filename}</span>
          {subParts && <span className={styles.sub}>{subParts}</span>}
        </span>
      </>
    )
  }

  if (onClick) {
    return (
      <Button
        variant="ghost"
        size="sm"
        shape="flush"
        align="start"
        className={styles.tileClickable}
        onClick={onClick}
        aria-label={ariaLabel}
        tooltip={tooltip}
      >
        {body}
      </Button>
    )
  }

  return <div className={styles.tile}>{body}</div>
}

function formatBytes(sizeBytes: number): string {
  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) return ''
  if (sizeBytes < 1024) return `${sizeBytes} B`
  if (sizeBytes < 1024 * 1024) return `${Math.round(sizeBytes / 102.4) / 10} KB`
  return `${Math.round(sizeBytes / 1024 / 102.4) / 10} MB`
}
