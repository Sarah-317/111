import dotenv from 'dotenv'
dotenv.config()

const MIMO_API_KEY = process.env.MIMO_API_KEY || ''
const MIMO_BASE_URL = process.env.MIMO_BASE_URL || 'https://api.mimo-v2.com/v1'
const MIMO_MODEL = process.env.MIMO_MODEL || 'mimo-v2.5'

interface MimoMessage {
  role: 'system' | 'user' | 'assistant'
  content: string
}

interface MimoResponse {
  content: string
  reasoning?: string
  usage?: { prompt_tokens: number; completion_tokens: number; total_tokens: number }
}

export async function callMimo(
  messages: MimoMessage[],
  options?: { temperature?: number; maxTokens?: number }
): Promise<MimoResponse> {
  const temperature = options?.temperature ?? 0.7
  const maxTokens = options?.maxTokens ?? 2048

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 60000) // 60s超时

  try {
    console.log(`[Mimo] Calling ${MIMO_MODEL} with ${messages.length} messages...`)
    const response = await fetch(`${MIMO_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api-key': MIMO_API_KEY,
      },
      body: JSON.stringify({
        model: MIMO_MODEL,
        messages,
        max_completion_tokens: maxTokens,
        temperature,
      }),
      signal: controller.signal,
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('[Mimo] API error:', response.status, errorText)
      throw new Error(`Mimo API error: ${response.status} - ${errorText.substring(0, 200)}`)
    }

    const data = await response.json()
    const choice = data.choices?.[0]
    const content = choice?.message?.content || ''
    const reasoning = choice?.message?.reasoning_content

    console.log(`[Mimo] Response received: ${content.length} chars, usage:`, data.usage)

    return {
      content,
      reasoning,
      usage: data.usage,
    }
  } catch (error: unknown) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.error('[Mimo] Request timed out after 60s')
      throw new Error('Mimo API request timed out')
    }
    console.error('[Mimo] API call failed:', error)
    throw error
  } finally {
    clearTimeout(timeout)
  }
}

export function isMimoConfigured(): boolean {
  return MIMO_API_KEY.length > 0
}

export { MIMO_API_KEY, MIMO_BASE_URL, MIMO_MODEL }
