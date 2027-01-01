/**
 * OnboardingPanel: five-step setup checklist rendered above the widget
 * grid. Step state comes from `useOnboardingState` (live CMS lookups),
 * so steps tick to "done" as the user actually completes them.
 *
 * Layout
 * ------
 * Two-column grid (collapses to a single column on narrow viewports):
 *
 *   ┌──────────────────────┬───────────────────────────────────┐
 *   │            [Dismiss] │  step 1 — full-width row          │
 *   │   (big progress      ├───────────────────────────────────┤
 *   │    ring)             │  step 2 — full-width row          │
 *   │                      ├───────────────────────────────────┤
 *   │   Finish setting     │  step 3                           │
 *   │   up your site       ├───────────────────────────────────┤
 *   │   (large headline    │  …                                │
 *   │    below the ring)   │                                   │
 *   │                      │                                   │
 *   │   short description  │                                   │
 *   │                      │                                   │
 *   │   [Star] [Pro]       │                                   │
 *   └──────────────────────┴───────────────────────────────────┘
 *
 * The panel stays visible at all times until the user dismisses it
 * (there is no collapsed state). Dismissal is saved with the user's dashboard
 * layout preference, and customize mode offers "Show setup guide" to bring it
 * back. Only the first step still open carries the primary button.
 */
import { useState } from 'react'
import { CheckIcon } from 'pixel-art-icons/icons/check'
import { ChevronRightIcon } from 'pixel-art-icons/icons/chevron-right'
import { FileTextSolidIcon } from 'pixel-art-icons/icons/file-text-solid'
import { MailSolidIcon } from 'pixel-art-icons/icons/mail-solid'
import { PackageSolidIcon } from 'pixel-art-icons/icons/package-solid'
import { UsersSolidIcon } from 'pixel-art-icons/icons/users-solid'
import { CodeIcon } from 'pixel-art-icons/icons/code'
import { StarSolidIcon } from 'pixel-art-icons/icons/star-solid'
import { SparklesSolidIcon } from 'pixel-art-icons/icons/sparkles-solid'
import { useAdminNavigate } from '@admin/lib/useAdminNavigate'
import { requestCmsSiteReload } from '@admin/state/adminEvents'
import { Button } from '@ui/components/Button'
import type { PixelArtIconComponent } from '@core/dashboard'
import type { OnboardingFacts, OnboardingStepId } from '../hooks/useOnboardingState'
import { LiquidProgressRing } from './LiquidProgressRing'
import {
  FrameworkManagerDialog,
  type FrameworkManagerApplier,
} from '@admin/shared/dialogs/FrameworkManagerDialog'
import { cmsAdapter } from '@core/persistence/cms'
import { applyFrameworkPreset } from '@core/framework'
import { reconcileFrameworkClasses } from '@site/store/slices/site/framework/reconcile'
import { t as translateNow, useT } from '@admin/i18n'
import styles from './OnboardingPanel.module.css'

interface StepDef {
  id: OnboardingStepId
  titleKey:
    | 'dashboard.onboarding.steps.frameworkTitle'
    | 'dashboard.onboarding.steps.homePageTitle'
    | 'dashboard.onboarding.steps.emailTitle'
    | 'dashboard.onboarding.steps.teamTitle'
    | 'dashboard.onboarding.steps.pluginTitle'
  descKey:
    | 'dashboard.onboarding.steps.frameworkDesc'
    | 'dashboard.onboarding.steps.homePageDesc'
    | 'dashboard.onboarding.steps.emailDesc'
    | 'dashboard.onboarding.steps.teamDesc'
    | 'dashboard.onboarding.steps.pluginDesc'
  ctaKey:
    | 'dashboard.onboarding.steps.frameworkCta'
    | 'dashboard.onboarding.steps.homePageCta'
    | 'dashboard.onboarding.steps.emailCta'
    | 'dashboard.onboarding.steps.teamCta'
    | 'dashboard.onboarding.steps.pluginCta'
  icon: PixelArtIconComponent
  action:
    | { kind: 'navigate'; to: string }
    | { kind: 'framework-import' }
}

const STEPS: readonly StepDef[] = [
  {
    id: 'framework',
    titleKey: 'dashboard.onboarding.steps.frameworkTitle',
    descKey: 'dashboard.onboarding.steps.frameworkDesc',
    ctaKey: 'dashboard.onboarding.steps.frameworkCta',
    icon: CodeIcon,
    action: { kind: 'framework-import' },
  },
  {
    id: 'homePage',
    titleKey: 'dashboard.onboarding.steps.homePageTitle',
    descKey: 'dashboard.onboarding.steps.homePageDesc',
    ctaKey: 'dashboard.onboarding.steps.homePageCta',
    icon: FileTextSolidIcon,
    action: { kind: 'navigate', to: '/admin/site' },
  },
  {
    id: 'email',
    titleKey: 'dashboard.onboarding.steps.emailTitle',
    descKey: 'dashboard.onboarding.steps.emailDesc',
    ctaKey: 'dashboard.onboarding.steps.emailCta',
    icon: MailSolidIcon,
    action: { kind: 'navigate', to: '/admin/email' },
  },
  {
    id: 'team',
    titleKey: 'dashboard.onboarding.steps.teamTitle',
    descKey: 'dashboard.onboarding.steps.teamDesc',
    ctaKey: 'dashboard.onboarding.steps.teamCta',
    icon: UsersSolidIcon,
    action: { kind: 'navigate', to: '/admin/users?invite' },
  },
  {
    id: 'plugin',
    titleKey: 'dashboard.onboarding.steps.pluginTitle',
    descKey: 'dashboard.onboarding.steps.pluginDesc',
    ctaKey: 'dashboard.onboarding.steps.pluginCta',
    icon: PackageSolidIcon,
    action: { kind: 'navigate', to: '/admin/plugins' },
  },
]

type StepState = 'done' | 'next' | 'todo'

const GITHUB_URL = 'https://github.com/CoreBunch/Instatic'
const PRO_URL = 'https://instatic.com/pro'

function openExternal(url: string) {
  window.open(url, '_blank', 'noopener,noreferrer')
}

interface OnboardingPanelProps {
  facts: OnboardingFacts
  onDismiss: () => void
  /** Called after the Core Framework import saved — refresh the onboarding facts. */
  onFrameworkImported: () => void
}

export function OnboardingPanel({ facts, onDismiss, onFrameworkImported }: OnboardingPanelProps) {
  const t = useT()
  const navigate = useAdminNavigate()
  const [frameworkImportOpen, setFrameworkImportOpen] = useState(false)

  // Same dialog, same behaviour as the in-editor Manage Framework host: the
  // full Full / Variables only / None state picker, reconciled the same way
  // (merge add-missing + flip utilities). Onboarding just persists through the
  // cmsAdapter instead of the live editor store.
  const onboardingApplier: FrameworkManagerApplier = {
    capabilities: { canRemove: true },
    apply: async (target) => {
      const loaded = await cmsAdapter.loadSite('default')
      if (!loaded) throw new Error(translateNow('dashboard.onboarding.siteNotReady'))
      const { site, shellSeq } = loaded
      const next = applyFrameworkPreset(site.settings, target)
      site.settings.framework = next.framework
      site.settings.fonts = next.fonts
      // Regenerate / prune the generated `framework:` utility classes (and strip
      // stale classIds off nodes) to match the new settings — the same reconcile
      // the in-editor store runs. Without it, removing the framework here would
      // leave its `.text-primary` / `.bg-primary` classes lingering in the saved
      // styleRules, so the Site editor keeps showing them until a hard refresh.
      reconcileFrameworkClasses(site)
      // Shell-only incremental save: framework settings live on the shell,
      // no rows changed and nothing was deleted. The shell base seq comes
      // from the load above — a concurrent shell change 409s instead of
      // being silently overwritten.
      await cmsAdapter.saveSite(site, {
        dirty: {
          all: false,
          pageIds: new Set(),
          componentIds: new Set(),
          layoutIds: new Set(),
          deletedPageIds: new Set(),
          deletedComponentIds: new Set(),
          deletedLayoutIds: new Set(),
        },
        baseSeqs: {},
        shellBaseSeq: shellSeq,
      })
      // The framework settings were written to storage outside the editor. If
      // the Site editor's store was hydrated earlier this session, its in-memory
      // `site` is now stale and `usePersistence`'s mount-load early-returns
      // without refetching — so the editor would keep showing the pre-import
      // framework ("stuck on variables only"). Signal a reload, matching every
      // other out-of-editor site mutation (bundle import, plugin install, data
      // edits). The in-editor applier doesn't need this — it mutates the store
      // directly.
      requestCmsSiteReload()
    },
  }

  // The first step still open is the one the guide points at; it gets the
  // primary button so there is a single obvious next action.
  const nextStepId = STEPS.find((step) => !facts[step.id])?.id
  const states = STEPS.map((step): { step: StepDef; state: StepState } => ({
    step,
    state: facts[step.id] ? 'done' : step.id === nextStepId ? 'next' : 'todo',
  }))
  const done = states.filter((s) => s.state === 'done').length
  const total = STEPS.length
  const allDone = done === total

  function stateLabel(state: StepState): string {
    if (state === 'done') return t('dashboard.onboarding.stepDone')
    if (state === 'next') return t('dashboard.onboarding.stepNext')
    return t('dashboard.onboarding.stepTodo')
  }

  function runStep(step: StepDef) {
    if (step.action.kind === 'navigate') {
      navigate(step.action.to)
    } else {
      setFrameworkImportOpen(true)
    }
  }

  return (
    <section className={styles.onboarding}>
      <header className={styles.head}>
        <div className={styles.headBlock}>
          <LiquidProgressRing value={done} total={total} />
          <h2 className={styles.headTitle}>
            {allDone ? t('dashboard.onboarding.allDoneTitle') : t('dashboard.onboarding.title')}
          </h2>
          <p className={styles.headDesc}>
            {t(allDone ? 'dashboard.onboarding.allDoneDesc' : 'dashboard.onboarding.desc', { done, total })}
          </p>
        </div>
        <div className={styles.headFoot}>
          {/* Not setup steps: nothing here counts toward progress. */}
          <Button variant="primary" size="sm" onClick={() => openExternal(GITHUB_URL)}>
            <StarSolidIcon size={11} aria-hidden="true" />
            {t('dashboard.onboarding.star')}
          </Button>
          <Button variant="primary" size="sm" onClick={() => openExternal(PRO_URL)}>
            <SparklesSolidIcon size={11} aria-hidden="true" />
            {t('dashboard.onboarding.pro')}
          </Button>
        </div>
        <div className={styles.headDismiss}>
          <Button variant="secondary" size="sm" onClick={onDismiss}>
            {t('dashboard.onboarding.dismiss')}
          </Button>
        </div>
      </header>
      <ol className={styles.steps}>
        {states.map(({ step, state }, i) => {
          const StepIcon = step.icon
          const variant: 'ghost' | 'secondary' | 'primary' =
            state === 'done' ? 'ghost' : state === 'next' ? 'primary' : 'secondary'
          return (
            <li className={styles.step} data-state={state} key={step.id}>
              <span className={styles.stepCheck} aria-hidden="true">
                {state === 'done' ? (
                  <CheckIcon size={11} />
                ) : (
                  String(i + 1).padStart(2, '0')
                )}
              </span>
              <span className={styles.stepIcon} aria-hidden="true">
                <StepIcon size={14} />
              </span>
              <div className={styles.stepBody}>
                <div className={styles.stepTitle}>
                  <span className={styles.stepIndex}>{t('dashboard.onboarding.stepLabel', { number: String(i + 1).padStart(2, '0') })}</span>
                  <span>{t(step.titleKey)}</span>
                </div>
                <div className={styles.stepDesc}>{t(step.descKey)}</div>
              </div>
              <div className={styles.stepCta}>
                <span className={styles.stepHint} data-state={state}>
                  {stateLabel(state)}
                </span>
                <Button
                  variant={variant}
                  size="sm"
                  onClick={() => runStep(step)}
                >
                  {t(step.ctaKey)}
                  <ChevronRightIcon size={10} aria-hidden="true" />
                </Button>
              </div>
            </li>
          )
        })}
      </ol>

      <FrameworkManagerDialog
        open={frameworkImportOpen}
        onClose={() => setFrameworkImportOpen(false)}
        applier={onboardingApplier}
        currentState={facts.framework ? 'full' : 'none'}
        // The onboarding step's intent is "import the framework" — open with
        // Full pre-selected so the primary button reads "Import framework" and
        // one click imports, rather than landing on the no-op current state.
        initialTarget="full"
        onApplied={onFrameworkImported}
      />
    </section>
  )
}
