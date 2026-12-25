import { plural, type MessageKey } from '../messages'

export const en = {
  common: {
    save: 'Save',
    cancel: 'Cancel',
    pluginsInError: plural({
      one: '{count} plugin needs attention',
      other: '{count} plugins need attention',
    }),
  },
  account: {
    title: 'Account',
    sectionsLabel: 'Account sections',
    tabs: {
      overview: 'Overview',
      sessions: 'Active devices',
      activity: 'Sign-in history',
    },
    overview: {
      signInDetails: 'Sign-in details',
      accountProtection: 'Account protection',
      preferences: 'Preferences',
    },
    preferences: {
      languageLabel: 'Interface language',
      languageDescription: 'Language used across the admin interface.',
      languageSaved: 'Interface language updated.',
      languageSaveFailed: 'Could not save language preference.',
    },
  },
} as const

export type Messages = typeof en
export type TranslationKey = MessageKey<Messages>
