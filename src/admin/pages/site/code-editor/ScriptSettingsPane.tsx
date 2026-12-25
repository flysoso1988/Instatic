import { useId } from 'react'
import { useT } from '@admin/i18n'
import { useEditorStore } from '@site/store/store'
import type { SiteFile } from '@core/files/schemas'
import {
  analyzeRuntimeScriptImports,
  DEFAULT_SCRIPT_RUNTIME_CONFIG,
  normalizeScriptRuntimeConfig,
  type SiteScriptFormat,
  type SiteScriptPlacement,
  type SiteScriptTiming,
} from '@core/site-runtime'
import { Button } from '@ui/components/Button'
import { Input } from '@ui/components/Input'
import { Select } from '@ui/components/Select'
import { Switch } from '@ui/components/Switch'
import { AssetScopeControl, type ScopePageOption } from './AssetScopeControl'
import styles from './ScriptSettingsPane.module.css'

interface ScriptSettingsPaneProps {
  file: SiteFile
}

const EMPTY_PAGES: NonNullable<ReturnType<typeof useEditorStore.getState>['site']>['pages'] = []

export function ScriptSettingsPane({ file }: ScriptSettingsPaneProps) {
  const t = useT()
  const site = useEditorStore((s) => s.site)
  const packageJson = useEditorStore((s) => s.packageJson)
  const siteRuntime = useEditorStore((s) => s.siteRuntime)
  const patchScriptRuntimeConfig = useEditorStore((s) => s.patchScriptRuntimeConfig)
  const runInCanvasId = useId()

  const pages = site?.pages ?? EMPTY_PAGES
  const config = normalizeScriptRuntimeConfig(
    siteRuntime.scripts[file.id] ?? DEFAULT_SCRIPT_RUNTIME_CONFIG,
  )
  const importAnalysis = config.format === 'module'
    ? analyzeRuntimeScriptImports([file], packageJson)
    : { usage: new Map(), diagnostics: [] }
  const runtimePackages = [...importAnalysis.usage.values()]
  const diagnostics = importAnalysis.diagnostics
  const scopeOptions: ScopePageOption[] = pages.map((page) => ({
    id: page.id,
    label: page.title || page.slug || page.id,
    isTemplate: Boolean(page.template),
  }))

  function patch(patchValue: Parameters<typeof patchScriptRuntimeConfig>[1]) {
    patchScriptRuntimeConfig(file.id, patchValue)
  }

  return (
    <aside className={styles.pane} aria-label={t('site.codeEditor.script.settingsAria')}>
      <div className={styles.header}>
        <span className={styles.title}>{t('site.codeEditor.script.title')}</span>
        <Button
          variant={config.enabled ? 'secondary' : 'ghost'}
          size="xs"
          pressed={config.enabled}
          onClick={() => patch({ enabled: !config.enabled })}
          aria-label={t('site.codeEditor.script.enabledAria')}
        >
          {config.enabled ? t('common.on') : t('common.off')}
        </Button>
      </div>

      <div className={styles.switchRow}>
        <label htmlFor={runInCanvasId}>{t('site.codeEditor.script.runInCanvas')}</label>
        <Switch
          id={runInCanvasId}
          checked={config.runInCanvas}
          onCheckedChange={(checked) => patch({ runInCanvas: checked })}
          switchSize="sm"
          aria-label={t('site.codeEditor.script.runInCanvas')}
        />
      </div>

      <div className={styles.field}>
        <span className={styles.label}>{t('site.codeEditor.script.format')}</span>
        <Select
          aria-label={t('site.codeEditor.script.formatAria')}
          fieldSize="xs"
          value={config.format}
          onChange={(event) => patch({ format: event.target.value as SiteScriptFormat })}
          options={[
            { value: 'module', label: t('site.codeEditor.script.formatModule') },
            { value: 'classic', label: t('site.codeEditor.script.formatClassic') },
          ]}
        />
      </div>

      <div className={styles.field}>
        <span className={styles.label}>{t('site.codeEditor.script.placement')}</span>
        <Select
          aria-label={t('site.codeEditor.script.placementAria')}
          fieldSize="xs"
          value={config.placement}
          onChange={(event) => patch({ placement: event.target.value as SiteScriptPlacement })}
          options={[
            { value: 'body-end', label: t('site.codeEditor.script.placementBodyEnd') },
            { value: 'head', label: t('site.codeEditor.script.placementHead') },
          ]}
        />
      </div>

      <div className={styles.field}>
        <span className={styles.label}>{t('site.codeEditor.script.timing')}</span>
        <Select
          aria-label={t('site.codeEditor.script.timingAria')}
          fieldSize="xs"
          value={config.timing}
          onChange={(event) => patch({ timing: event.target.value as SiteScriptTiming })}
          options={[
            { value: 'dom-ready', label: t('site.codeEditor.script.timingDomReady') },
            { value: 'immediate', label: t('site.codeEditor.script.timingImmediate') },
            { value: 'idle', label: t('site.codeEditor.script.timingIdle') },
          ]}
        />
      </div>

      <AssetScopeControl
        scope={config.scope}
        pages={scopeOptions}
        onChange={(scope) => patch({ scope })}
        ariaLabelPrefix={t('site.codeEditor.script.prefix')}
      />

      <div className={styles.field}>
        <span className={styles.label}>{t('shared.fields.priority')}</span>
        <Input
          aria-label={t('site.codeEditor.script.priorityAria')}
          fieldSize="xs"
          type="number"
          value={String(config.priority)}
          onChange={(event) => {
            const next = Number(event.target.value)
            patch({ priority: Number.isFinite(next) ? next : DEFAULT_SCRIPT_RUNTIME_CONFIG.priority })
          }}
        />
      </div>

      {(runtimePackages.length > 0 || diagnostics.length > 0) && (
        <div className={styles.imports} aria-label={t('site.codeEditor.script.importsAria')}>
          {runtimePackages.length > 0 && (
            <div className={styles.importList}>
              {runtimePackages.map((dependency) => (
                <span key={dependency.name} className={styles.importBadge}>
                  {dependency.name}
                </span>
              ))}
            </div>
          )}
          {diagnostics.map((diagnostic) => (
            <div
              key={`${diagnostic.code}:${diagnostic.packageName ?? diagnostic.message}`}
              className={styles.diagnostic}
              data-severity={diagnostic.severity}
            >
              {diagnostic.packageName ?? diagnostic.message}
            </div>
          ))}
        </div>
      )}
    </aside>
  )
}
