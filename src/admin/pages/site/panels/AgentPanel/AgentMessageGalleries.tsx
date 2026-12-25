import type { AgentToolCall } from '@site/agent'
import { useT } from '@admin/i18n'
import { AgentImageGallery } from './AgentImageGallery'
import type { AgentPreviewImage, OpenAgentImageMenu } from './agentImageTypes'

export function MessageImageGallery({
  images,
  isUser,
  onOpenImage,
  onOpenImageMenu,
}: {
  images: Array<{ key: string; src: string }>
  isUser: boolean
  onOpenImage(image: AgentPreviewImage): void
  onOpenImageMenu: OpenAgentImageMenu
}) {
  const t = useT()
  const galleryImages = images.map((image, index): AgentPreviewImage => ({
    id: image.key,
    src: image.src,
    alt: images.length === 1
      ? isUser ? t('site.agentPanel.imageAlt.attachmentFromYou') : t('site.agentPanel.imageAlt.imageFromAssistant')
      : isUser
        ? t('site.agentPanel.imageAlt.attachmentFromYouOf', { index: index + 1, total: images.length })
        : t('site.agentPanel.imageAlt.imageFromAssistantOf', { index: index + 1, total: images.length }),
    title: isUser ? t('site.agentPanel.imageTitle.yourAttachment') : t('site.agentPanel.imageTitle.assistantImage'),
    filename: isUser
      ? `your-attachment-${index + 1}`
      : `assistant-image-${index + 1}`,
  }))

  return (
    <AgentImageGallery
      images={galleryImages}
      label={isUser ? t('site.agentPanel.imagesFrom.you') : t('site.agentPanel.imagesFrom.assistant')}
      onOpenImage={onOpenImage}
      onOpenImageMenu={onOpenImageMenu}
    />
  )
}

export function ToolPreviewGallery({
  toolCalls,
  onOpenImage,
  onOpenImageMenu,
}: {
  toolCalls: AgentToolCall[]
  onOpenImage(image: AgentPreviewImage): void
  onOpenImageMenu: OpenAgentImageMenu
}) {
  const t = useT()
  const images = toolCalls.flatMap((toolCall) =>
    (toolCall.previewImages ?? []).map((src, index): AgentPreviewImage => ({
      id: `${toolCall.id}-preview-${index}`,
      src,
      alt: t('site.agentPanel.toolPreviewAlt', {
        index: index + 1,
        tool: toolCall.actionType,
      }),
      title: t('site.agentPanel.toolPreviewTitle'),
      filename: `${toolCall.actionType}-${index + 1}`,
    })),
  )
  return (
    <AgentImageGallery
      images={images}
      label={t('site.agentPanel.toolPreviewLabel')}
      onOpenImage={onOpenImage}
      onOpenImageMenu={onOpenImageMenu}
    />
  )
}
