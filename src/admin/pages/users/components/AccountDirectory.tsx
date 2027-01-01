import { useEffect, useId, useRef, type ReactNode } from 'react'
import { useT, useFormat } from '@admin/i18n'
import { DIRECTORY_PAGE_SIZE } from '@core/users/directoryPagination'
import { DirectoryInspector } from '@admin/shared/Directory/DirectoryInspector'
import { Button } from '@ui/components/Button'
import { DataTable, DataTableBody, DataTableCell, DataTableHead, DataTableHeader, DataTableRow } from '@ui/components/DataTable'
import { SkeletonRows } from '@ui/components/Skeleton'
import styles from '@admin/shared/Directory/Directory.module.css'

interface DirectoryAccount {
  id: string
  name: string
  email: string
  avatar?: ReactNode
  access: ReactNode
  status: 'active' | 'pending' | 'suspended'
  lastLogin?: string
}

function Identity({ account, heading = false }: { account: DirectoryAccount; heading?: boolean }) {
  const label = account.name || account.email
  const Group = heading ? 'div' : 'span'
  const Name = heading ? 'h3' : 'strong'
  return (
    <Group className={styles.identity}>
      {account.avatar ?? <span className={styles.initials} aria-hidden="true">{label.slice(0, 1).toUpperCase()}</span>}
      <Group className={styles.identityText}>
        <Name>{label}</Name>
        {label !== account.email && <small>{account.email}</small>}
      </Group>
    </Group>
  )
}

function Status({ value }: { value: DirectoryAccount['status'] }) {
  const t = useT()
  const labelKey = value === 'active'
    ? 'users.status.active'
    : value === 'pending'
      ? 'users.status.pending'
      : 'users.status.suspended'
  return <span className={styles.status} data-status={value}>{t(labelKey)}</span>
}

interface DirectoryProps {
  kind: 'User' | 'Member'
  accounts: DirectoryAccount[]
  selectedId: string | null
  onSelect: (id: string | null) => void
  toolbar: ReactNode
  empty: ReactNode
  loading?: boolean
  pagination: { offset: number; matching: number; busy: boolean; goTo: (offset: number) => void } | null
  children: ReactNode
}

export function AccountDirectory({ kind, accounts, selectedId, onSelect, toolbar, empty, loading, pagination, children }: DirectoryProps) {
  const t = useT()
  const format = useFormat()
  const selected = accounts.find((account) => account.id === selectedId)
  const panelId = useId()
  const listStart = useRef<HTMLDivElement>(null)
  const pagingFrom = useRef<number | null>(null)
  const offset = pagination?.offset
  useEffect(() => {
    if (pagingFrom.current !== null && offset !== pagingFrom.current) {
      pagingFrom.current = null
      listStart.current?.querySelector<HTMLButtonElement>('tbody button')?.focus({ preventScroll: true })
      listStart.current?.scrollIntoView({ block: 'start' })
    }
  }, [offset])

  function turnPage(nextOffset: number) {
    if (!pagination) return
    pagingFrom.current = pagination.offset
    onSelect(null)
    pagination.goTo(nextOffset)
  }

  const selectedRow = useRef<HTMLButtonElement | null>(null)
  function close() {
    onSelect(null)
    selectedRow.current?.focus({ preventScroll: true })
  }

  const staff = kind === 'User'
  return (
    <div className={styles.directory} data-split={Boolean(selected)}>
      <div className={styles.list} ref={listStart}>
        <div className={styles.toolbar}>{toolbar}</div>
        {loading ? <SkeletonRows ariaLabel={t('users.directory.loadingAccounts')} count={3} rowHeight={48} /> : accounts.length === 0 ? empty : (
          <DataTable aria-label={staff ? t('users.directory.usersTableLabel') : t('users.directory.membersTableLabel')} className={styles.table} density="compact">
            <DataTableHead><DataTableRow>
              <DataTableHeader>{staff ? t('users.directory.columnUser') : t('users.directory.columnMember')}</DataTableHeader>
              <DataTableHeader className={styles.accessColumn}>{staff ? t('users.directory.roleColumn') : t('users.directory.accessTagsColumn')}</DataTableHeader>
              <DataTableHeader className={styles.statusColumn}>{t('users.directory.statusColumn')}</DataTableHeader>
              {staff && <DataTableHeader className={styles.loginColumn}>{t('users.directory.lastLoginColumn')}</DataTableHeader>}
            </DataTableRow></DataTableHead>
            <DataTableBody>
              {accounts.map((account) => (
                <DataTableRow
                  key={account.id}
                  aria-label={
                    staff
                      ? t('users.directory.rowUserLabel', { email: account.email })
                      : t('users.directory.rowMemberLabel', { email: account.email })
                  }
                  aria-current={account.id === selectedId || undefined}
                >
                  <DataTableCell>
                    <Button variant="ghost" align="start" className={styles.select} aria-expanded={account.id === selectedId}
                      aria-controls={account.id === selectedId ? panelId : undefined}
                      ref={account.id === selectedId ? selectedRow : undefined}
                      onClick={() => onSelect(account.id)}
                    >
                      <Identity account={account} />
                    </Button>
                  </DataTableCell>
                  <DataTableCell className={styles.accessColumn}><div className={styles.access}>{account.access}</div></DataTableCell>
                  <DataTableCell className={styles.statusColumn}><Status value={account.status} /></DataTableCell>
                  {staff && <DataTableCell className={styles.loginColumn}>{account.lastLogin}</DataTableCell>}
                </DataTableRow>
              ))}
            </DataTableBody>
          </DataTable>
        )}
        {pagination && pagination.matching > 0 && (
          <nav className={styles.pagination} aria-label={staff ? t('users.directory.userPaginationLabel') : t('users.directory.memberPaginationLabel')}>
            <Button variant="secondary" size="sm" disabled={pagination.busy || pagination.offset === 0}
              onClick={() => turnPage(pagination.offset - DIRECTORY_PAGE_SIZE)}>
              {t('users.directory.previous')}
            </Button>
            <output>
              {t('users.directory.pageRange', {
                from: format.number(pagination.offset + 1),
                to: format.number(pagination.offset + accounts.length),
                total: format.number(pagination.matching),
              })}
            </output>
            <Button variant="secondary" size="sm" disabled={pagination.busy || pagination.offset + accounts.length >= pagination.matching}
              onClick={() => turnPage(pagination.offset + DIRECTORY_PAGE_SIZE)}>
              {t('users.directory.next')}
            </Button>
          </nav>
        )}
      </div>
      {selected && (
        <DirectoryInspector
          key={selected.id}
          id={panelId}
          label={staff ? t('users.directory.userDetailsLabel') : t('users.directory.memberDetailsLabel')}
          onClose={close}
          heading={<Identity account={selected} heading />}
          status={<Status value={selected.status} />}
        >
          {children}
        </DirectoryInspector>
      )}
    </div>
  )
}
