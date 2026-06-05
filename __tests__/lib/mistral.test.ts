import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  adaptTone,
  MistralAuthError,
  MistralQuotaError,
  MistralUnreachableError,
} from '@/lib/mistral'

const mockFetch = vi.fn()
vi.stubGlobal('fetch', mockFetch)

function mockResponse(status: number, body: unknown): Response {
  return {
    status,
    ok: status >= 200 && status < 300,
    json: () => Promise.resolve(body),
  } as Response
}

describe('adaptTone', () => {
  beforeEach(() => {
    process.env.MISTRAL_API_KEY = 'test-key'
    mockFetch.mockReset()
  })

  afterEach(() => {
    delete process.env.MISTRAL_API_KEY
  })

  it('throws MistralAuthError when MISTRAL_API_KEY is missing', async () => {
    delete process.env.MISTRAL_API_KEY
    await expect(adaptTone('hello', 'neutre')).rejects.toBeInstanceOf(MistralAuthError)
  })

  it('throws MistralAuthError when Mistral returns 401', async () => {
    mockFetch.mockResolvedValue(mockResponse(401, {}))
    await expect(adaptTone('hello', 'neutre')).rejects.toBeInstanceOf(MistralAuthError)
  })

  it('throws MistralQuotaError when Mistral returns 429', async () => {
    mockFetch.mockResolvedValue(mockResponse(429, {}))
    await expect(adaptTone('hello', 'neutre')).rejects.toBeInstanceOf(MistralQuotaError)
  })

  it('throws MistralUnreachableError on network failure', async () => {
    mockFetch.mockRejectedValue(new Error('fetch failed'))
    await expect(adaptTone('hello', 'neutre')).rejects.toBeInstanceOf(MistralUnreachableError)
  })

  it('throws MistralUnreachableError on non-ok non-401/429 status', async () => {
    mockFetch.mockResolvedValue(mockResponse(503, {}))
    await expect(adaptTone('hello', 'neutre')).rejects.toBeInstanceOf(MistralUnreachableError)
  })

  it('returns text content on success', async () => {
    mockFetch.mockResolvedValue(
      mockResponse(200, {
        choices: [{ message: { content: 'Adapted email text' } }],
      })
    )
    const result = await adaptTone('original email', 'neutre')
    expect(result).toBe('Adapted email text')
  })

  it('sends correct tone system prompt in request body', async () => {
    mockFetch.mockResolvedValue(
      mockResponse(200, { choices: [{ message: { content: 'ok' } }] })
    )
    await adaptTone('test', 'synthetique')

    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string)
    expect(body.messages[0].role).toBe('system')
    expect(body.messages[0].content).toContain('concis')
    expect(body.messages[1].role).toBe('user')
    expect(body.messages[1].content).toContain('test')
  })

  it('uses MISTRAL_MODEL env var when set', async () => {
    process.env.MISTRAL_MODEL = 'mistral-large-latest'
    mockFetch.mockResolvedValue(
      mockResponse(200, { choices: [{ message: { content: 'ok' } }] })
    )
    await adaptTone('test', 'neutre')
    const body = JSON.parse(mockFetch.mock.calls[0][1].body as string)
    expect(body.model).toBe('mistral-large-latest')
    delete process.env.MISTRAL_MODEL
  })
})
