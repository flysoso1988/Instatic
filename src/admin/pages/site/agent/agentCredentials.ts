import { fetchScopeDefault } from './agentApi'
import type { AgentSliceConfig, AgentSliceGet } from './agentSliceTypes'

export interface ResolvedCredentials {
  credentialId: string
  modelId: string
}

/**
 * Resolve the `(credentialId, modelId)` to use: the staged picker selection if
 * present, otherwise the per-scope default fetched from the server. Shared by
 * `loadScopeDefault` (panel open) and `ensureConversationId` (first send) so the
 * default is fetched at most once — whichever runs first stages the values and
 * the other reuses them, never double-fetching.
 */
export async function resolveScopeCredentials(
  get: AgentSliceGet,
  config: AgentSliceConfig,
  signal?: AbortSignal,
): Promise<ResolvedCredentials | null> {
  signal?.throwIfAborted()
  const credentialId = get().agentActiveCredentialId
  const modelId = get().agentActiveModelId
  if (credentialId && modelId) return { credentialId, modelId }
  const credentials = await fetchScopeDefault(config.scope, signal)
  signal?.throwIfAborted()
  return credentials
}
