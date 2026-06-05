import { NextRequest, NextResponse } from 'next/server'
import { adaptTone, MistralAuthError, MistralQuotaError, MistralUnreachableError } from '@/lib/mistral'
import { TONE_KEYS } from '@/lib/tones'
import type { ToneKey } from '@/lib/tones'

export async function POST(request: NextRequest) {
  const body = (await request.json()) as { content?: string; tone?: string }

  if (!body.content?.trim() || !body.tone) {
    return NextResponse.json(
      { error: { code: 'BAD_REQUEST', message: 'content and tone are required' } },
      { status: 400 }
    )
  }

  if (!TONE_KEYS.includes(body.tone as ToneKey)) {
    return NextResponse.json(
      { error: { code: 'BAD_REQUEST', message: `Invalid tone: ${body.tone}` } },
      { status: 400 }
    )
  }

  try {
    const result = await adaptTone(body.content, body.tone as ToneKey)
    return NextResponse.json({ result })
  } catch (err) {
    if (err instanceof MistralAuthError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: 401 })
    }
    if (err instanceof MistralQuotaError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: 429 })
    }
    if (err instanceof MistralUnreachableError) {
      return NextResponse.json({ error: { code: err.code, message: err.message } }, { status: 503 })
    }
    console.error('[/api/adapt] Unexpected error:', err)
    return NextResponse.json(
      { error: { code: 'SERVER_ERROR', message: 'Internal server error' } },
      { status: 500 }
    )
  }
}
