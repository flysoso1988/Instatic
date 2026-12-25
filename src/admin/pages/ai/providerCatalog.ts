import type { TranslationKey } from '@admin/i18n'

export type ProviderId = 'anthropic' | 'openai' | 'openrouter' | 'ollama' | 'openai-compatible'
export type ProviderAuthMode = 'apiKey' | 'baseUrl'

export interface ProviderSpec {
  id: ProviderId
  labelKey: TranslationKey
  shortLabelKey: TranslationKey
  descriptionKey: TranslationKey
  authMode: ProviderAuthMode
  endpointLabelKey: TranslationKey
}

export const PROVIDER_SPECS: ProviderSpec[] = [
  {
    id: 'anthropic',
    labelKey: 'ai.providers.specs.anthropic.label',
    shortLabelKey: 'ai.providers.specs.anthropic.shortLabel',
    descriptionKey: 'ai.providers.specs.anthropic.description',
    authMode: 'apiKey',
    endpointLabelKey: 'ai.providers.specs.anthropic.endpointLabel',
  },
  {
    id: 'openai',
    labelKey: 'ai.providers.specs.openai.label',
    shortLabelKey: 'ai.providers.specs.openai.shortLabel',
    descriptionKey: 'ai.providers.specs.openai.description',
    authMode: 'apiKey',
    endpointLabelKey: 'ai.providers.specs.openai.endpointLabel',
  },
  {
    id: 'openrouter',
    labelKey: 'ai.providers.specs.openrouter.label',
    shortLabelKey: 'ai.providers.specs.openrouter.shortLabel',
    descriptionKey: 'ai.providers.specs.openrouter.description',
    authMode: 'apiKey',
    endpointLabelKey: 'ai.providers.specs.openrouter.endpointLabel',
  },
  {
    id: 'ollama',
    labelKey: 'ai.providers.specs.ollama.label',
    shortLabelKey: 'ai.providers.specs.ollama.shortLabel',
    descriptionKey: 'ai.providers.specs.ollama.description',
    authMode: 'baseUrl',
    endpointLabelKey: 'ai.providers.specs.ollama.endpointLabel',
  },
  {
    id: 'openai-compatible',
    labelKey: 'ai.providers.specs.openaiCompatible.label',
    shortLabelKey: 'ai.providers.specs.openaiCompatible.shortLabel',
    descriptionKey: 'ai.providers.specs.openaiCompatible.description',
    authMode: 'baseUrl',
    endpointLabelKey: 'ai.providers.specs.openaiCompatible.endpointLabel',
  },
]

export function getProviderSpec(providerId: ProviderId): ProviderSpec {
  const spec = PROVIDER_SPECS.find((provider) => provider.id === providerId)
  if (!spec) throw new Error(`Unknown AI provider: ${providerId}`)
  return spec
}
