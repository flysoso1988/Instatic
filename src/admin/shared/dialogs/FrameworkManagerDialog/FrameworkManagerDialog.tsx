/**
 * FrameworkManagerDialog — set the Core Framework to one declarative state.
 *
 * Presentation-only: an injected `FrameworkManagerApplier` performs the actual
 * mutation. The user picks ONE target state and applies it; the dialog never
 * exposes separate add/remove verbs — switching to a different state reconciles
 * everything (adds what's missing, strips what the new state drops).
 *
 * Three states (radio cards):
 *   • Full framework  — utility classes + :root variables.
 *   • Variables only  — :root variables, no generated utility classes.
 *   • None            — remove the framework entirely (destructive; hidden when
 *                       the applier can't remove, e.g. onboarding's importer).
 *
 * The card matching the current state is pre-selected; applying is only enabled
 * once a different state is chosen. Applying routes through the shared
 * `useFrameworkChangeConfirm` flow, so a destructive switch (dropping utility
 * classes still in use) raises the same FrameworkChangeConfirmDialog the rest
 * of the editor uses; non-destructive switches commit immediately.
 */
import { useRef, useState, type CSSProperties } from 'react'
import { t as translateNow, useT, type TranslationKey } from '@admin/i18n'
import { CodeIcon } from 'pixel-art-icons/icons/code'
import { SlidersHorizontalIcon } from 'pixel-art-icons/icons/sliders-horizontal'
import { TrashSolidIcon } from 'pixel-art-icons/icons/trash-solid'
import { CheckIcon } from 'pixel-art-icons/icons/check'
import { Button } from '@ui/components/Button'
import { Dialog } from '@ui/components/Dialog'
import { pushToast } from '@ui/components/Toast'
import { cn } from '@ui/cn'
import { getErrorMessage } from '@core/utils/errorMessage'
import { applyFrameworkPreset, type FrameworkPreset } from '@core/framework'
import type { PixelArtIconComponent } from '@core/dashboard'
import { useFrameworkChangeConfirm } from '@admin/shared/dialogs/FrameworkChangeConfirmDialog'
import type { FrameworkManagerApplier } from './applier'
import styles from './FrameworkManagerDialog.module.css'

interface StateOption {
  id: FrameworkPreset
  title: TranslationKey
  desc: TranslationKey
  icon: PixelArtIconComponent
  bullets: readonly TranslationKey[]
  /** Removal is destructive — gated behind `capabilities.canRemove`. */
  destructive?: boolean
}

const STATES: readonly StateOption[] = [
  {
    id: 'full',
    title: 'shared.frameworkManager.states.full.title',
    desc: 'shared.frameworkManager.states.full.desc',
    icon: CodeIcon,
    bullets: [
      'shared.frameworkManager.states.full.bulletColorTextSpacing',
      'shared.frameworkManager.states.rootVars',
      'shared.frameworkManager.states.full.bulletShipped',
    ],
  },
  {
    id: 'variables',
    title: 'shared.frameworkManager.states.variables.title',
    desc: 'shared.frameworkManager.states.variables.desc',
    icon: SlidersHorizontalIcon,
    bullets: [
      'shared.frameworkManager.states.rootVars',
      'shared.frameworkManager.states.variables.bulletShadesTints',
      'shared.frameworkManager.states.noUtilities',
    ],
  },
  {
    id: 'none',
    title: 'shared.frameworkManager.states.none.title',
    desc: 'shared.frameworkManager.states.none.desc',
    icon: TrashSolidIcon,
    destructive: true,
    bullets: [
      'shared.frameworkManager.states.none.bulletNoRootVars',
      'shared.frameworkManager.states.noUtilities',
      'shared.frameworkManager.states.none.bulletOwnStyles',
    ],
  },
]

interface FrameworkManagerDialogProps {
  open: boolean
  onClose: () => void
  applier: FrameworkManagerApplier
  /** The framework's current state — gates the button (sameState / nothingToDo). */
  currentState: FrameworkPreset
  /**
   * Target to pre-select when the dialog opens. Defaults to `currentState`
   * (the in-editor "Manage framework" host wants the picker to reflect reality).
   * The onboarding "Import framework" step passes `'full'` instead so the step
   * opens ready to import — otherwise a no-framework site (`currentState:
   * 'none'`) would land on "None" selected with an "Up to date" no-op button.
   */
  initialTarget?: FrameworkPreset
  /** Called after any successful apply. */
  onApplied?: () => void
}

export function FrameworkManagerDialog({
  open,
  onClose,
  applier,
  currentState,
  initialTarget = currentState,
  onApplied,
}: FrameworkManagerDialogProps) {
  const t = useT()
  // Preselect `initialTarget` (defaults to the current state, not a fixed value).
  const [target, setTarget] = useState<FrameworkPreset>(initialTarget)
  const [busy, setBusy] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)
  const applyButtonRef = useRef<HTMLButtonElement | null>(null)
  const confirmFrameworkChange = useFrameworkChangeConfirm()

  // Re-sync the picker each time the dialog opens, so it reflects the intended
  // starting target rather than the last session's choice. Adjusting state
  // during render (not in an effect) is the React-sanctioned pattern for
  // resetting state when a prop changes.
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) setTarget(initialTarget)
  }

  function requestClose() {
    if (busy) return
    onClose()
  }

  function runApply() {
    setBusy(true)
    void (async () => {
      try {
        await applier.apply(target)
        onApplied?.()
        onClose()
      } catch (err) {
        console.error('[FrameworkManagerDialog] apply failed:', err)
        pushToast({
          kind: 'error',
          title: translateNow('shared.frameworkManager.applyFailedTitle'),
          body: getErrorMessage(err, translateNow('shared.frameworkManager.applyFailedFallback')),
        })
      } finally {
        setBusy(false)
      }
    })()
  }

  function handleApply() {
    // Route through the shared confirm flow: it previews the settings change,
    // and only raises the FrameworkChangeConfirmDialog when the switch would
    // drop utility classes that are still in use — otherwise commits silently.
    confirmFrameworkChange({
      actionLabel: confirmActionLabel(),
      applyChange: (draft) => {
        const next = applyFrameworkPreset(draft.settings, target)
        draft.settings.framework = next.framework
        draft.settings.fonts = next.fonts
      },
      commit: runApply,
    })
  }

  const removing = target === 'none'
  const sameState = target === currentState
  const hasFramework = currentState !== 'none'
  // Only "None when there's no framework" is a true no-op. Re-picking the
  // current full / variables state still merges any missing preset tokens
  // (e.g. colors you never added), so it stays actionable.
  const nothingToDo = removing && currentState === 'none'

  const visibleStates = STATES.filter(
    (option) => option.id !== 'none' || applier.capabilities.canRemove,
  )

  function confirmActionLabel(): string {
    if (target === 'none') return t('shared.frameworkManager.removeFramework')
    if (target === 'variables') return t('shared.frameworkManager.switchToVariables')
    return t('shared.frameworkManager.updateFramework')
  }

  function applyLabel(): string {
    if (busy) return removing ? t('shared.frameworkManager.removing') : t('shared.frameworkManager.applying')
    if (nothingToDo) return t('shared.frameworkManager.upToDate')
    if (removing) return t('shared.frameworkManager.removeFramework')
    if (currentState === 'none') return t('shared.frameworkManager.importFramework')
    if (sameState) return t('shared.frameworkManager.addMissingTokens')
    return t('shared.frameworkManager.updateFramework')
  }

  return (
    <Dialog
      open={open}
      onClose={requestClose}
      eyebrow="Core Framework"
      title={t(hasFramework ? 'shared.frameworkManager.manageTitle' : 'shared.frameworkManager.importTitle')}
      size="2xl"
      initialFocusRef={applyButtonRef}
      closeOnBackdrop={!busy}
      closeOnEscape={!busy}
      footer={
        <Button variant="ghost" onClick={requestClose} disabled={busy}>
          {t('common.close')}
        </Button>
      }
    >
      <p className={styles.lede}>{t('shared.frameworkManager.lede')}</p>

      <div
        className={styles.options}
        role="radiogroup"
        aria-label={t('shared.frameworkManager.stateAria')}
        style={{ '--option-count': visibleStates.length } as CSSProperties}
      >
        {visibleStates.map((option) => {
          const OptionIcon = option.icon
          const selected = target === option.id
          return (
            <button
              type="button"
              key={option.id}
              role="radio"
              aria-checked={selected}
              className={cn(
                styles.option,
                selected && styles.optionSelected,
                option.destructive && selected && styles.optionDestructive,
              )}
              onClick={() => setTarget(option.id)}
              disabled={busy}
            >
              <span className={styles.optionHead}>
                <span className={styles.optionIcon} aria-hidden="true">
                  <OptionIcon size={16} />
                </span>
                <span className={styles.optionTitle}>{t(option.title)}</span>
                {selected && (
                  <span className={styles.optionTick} aria-hidden="true">
                    <CheckIcon size={11} />
                  </span>
                )}
              </span>
              <span className={styles.optionDesc}>{t(option.desc)}</span>
              <ul className={styles.optionBullets}>
                {option.bullets.map((bullet) => (
                  <li key={bullet}>
                    <span className={styles.bulletIcon} aria-hidden="true">
                      <CheckIcon size={11} />
                    </span>
                    <span>{t(bullet)}</span>
                  </li>
                ))}
              </ul>
            </button>
          )
        })}
      </div>

      <div className={styles.actionRow}>
        <Button
          ref={applyButtonRef}
          variant={removing ? 'destructive' : 'primary'}
          className={styles.applyButton}
          onClick={handleApply}
          disabled={busy || nothingToDo}
        >
          {applyLabel()}
        </Button>
      </div>
    </Dialog>
  )
}
