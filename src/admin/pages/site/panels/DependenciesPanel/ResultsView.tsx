/**
 * Registry search results as package tiles, with sort, load-more, and an
 * "open by exact name" escape hatch for packages the index does not list.
 */
import { Button } from '@ui/components/Button'
import { EmptyState } from '@ui/components/EmptyState'
import { SegmentedControl } from '@ui/components/SegmentedControl'
import { TrendingUpIcon } from 'pixel-art-icons/icons/trending-up'
import { CalendarSolidIcon } from 'pixel-art-icons/icons/calendar-solid'
import { UsersSolidIcon } from 'pixel-art-icons/icons/users-solid'
import { ChevronRightIcon } from 'pixel-art-icons/icons/chevron-right'
import { CheckIcon } from 'pixel-art-icons/icons/check'
import { SearchSolidIcon } from 'pixel-art-icons/icons/search-solid'
import { PackageSolidIcon } from 'pixel-art-icons/icons/package-solid'
import { PlugSolidIcon } from 'pixel-art-icons/icons/plug-solid'
import { isSafePackageName } from '@core/site-dependencies/packageNames'
import type { RegistrySearchHit, RegistrySearchSort } from '@core/registry'
import { useT } from '@admin/i18n'
import { formatCount, timeAgo } from './format'
import { MetaItem, Monogram, StaticTile, Tile, TileGrid } from './PackageTiles'
import { ResultsSkeleton } from './PackageSkeletons'
import tileStyles from './PackageTiles.module.css'
import styles from './ResultsView.module.css'

interface ResultsViewProps {
  query: string
  hits: RegistrySearchHit[]
  total: number
  loading: boolean
  error: string | null
  hasMore: boolean
  onLoadMore: () => void
  sort: RegistrySearchSort
  onSort: (sort: RegistrySearchSort) => void
  /** A typed, valid package name that no listed hit matches: offered as a direct open. */
  exactName: string | null
  isInstalled: (name: string) => boolean
  onOpen: (name: string, hit: RegistrySearchHit | null) => void
}

export function ResultsView({ query, hits, total, loading, error, hasMore, onLoadMore, sort, onSort, exactName, isInstalled, onOpen }: ResultsViewProps) {
  const t = useT()
  const showEmpty = !loading && !error && hits.length === 0 && !exactName
  // A name the site runtime could never declare is dropped from the results
  // by the proxy, so "nothing found" would be misleading on its own.
  const unsupportedName = showEmpty && query.trim() !== '' && !isSafePackageName(query.trim())
  return (
    <div className={styles.results} data-testid="registry-results">
      <div className={styles.bar}>
        <span className={styles.count} aria-live="polite">
          {total > 0 ? (
            t('site.dependencies.results.count', { count: formatCount(total) })
          ) : loading ? (
            t('site.dependencies.results.searching')
          ) : (
            t('site.dependencies.results.none')
          )}
        </span>
        <SegmentedControl
          size="micro"
          value={sort}
          onChange={onSort}
          options={[
            { value: 'relevance', label: t('site.dependencies.results.sort.match') },
            {
              value: 'popularity',
              label: t('site.dependencies.results.sort.popular'),
              icon: <TrendingUpIcon size={9} aria-hidden="true" />,
            },
            {
              value: 'maintenance',
              label: t('site.dependencies.results.sort.updated'),
              icon: <CalendarSolidIcon size={9} aria-hidden="true" />,
            },
          ]}
        />
      </div>
      <div className={styles.scroll}>
        {error && (
          <StaticTile className={tileStyles.errorTile} role="alert">
            <span>{error}</span>
          </StaticTile>
        )}
        <TileGrid>
          {exactName && (
            <Tile tint={exactName} className={tileStyles.row} onClick={() => onOpen(exactName, null)} data-testid={`registry-open-${exactName}`}>
              <Monogram name={exactName} />
              <span className={tileStyles.rowMain}>
                <span className={tileStyles.rowTitle}>
                  {t('site.dependencies.results.open')}{' '}
                  <span className={styles.exactName}>{exactName}</span>
                </span>
                <span className={styles.exactHint}>{t('site.dependencies.results.exactHint')}</span>
              </span>
              <PackageSolidIcon size={11} className={tileStyles.chevron} aria-hidden="true" />
            </Tile>
          )}
          {hits.map((hit) => (
            <ResultTile key={hit.name} hit={hit} installed={isInstalled(hit.name)} onOpen={onOpen} />
          ))}
          {showEmpty && (
            <StaticTile className={tileStyles.emptyTile}>
              <EmptyState
                plain
                compact
                align="start"
                icon={<SearchSolidIcon size={14} aria-hidden="true" />}
                description={unsupportedName
                  ? t('site.dependencies.results.unsupportedName', { query })
                  : t('site.dependencies.results.noMatch', { query })}
              />
            </StaticTile>
          )}
        </TileGrid>
        {loading && hits.length === 0 && !error && (
          <div className={styles.skeleton}>
            <ResultsSkeleton />
          </div>
        )}
        {hasMore && (
          <div className={styles.more}>
            <Button variant="secondary" size="xs" fullWidth onClick={onLoadMore} disabled={loading} busy={loading}>
              {loading ? t('common.loading') : t('site.dependencies.results.showMore')}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

function ResultTile({ hit, installed, onOpen }: { hit: RegistrySearchHit; installed: boolean; onOpen: (name: string, hit: RegistrySearchHit) => void }) {
  const t = useT()
  return (
    <Tile tint={hit.name} className={tileStyles.card} onClick={() => onOpen(hit.name, hit)} data-testid={`registry-result-${hit.name}`}>
      <span className={tileStyles.cardHead}>
        <Monogram name={hit.name} />
        <span className={styles.title}>
          <span className={tileStyles.rowTitle}>{hit.name}</span>
          <span className={styles.version}>v{hit.version}</span>
        </span>
        {installed ? (
          <span className={styles.installedMark}>
            <CheckIcon size={9} aria-hidden="true" />
            {t('site.dependencies.results.installed')}
          </span>
        ) : (
          <ChevronRightIcon size={10} className={tileStyles.chevron} aria-hidden="true" />
        )}
      </span>
      <span className={tileStyles.cardDescription}>
        {hit.description || t('site.dependencies.results.noDescription')}
      </span>
      <span className={styles.meta}>
        <MetaItem icon={TrendingUpIcon}>
          {formatCount(hit.weeklyDownloads)}
          <span className={tileStyles.metaUnit}>{t('site.dependencies.results.perWeek')}</span>
        </MetaItem>
        {hit.dependents > 0 && (
          <MetaItem icon={PlugSolidIcon}>
            {formatCount(hit.dependents)}
            <span className={tileStyles.metaUnit}>{t('site.dependencies.results.depsUnit')}</span>
          </MetaItem>
        )}
        <MetaItem icon={CalendarSolidIcon}>{timeAgo(hit.date)}</MetaItem>
        {hit.publisher && <MetaItem icon={UsersSolidIcon} className={styles.publisher}>{hit.publisher}</MetaItem>}
      </span>
    </Tile>
  )
}
