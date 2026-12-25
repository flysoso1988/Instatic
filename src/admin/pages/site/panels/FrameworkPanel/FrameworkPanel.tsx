/**
 * FrameworkPanel — the consolidated design-token panel.
 *
 * One `<Panel>` shell hosting a top SegmentedControl that switches between a
 * Home overview and the Colors / Typography / Space editing tabs (the
 * extracted ColorsPanelBody and the chrome-free scale bodies). The header
 * action opens the Manage Core Framework dialog (import / remove / prune),
 * which is mounted once via FrameworkManagerHost.
 */
import { useEditorStore } from '@site/store/store'
import { Panel, type DockablePanelProps } from '@admin/shared/Panel'
import { SegmentedControl } from '@ui/components/SegmentedControl'
import { Button } from '@ui/components/Button'
import { SlidersHorizontalIcon } from 'pixel-art-icons/icons/sliders-horizontal'
import { ColorsPanelBody } from '@site/panels/ColorsPanel'
import { TypographyTab } from '@site/panels/TypographyPanel'
import { SpacingTab } from '@site/panels/SpacingPanel'
import type { FrameworkPanelTab } from '@site/store/slices/uiSlice'
import { FrameworkHome } from './FrameworkHome'
import { FrameworkManagerHost } from './FrameworkManagerHost'
import { useT, type TranslationKey } from '@admin/i18n'
import styles from './FrameworkPanel.module.css'

const TABS: ReadonlyArray<{ value: FrameworkPanelTab; label: TranslationKey }> = [
  { value: 'home', label: 'site.framework.tabs.overview' },
  { value: 'colors', label: 'site.framework.tabs.colors' },
  { value: 'typography', label: 'site.framework.tabs.typography' },
  { value: 'spacing', label: 'site.framework.tabs.spacing' },
]

export function FrameworkPanel({
  mode,
  dragHandleProps,
  onToggleMode,
}: DockablePanelProps) {
  const t = useT()
  const tab = useEditorStore((s) => s.frameworkPanelTab)
  const setTab = useEditorStore((s) => s.setFrameworkPanelTab)
  const setOpen = useEditorStore((s) => s.setFrameworkPanelOpen)
  const setManagerOpen = useEditorStore((s) => s.setFrameworkManagerOpen)

  return (
    <Panel
      panelId="framework"
      title={t('site.framework.title')}
      testId="framework-panel"
      onClose={() => setOpen(false)}
      mode={mode}
      dragHandleProps={dragHandleProps}
      onToggleMode={onToggleMode}
      dockLocation={t('site.sidebars.leftSidebar')}
      headerActions={
        <Button
          variant="ghost"
          size="xs"
          iconOnly
          aria-label={t('site.framework.manageAria')}
          tooltip={t('site.framework.manageFramework')}
          onClick={() => setManagerOpen(true)}
        >
          <SlidersHorizontalIcon size={13} aria-hidden="true" />
        </Button>
      }
      body="bare"
    >
      <div className={styles.tabsRow}>
        <SegmentedControl<FrameworkPanelTab>
          value={tab}
          options={TABS.map((option) => ({ value: option.value, label: t(option.label) }))}
          onChange={setTab}
          size="sm"
          fullWidth
        />
      </div>
      <div className={styles.tabBody}>
        {tab === 'home' && <FrameworkHome />}
        {tab === 'colors' && <ColorsPanelBody />}
        {tab === 'typography' && <TypographyTab />}
        {tab === 'spacing' && <SpacingTab />}
      </div>

      <FrameworkManagerHost />
    </Panel>
  )
}
