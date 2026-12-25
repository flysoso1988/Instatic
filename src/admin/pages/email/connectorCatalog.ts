/**
 * The kinds of mail connector the Email workspace can add, with the wording
 * the setup panel and lists use for each, and the SMTP presets that fill in
 * a well-known provider's server for the owner.
 */
import type { MailConnector, MailConnectorKind } from '@core/mail'
import type { TranslationKey } from '@admin/i18n'

/** Which logo a mark shows. A kind or preset without one falls back to an icon. */
export type ConnectorLogo = 'resend' | 'mailgun' | 'brevo' | 'amazonses' | 'gmail' | 'microsoft' | 'sendgrid' | 'zoho'

export interface ConnectorSpec {
  kind: MailConnectorKind
  label: string
  shortLabelKey: TranslationKey
  descriptionKey: TranslationKey
  /** What the one secret is called for this kind. */
  secretLabelKey: TranslationKey
  /** The same, as it reads in the middle of a sentence. */
  secretNameKey: TranslationKey
  /** Where the owner finds that secret, shown under its field. */
  secretHintKey: TranslationKey
  logo: ConnectorLogo | null
}

/**
 * One-key connectors first: they are the shortest way to working email and
 * they send over HTTPS, which hosts that block the SMTP ports still allow.
 */
export const CONNECTOR_SPECS: readonly ConnectorSpec[] = [
  {
    kind: 'resend',
    label: 'Resend',
    shortLabelKey: 'email.catalog.connectors.resend.shortLabel',
    descriptionKey: 'email.catalog.connectors.resend.description',
    secretLabelKey: 'email.catalog.connectors.resend.secretLabel',
    secretNameKey: 'email.catalog.connectors.resend.secretName',
    secretHintKey: 'email.catalog.connectors.resend.secretHint',
    logo: 'resend',
  },
  {
    kind: 'postmark',
    label: 'Postmark',
    shortLabelKey: 'email.catalog.connectors.postmark.shortLabel',
    descriptionKey: 'email.catalog.connectors.postmark.description',
    secretLabelKey: 'email.catalog.connectors.postmark.secretLabel',
    secretNameKey: 'email.catalog.connectors.postmark.secretName',
    secretHintKey: 'email.catalog.connectors.postmark.secretHint',
    logo: null,
  },
  {
    kind: 'mailgun',
    label: 'Mailgun',
    shortLabelKey: 'email.catalog.connectors.mailgun.shortLabel',
    descriptionKey: 'email.catalog.connectors.mailgun.description',
    secretLabelKey: 'email.catalog.connectors.mailgun.secretLabel',
    secretNameKey: 'email.catalog.connectors.mailgun.secretName',
    secretHintKey: 'email.catalog.connectors.mailgun.secretHint',
    logo: 'mailgun',
  },
  {
    kind: 'brevo',
    label: 'Brevo',
    shortLabelKey: 'email.catalog.connectors.brevo.shortLabel',
    descriptionKey: 'email.catalog.connectors.brevo.description',
    secretLabelKey: 'email.catalog.connectors.brevo.secretLabel',
    secretNameKey: 'email.catalog.connectors.brevo.secretName',
    secretHintKey: 'email.catalog.connectors.brevo.secretHint',
    logo: 'brevo',
  },
  {
    kind: 'ses',
    label: 'Amazon SES',
    shortLabelKey: 'email.catalog.connectors.ses.shortLabel',
    descriptionKey: 'email.catalog.connectors.ses.description',
    secretLabelKey: 'email.catalog.connectors.ses.secretLabel',
    secretNameKey: 'email.catalog.connectors.ses.secretName',
    secretHintKey: 'email.catalog.connectors.ses.secretHint',
    logo: 'amazonses',
  },
  {
    kind: 'smtp',
    label: 'SMTP',
    shortLabelKey: 'email.catalog.connectors.smtp.shortLabel',
    descriptionKey: 'email.catalog.connectors.smtp.description',
    secretLabelKey: 'email.catalog.connectors.smtp.secretLabel',
    secretNameKey: 'email.catalog.connectors.smtp.secretName',
    secretHintKey: 'email.catalog.connectors.smtp.secretHint',
    logo: null,
  },
]

export function getConnectorSpec(kind: MailConnectorKind): ConnectorSpec {
  return CONNECTOR_SPECS.find((spec) => spec.kind === kind) ?? CONNECTOR_SPECS[0]
}

// ─── SMTP presets ──────────────────────────────────────────────────────────

/** A well-known SMTP service: its server, and what its login is made of. */
export interface SmtpPreset {
  id: string
  label: string
  host: string
  port: number
  /** A fixed username, when the provider uses the same word for every account. */
  username?: string
  usernameHintKey: TranslationKey
  passwordHintKey: TranslationKey
  logo: ConnectorLogo | null
}

export const SMTP_PRESETS: readonly SmtpPreset[] = [
  {
    id: 'google',
    label: 'Google',
    host: 'smtp.gmail.com',
    port: 587,
    usernameHintKey: 'email.catalog.presets.google.usernameHint',
    passwordHintKey: 'email.catalog.presets.google.passwordHint',
    logo: 'gmail',
  },
  {
    id: 'microsoft',
    label: 'Microsoft 365',
    host: 'smtp.office365.com',
    port: 587,
    usernameHintKey: 'email.catalog.presets.microsoft.usernameHint',
    passwordHintKey: 'email.catalog.presets.microsoft.passwordHint',
    logo: 'microsoft',
  },
  {
    id: 'sendgrid',
    label: 'SendGrid',
    host: 'smtp.sendgrid.net',
    port: 587,
    username: 'apikey',
    usernameHintKey: 'email.catalog.presets.sendgrid.usernameHint',
    passwordHintKey: 'email.catalog.presets.sendgrid.passwordHint',
    logo: 'sendgrid',
  },
  {
    id: 'zoho',
    label: 'Zoho Mail',
    host: 'smtp.zoho.com',
    port: 587,
    usernameHintKey: 'email.catalog.presets.zoho.usernameHint',
    passwordHintKey: 'email.catalog.presets.zoho.passwordHint',
    logo: 'zoho',
  },
]

/** The preset a stored SMTP host belongs to, so a connected server shows its logo. */
export function smtpPresetForHost(host: string): SmtpPreset | null {
  const name = host.toLowerCase()
  return SMTP_PRESETS.find((preset) => preset.host === name) ?? null
}

export function connectorLogo(connector: Pick<MailConnector, 'kind' | 'config'>): ConnectorLogo | null {
  if (connector.kind === 'smtp') return smtpPresetForHost((connector.config as { host: string }).host)?.logo ?? null
  return getConnectorSpec(connector.kind).logo
}

/** Where a connector sends, in a few words. */
export function connectorEndpoint(connector: MailConnector): string {
  switch (connector.kind) {
    case 'smtp': return `${connector.config.host}:${connector.config.port}`
    case 'ses': return `SES, ${connector.config.region}`
    case 'mailgun': return `Mailgun, ${connector.config.domain}`
    default: return getConnectorSpec(connector.kind).label
  }
}

// ─── Local relays ──────────────────────────────────────────────────────────

const PRIVATE_IPV4 = /^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/
const LOCAL_SUFFIXES = ['.localhost', '.local', '.internal', '.lan', '.home.arpa']

/**
 * Whether a typed SMTP host reads as a relay on this machine or network: a
 * name without a dot, a local-only suffix, or a private IPv4 address. It only
 * decides which hint the form shows; the server resolves the name and is the
 * one that refuses a private address.
 */
export function looksLikeLocalMailHost(host: string): boolean {
  const name = host.trim().toLowerCase().replace(/\.$/, '')
  if (!name) return false
  if (!name.includes('.')) return true
  if (LOCAL_SUFFIXES.some((suffix) => name.endsWith(suffix))) return true
  return /^[0-9.]+$/.test(name) && PRIVATE_IPV4.test(name)
}
