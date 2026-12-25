import { useEffect, useRef } from 'react'
import { canWriteMedia } from '@admin/access'
import { useAuthenticatedAdminUser } from '@admin/sessionContext'
import { getErrorMessage } from '@core/utils/errorMessage'
import { ContextMenu, ContextMenuItem } from '@ui/components/ContextMenu'
import { pushToast } from '@ui/components/Toast'
import { t as translateNow, useT } from '@admin/i18n'
import { ArrowDownIcon } from 'pixel-art-icons/icons/arrow-down'
import { CopySolidIcon } from 'pixel-art-icons/icons/copy-solid'
import { ImagesSolidIcon } from 'pixel-art-icons/icons/images-solid'
import {
  copyAgentImageToClipboard,
  downloadAgentImage,
  isAgentImageMediaSavePending,
  saveAgentImageToMedia,
} from './agentImageActions'
import type { AgentImageMenuRequest } from './agentImageTypes'

interface AgentImageContextMenuProps {
  request: AgentImageMenuRequest
  onClose(): void
}

export function AgentImageContextMenu({ request, onClose }: AgentImageContextMenuProps) {
  const t = useT()
  const firstItemRef = useRef<HTMLButtonElement>(null)
  const canSave = canWriteMedia(useAuthenticatedAdminUser())
  const mediaSavePending = isAgentImageMediaSavePending(request.image)
  const clipboard = Reflect.get(navigator, 'clipboard') as Clipboard | undefined
  const canCopy = Boolean(clipboard?.write && typeof ClipboardItem !== 'undefined')

  useEffect(() => {
    firstItemRef.current?.focus()
  }, [])

  async function runAction(
    action: 'copy' | 'download' | 'media',
    operation: () => Promise<void>,
  ): Promise<void> {
    onClose()
    try {
      await operation()
      if (action === 'copy') {
        pushToast({ kind: 'success', title: translateNow('site.agentPanel.imageActions.imageCopied') })
      }
    } catch (err) {
      console.error(`[AgentImageContextMenu] ${action} failed:`, err)
      const fallbackKey = action === 'copy'
        ? 'site.agentPanel.imageActions.fallbackCopy'
        : action === 'download'
          ? 'site.agentPanel.imageActions.fallbackDownload'
          : 'site.agentPanel.imageActions.fallbackMedia'
      const titleKey = action === 'copy'
        ? 'site.agentPanel.imageActions.titleCopyFailed'
        : action === 'download'
          ? 'site.agentPanel.imageActions.titleDownloadFailed'
          : 'site.agentPanel.imageActions.titleMediaFailed'
      pushToast({
        kind: 'error',
        title: translateNow(titleKey),
        body: getErrorMessage(err, translateNow(fallbackKey)),
      })
    }
  }

  return (
    <ContextMenu
      x={request.x}
      y={request.y}
      ariaLabel={t('site.agentPanel.imageActions.menuLabel')}
      width={188}
      animateExit
      onClose={onClose}
    >
      <ContextMenuItem
        ref={firstItemRef}
        disabled={!canCopy}
        tooltip={!canCopy ? t('site.agentPanel.imageActions.copyUnsupported') : undefined}
        onClick={() => {
          void runAction('copy', () => copyAgentImageToClipboard(request.image))
        }}
      >
        <span aria-hidden="true"><CopySolidIcon size={13} /></span>
        {t('site.agentPanel.imageActions.copyImage')}
      </ContextMenuItem>
      <ContextMenuItem
        onClick={() => {
          void runAction('download', () => downloadAgentImage(request.image))
        }}
      >
        <span aria-hidden="true"><ArrowDownIcon size={13} /></span>
        {t('site.agentPanel.imageActions.saveToDesktop')}
      </ContextMenuItem>
      <ContextMenuItem
        disabled={!canSave || mediaSavePending}
        tooltip={!canSave
          ? t('site.agentPanel.imageActions.requiresMediaPermission')
          : mediaSavePending
            ? t('site.agentPanel.imageActions.alreadySavingToMedia')
            : undefined}
        onClick={() => {
          void runAction('media', async () => {
            const asset = await saveAgentImageToMedia(request.image)
            pushToast({
              kind: 'success',
              title: translateNow('site.agentPanel.imageActions.savedToMedia'),
              body: asset.filename,
            })
          })
        }}
      >
        <span aria-hidden="true"><ImagesSolidIcon size={13} /></span>
        {t('site.agentPanel.imageActions.saveToMedia')}
      </ContextMenuItem>
    </ContextMenu>
  )
}
