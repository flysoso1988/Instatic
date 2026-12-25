/**
 * NodeHeader — selected element name with inline rename, rendered inside the
 * Properties panel header (Guideline #221).
 *
 * Renaming a node mutates `node.label`, which is a structural change — the
 * pencil button is hidden for callers without `site.structure.edit`.
 */
import { useMobileViewport } from '@admin/lib/mobileViewport'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@ui/components/Button'
import { Input } from '@ui/components/Input'
import { CanvasTreeLadderMenu } from '@site/canvas/CanvasTreeLadderMenu'
import { CornerDownLeftIcon } from 'pixel-art-icons/icons/corner-down-left'
import { EditSolidIcon } from 'pixel-art-icons/icons/edit-solid'
import { useEditorPermissions } from '@site/editorPermissionsContext'
import { useT } from '@admin/i18n'
import styles from './PropertiesPanel.module.css'

interface NodeHeaderProps {
  nodeId: string
  label: string | undefined
  moduleName: string
  onRename: (label: string) => void
}

export function NodeHeader({ nodeId, label, moduleName, onRename }: NodeHeaderProps) {
  const t = useT()
  const phone = useMobileViewport()
  const [isEditing, setIsEditing] = useState(false)
  const [layerMenuOpen, setLayerMenuOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const layerMenuTriggerRef = useRef<HTMLButtonElement>(null)
  const displayName = label ?? moduleName
  // Renaming a node mutates `node.label` — a structural change, not content.
  const canRename = useEditorPermissions().canEditStructure

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.value = displayName
    }
  }, [nodeId, displayName, isEditing])

  useEffect(() => {
    if (!isEditing) return
    requestAnimationFrame(() => inputRef.current?.select())
  }, [isEditing])

  const commitRename = (input: HTMLInputElement) => {
    const nextLabel = input.value.trim()
    if (nextLabel && nextLabel !== displayName) {
      onRename(nextLabel)
    } else {
      input.value = displayName
    }
    setIsEditing(false)
  }

  const cancelRename = (input: HTMLInputElement) => {
    input.value = displayName
    setIsEditing(false)
  }

  if (isEditing) {
    return (
      <Input
        ref={inputRef}
        type="text"
        fieldSize="xs"
        emphasis="strong"
        defaultValue={displayName}
        onBlur={(e) => commitRename(e.target)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault()
            ;(e.target as HTMLInputElement).blur()
          }
          if (e.key === 'Escape') {
            e.preventDefault()
            cancelRename(e.target as HTMLInputElement)
          }
        }}
        aria-label={t('site.properties.nodeHeader.elementName')}
        className={styles.headerNameInput}
      />
    )
  }

  return (
    <div className={styles.headerNodeTitle}>
      <Button
        ref={layerMenuTriggerRef}
        variant="ghost"
        size={phone ? 'md' : 'xs'}
        iconOnly
        aria-haspopup="menu"
        aria-expanded={layerMenuOpen}
        aria-label={t('site.properties.nodeHeader.layerMenuAria', { name: displayName })}
        tooltip={t('site.properties.nodeHeader.layerMenuTooltip')}
        onClick={() => setLayerMenuOpen((open) => !open)}
      >
        <CornerDownLeftIcon size={12} className={styles.headerLayerMenuIcon} aria-hidden="true" />
      </Button>
      <span className={styles.headerNodeLabel} title={displayName}>{displayName}</span>
      {canRename && (
        <Button
          variant="ghost"
          size={phone ? 'md' : 'xs'}
          iconOnly
          onClick={() => setIsEditing(true)}
          aria-label={t('site.properties.nodeHeader.renameAria', { name: displayName })}
          tooltip={t('site.properties.nodeHeader.renameTooltip')}
        >
          <EditSolidIcon size={12} aria-hidden="true" />
        </Button>
      )}
      {layerMenuOpen && (
        <CanvasTreeLadderMenu
          anchorRef={layerMenuTriggerRef}
          triggerRef={layerMenuTriggerRef}
          nodeId={nodeId}
          onClose={() => setLayerMenuOpen(false)}
        />
      )}
    </div>
  )
}
