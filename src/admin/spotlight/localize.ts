import {
  t as translateNow,
  type Locale,
  type TranslateParams,
  type TranslationKey,
} from '@admin/i18n'
import type { Command, CommandArg, Scope, SpotlightProvider } from './types'

export type Translate = (key: TranslationKey, params?: TranslateParams) => string

export type CommandDefinition = Omit<
  Command,
  | 'title'
  | 'titleKey'
  | 'titleParams'
  | 'titleParamKeys'
  | 'subtitle'
  | 'subtitleKey'
  | 'subtitleParams'
  | 'subtitleParamKeys'
> & {
  title?: string
  titleKey?: TranslationKey
  titleParams?: TranslateParams
  titleParamKeys?: Record<string, TranslationKey>
  subtitle?: string
  subtitleKey?: TranslationKey
  subtitleParams?: TranslateParams
  subtitleParamKeys?: Record<string, TranslationKey>
}

function resolveParamKeys(
  params: TranslateParams | undefined,
  paramKeys: Record<string, TranslationKey> | undefined,
  translate: Translate,
): TranslateParams | undefined {
  if (!paramKeys) return params
  const merged: TranslateParams = { ...params }
  for (const [name, key] of Object.entries(paramKeys)) {
    merged[name] = translate(key)
  }
  return merged
}

export function defineCommand(def: CommandDefinition): Command {
  const {
    title,
    titleKey,
    titleParams,
    titleParamKeys,
    subtitle,
    subtitleKey,
    subtitleParams,
    subtitleParamKeys,
    ...rest
  } = def

  const command: Command = { ...rest, title: title ?? '' }

  if (titleKey) {
    command.titleKey = titleKey
    if (titleParams) command.titleParams = titleParams
    if (titleParamKeys) command.titleParamKeys = titleParamKeys
    Object.defineProperty(command, 'title', {
      enumerable: true,
      configurable: true,
      get() {
        return translateNow(
          titleKey,
          resolveParamKeys(titleParams, titleParamKeys, translateNow),
        )
      },
    })
  }

  if (subtitleKey) {
    command.subtitleKey = subtitleKey
    if (subtitleParams) command.subtitleParams = subtitleParams
    if (subtitleParamKeys) command.subtitleParamKeys = subtitleParamKeys
    Object.defineProperty(command, 'subtitle', {
      enumerable: true,
      configurable: true,
      get() {
        return translateNow(
          subtitleKey,
          resolveParamKeys(subtitleParams, subtitleParamKeys, translateNow),
        )
      },
    })
  } else if (subtitle !== undefined) {
    command.subtitle = subtitle
  }

  return command
}

export type CommandArgDefinition = Omit<
  CommandArg,
  'label' | 'labelKey' | 'labelParams' | 'placeholder' | 'placeholderKey' | 'placeholderParams'
> & {
  label?: string
  labelKey?: TranslationKey
  labelParams?: TranslateParams
  placeholder?: string
  placeholderKey?: TranslationKey
  placeholderParams?: TranslateParams
}

export function defineArg(def: CommandArgDefinition): CommandArg {
  const {
    label,
    labelKey,
    labelParams,
    placeholder,
    placeholderKey,
    placeholderParams,
    ...rest
  } = def

  const arg: CommandArg = { ...rest, label: label ?? '' }

  if (labelKey) {
    arg.labelKey = labelKey
    if (labelParams) arg.labelParams = labelParams
    Object.defineProperty(arg, 'label', {
      enumerable: true,
      configurable: true,
      get() {
        return translateNow(labelKey, labelParams)
      },
    })
  }

  if (placeholderKey) {
    arg.placeholderKey = placeholderKey
    if (placeholderParams) arg.placeholderParams = placeholderParams
    Object.defineProperty(arg, 'placeholder', {
      enumerable: true,
      configurable: true,
      get() {
        return translateNow(placeholderKey, placeholderParams)
      },
    })
  } else if (placeholder !== undefined) {
    arg.placeholder = placeholder
  }

  return arg
}

export function translateForLocale(locale?: Locale): Translate {
  return (key, params) => translateNow(key, params, locale)
}

export function commandTitle(command: Command, translate: Translate = translateNow): string {
  return command.titleKey
    ? translate(
        command.titleKey,
        resolveParamKeys(command.titleParams, command.titleParamKeys, translate),
      )
    : command.title
}

export function commandSubtitle(
  command: Command,
  translate: Translate = translateNow,
): string | undefined {
  return command.subtitleKey
    ? translate(
        command.subtitleKey,
        resolveParamKeys(command.subtitleParams, command.subtitleParamKeys, translate),
      )
    : command.subtitle
}

export function argLabel(arg: CommandArg, translate: Translate = translateNow): string {
  return arg.labelKey ? translate(arg.labelKey, arg.labelParams) : arg.label
}

export function argOptionLabel(
  option: { value: string; label?: string; labelKey?: TranslationKey },
  translate: Translate = translateNow,
): string {
  return option.labelKey ? translate(option.labelKey) : (option.label ?? option.value)
}

export function argPlaceholder(
  arg: CommandArg,
  translate: Translate = translateNow,
): string | undefined {
  return arg.placeholderKey
    ? translate(arg.placeholderKey, arg.placeholderParams)
    : arg.placeholder
}

export function scopeTitle(scope: Scope, translate: Translate = translateNow): string {
  return scope.titleKey ? translate(scope.titleKey) : (scope.title ?? scope.id)
}

export function scopePlaceholder(scope: Scope, translate: Translate = translateNow): string | undefined {
  return scope.placeholderKey ? translate(scope.placeholderKey) : scope.placeholder
}

export function providerLabel(
  provider: SpotlightProvider,
  translate: Translate = translateNow,
): string {
  return provider.labelKey
    ? translate(provider.labelKey)
    : (provider.label ?? provider.id)
}
