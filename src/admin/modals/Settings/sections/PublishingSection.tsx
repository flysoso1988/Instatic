/**
 * PublishingSection — self-hosted CMS publishing details.
 */
import { useT } from '@admin/i18n'
import { useSiteSettingsController } from '../useSiteSettingsController'
import { resolveFrameworkPreferences } from '@core/framework'
import { Switch } from '@ui/components/Switch'
import { SkeletonBlock } from '@ui/components/Skeleton'
import s from '../SettingsModal.module.css'

export function PublishingSection() {
  const t = useT()
  const { site, error, updateFrameworkPreferences } = useSiteSettingsController()

  if (error) {
    return <p className={s.sectionDescription} role="alert">{error}</p>
  }

  if (!site) {
    return <SkeletonBlock minHeight={200} ariaLabel={t('shared.settings.general.loading')} />
  }

  const frameworkPreferences = resolveFrameworkPreferences(site.settings.framework?.preferences)
  const treeShakeId = 'publishing-tree-shake-framework-utilities'
  const rootFontSizeId = 'publishing-emit-root-font-size'
  const { rootFontSize } = frameworkPreferences
  const rootFontSizePercent = Number(((rootFontSize / 16) * 100).toFixed(4))

  return (
    <div>
      <p className={s.sectionDescription}>{t('shared.settings.publishing.description')}</p>

      <section aria-labelledby="pub-runtime-heading" className={s.sectionBlock}>
        <h4 id="pub-runtime-heading" className={s.subHeading}>
          {t('shared.settings.publishing.runtime')}
        </h4>

        <dl className={s.pubRuntimeList}>
          <div>
            <dt>{t('shared.settings.publishing.site')}</dt>
            <dd>/</dd>
          </div>
          <div>
            <dt>{t('shared.settings.publishing.admin')}</dt>
            <dd>/admin</dd>
          </div>
          <div>
            <dt>{t('shared.settings.publishing.draftSource')}</dt>
            <dd>{t('shared.settings.publishing.database')}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="pub-framework-heading" className={s.sectionBlock}>
        <h4 id="pub-framework-heading" className={s.subHeading}>
          {t('shared.settings.publishing.frameworkCss')}
        </h4>

        <div className={s.cardGroup}>
          <div className={s.toggleRow}>
            <div className={s.toggleRowContent}>
              <label htmlFor={treeShakeId} className={s.toggleRowLabel}>
                {t('shared.settings.publishing.treeShake')}
              </label>
              <p className={s.toggleRowDesc}>
                {t('shared.settings.publishing.treeShakeDesc')}
              </p>
            </div>
            <Switch
              id={treeShakeId}
              checked={frameworkPreferences.treeShakeGeneratedFrameworkUtilities}
              onCheckedChange={(value) =>
                updateFrameworkPreferences({ treeShakeGeneratedFrameworkUtilities: value })
              }
            />
          </div>
          <div className={s.toggleRow}>
            <div className={s.toggleRowContent}>
              <label htmlFor={rootFontSizeId} className={s.toggleRowLabel}>
                {t('shared.settings.publishing.rootFontSize')}
              </label>
              <p className={s.toggleRowDesc}>
                {t('shared.settings.publishing.rootFontSizeDescBefore')}
                <code>html {'{'} font-size: {rootFontSizePercent}% {'}'}</code>
                {t('shared.settings.publishing.rootFontSizeDescAfter', { size: rootFontSize })}
              </p>
            </div>
            <Switch
              id={rootFontSizeId}
              checked={frameworkPreferences.emitRootFontSize}
              onCheckedChange={(value) => updateFrameworkPreferences({ emitRootFontSize: value })}
            />
          </div>
        </div>
      </section>
    </div>
  )
}
