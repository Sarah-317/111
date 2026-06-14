import { callMimo, isMimoConfigured } from './mimoClient.js'
import type { CustomAgentConfig, CustomAgentRunResult } from '../../shared/types.js'

// 内存存储（Demo用）
const customAgents: Map<string, CustomAgentConfig> = new Map()

export function createCustomAgent(config: Omit<CustomAgentConfig, 'id' | 'createdAt'>): CustomAgentConfig {
  const id = `custom-${Date.now()}`
  const agent: CustomAgentConfig = {
    ...config,
    id,
    createdAt: new Date().toISOString(),
  }
  customAgents.set(id, agent)
  return agent
}

export function getCustomAgents(): CustomAgentConfig[] {
  return Array.from(customAgents.values())
}

export function getCustomAgent(id: string): CustomAgentConfig | undefined {
  return customAgents.get(id)
}

export function deleteCustomAgent(id: string): boolean {
  return customAgents.delete(id)
}

export async function runCustomAgent(agentId: string, userInput: string): Promise<CustomAgentRunResult> {
  const agent = customAgents.get(agentId)
  if (!agent) throw new Error('Agent not found')

  if (!isMimoConfigured()) throw new Error('Mimo API not configured')

  return callMimo([
    { role: 'system', content: agent.systemPrompt },
    { role: 'user', content: userInput }
  ], { temperature: agent.temperature, maxTokens: agent.maxTokens })
}
