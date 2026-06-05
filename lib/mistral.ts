import { tones } from './tones'
import type { ToneKey } from './tones'

export class MistralAuthError extends Error {
  readonly code = 'MISTRAL_AUTH_ERROR' as const
  constructor(message: string) {
    super(message)
    this.name = 'MistralAuthError'
  }
}

export class MistralQuotaError extends Error {
  readonly code = 'MISTRAL_QUOTA_EXCEEDED' as const
  constructor(message: string) {
    super(message)
    this.name = 'MistralQuotaError'
  }
}

export class MistralUnreachableError extends Error {
  readonly code = 'MISTRAL_UNREACHABLE' as const
  constructor(message: string) {
    super(message)
    this.name = 'MistralUnreachableError'
  }
}

const MISTRAL_CHAT_URL = 'https://api.mistral.ai/v1/chat/completions'

export async function adaptTone(content: string, tone: ToneKey): Promise<string> {
  const apiKey = process.env.MISTRAL_API_KEY
  if (!apiKey) throw new MistralAuthError('MISTRAL_API_KEY is not set')

  const model = process.env.MISTRAL_MODEL ?? 'mistral-small-latest'

  let response: Response
  try {
    response = await fetch(MISTRAL_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: tones[tone].systemPrompt },
          { role: 'user', content: `Voici le mail à adapter :\n\n${content}` },
        ],
      }),
      signal: AbortSignal.timeout(30_000),
    })
  } catch {
    throw new MistralUnreachableError('Cannot reach Mistral API')
  }

  if (response.status === 401) throw new MistralAuthError('Invalid or missing API key')
  if (response.status === 429) throw new MistralQuotaError('Quota exceeded')
  if (!response.ok) throw new MistralUnreachableError(`Mistral API error: ${response.status}`)

  const data = (await response.json()) as {
    choices: Array<{ message: { content: string } }>
  }
  const text = data.choices?.[0]?.message?.content
  if (!text) throw new MistralUnreachableError('Empty response from Mistral')
  return text
}
