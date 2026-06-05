# Email Tonality Adaptator — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Next.js web app that rewrites emails in 5 tone presets via the Mistral API with copy/reinject UX.

**Architecture:** `page.tsx` owns `content`/`result`/`error` state; `ToneForm` and `ToneResult` are stateless Client Components receiving props + callbacks. All Mistral logic lives in `lib/mistral.ts`, called only from the server-side route handler. Typed errors propagate `lib/` → `route.ts` → client as structured JSON.

**Tech Stack:** Next.js 15 (App Router), TypeScript, Tailwind CSS, Vitest + React Testing Library, Mistral REST API (raw fetch)

---

## File Map

| File | Role |
|---|---|
| `app/page.tsx` | State owner: `content`, `result`, `error` — props to children |
| `app/layout.tsx` | Root layout + metadata |
| `app/api/adapt/route.ts` | POST handler → `lib/mistral.ts`; maps typed errors to HTTP codes |
| `lib/mistral.ts` | `adaptTone()`, typed error classes, raw fetch to Mistral |
| `lib/tones.ts` | 5 tone configs: `ToneKey`, `ToneConfig`, `tones`, `TONE_KEYS` |
| `components/ToneForm.tsx` | textarea + tone selector + submit; local `tone`/`isLoading` state |
| `components/ToneResult.tsx` | read-only result + copy (2s feedback) + reinject |
| `__tests__/lib/tones.test.ts` | Unit: tone config shape |
| `__tests__/lib/mistral.test.ts` | Unit: error mapping, response parsing (mocked fetch) |
| `__tests__/components/ToneForm.test.tsx` | Unit: button disabled states |
| `__tests__/components/ToneResult.test.tsx` | Unit: copy feedback, reinject callback |

---

### Task 1: Bootstrap Next.js project

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `tailwind.config.ts`, `postcss.config.mjs`, `app/globals.css`

- [ ] **Step 1: Initialize Next.js in the existing directory**

```powershell
npx create-next-app@latest . --typescript --app --tailwind --eslint --no-src-dir --import-alias "@/*" --yes
```

If prompted about the non-empty directory, confirm to proceed. The tool will not overwrite `.claude/` or `docs/`.

- [ ] **Step 2: Verify project structure**

```powershell
ls
```

Expected: `app/`, `components/` (may not exist yet), `lib/` (may not exist yet), `package.json`, `tsconfig.json`, `next.config.ts`

- [ ] **Step 3: Delete boilerplate content to start clean**

Remove the sample content from `app/page.tsx`:

```tsx
// app/page.tsx — will be replaced in Task 8; stub it clean
export default function Home() {
  return <main />
}
```

Delete `app/globals.css` Tailwind directives are fine — keep them. Remove everything in `public/` except `.gitkeep` if any.

- [ ] **Step 4: Ensure .gitignore covers .env.local**

Open `.gitignore` and verify these lines exist (create-next-app adds them, but confirm):
```
.env*.local
```

- [ ] **Step 5: Create .env.local template (not committed)**

Create `.env.local` at project root:
```
MISTRAL_API_KEY=sk-YOUR-KEY-HERE
# MISTRAL_MODEL=mistral-small-latest
```

- [ ] **Step 6: Confirm dev server starts**

```powershell
npm run dev
```

Expected: `ready - started server on 0.0.0.0:3000`. Ctrl+C to stop.

- [ ] **Step 7: Commit**

```bash
git init
git add -A
git commit -m "chore: bootstrap Next.js project"
```

---

### Task 2: Configure Vitest

**Files:**
- Create: `vitest.config.ts`, `vitest.setup.ts`
- Modify: `package.json`

- [ ] **Step 1: Install test dependencies**

```powershell
npm install -D vitest @vitejs/plugin-react @testing-library/react @testing-library/user-event @testing-library/jest-dom jsdom
```

- [ ] **Step 2: Create vitest.config.ts**

```typescript
// vitest.config.ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
})
```

- [ ] **Step 3: Create vitest.setup.ts**

```typescript
// vitest.setup.ts
import '@testing-library/jest-dom'
```

- [ ] **Step 4: Add test scripts to package.json**

Open `package.json` and add under `"scripts"`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 5: Create test directories**

```powershell
New-Item -ItemType Directory -Force __tests__/lib, __tests__/components
```

- [ ] **Step 6: Verify Vitest runs (no tests yet = ok)**

```powershell
npm test
```

Expected: `No test files found` or `0 tests passed`. No crash.

- [ ] **Step 7: Commit**

```bash
git add vitest.config.ts vitest.setup.ts package.json package-lock.json
git commit -m "chore: add vitest with react testing library"
```

---

### Task 3: lib/tones.ts

**Files:**
- Create: `lib/tones.ts`
- Create: `__tests__/lib/tones.test.ts`

- [ ] **Step 1: Write the failing test**

```typescript
// __tests__/lib/tones.test.ts
import { describe, it, expect } from 'vitest'
import { tones, TONE_KEYS, type ToneKey } from '@/lib/tones'

describe('tones', () => {
  it('exports exactly 5 tone keys', () => {
    expect(TONE_KEYS).toHaveLength(5)
  })

  it('includes all expected keys', () => {
    const expected: ToneKey[] = ['synthetique', 'neutre', 'decontracte', 'agressif', 'empathique']
    expect(TONE_KEYS).toEqual(expect.arrayContaining(expected))
  })

  it('each tone has key, label, and non-empty systemPrompt', () => {
    for (const key of TONE_KEYS) {
      expect(tones[key].key).toBe(key)
      expect(tones[key].label.length).toBeGreaterThan(0)
      expect(tones[key].systemPrompt.length).toBeGreaterThan(20)
    }
  })
})
```

- [ ] **Step 2: Run to confirm failure**

```powershell
npm test -- __tests__/lib/tones.test.ts
```

Expected: FAIL — `Cannot find module '@/lib/tones'`

- [ ] **Step 3: Implement lib/tones.ts**

```typescript
// lib/tones.ts
export type ToneKey = 'synthetique' | 'neutre' | 'decontracte' | 'agressif' | 'empathique'

export interface ToneConfig {
  key: ToneKey
  label: string
  systemPrompt: string
}

export const tones: Record<ToneKey, ToneConfig> = {
  synthetique: {
    key: 'synthetique',
    label: 'Synthétique',
    systemPrompt:
      "Tu es un assistant expert en rédaction d'emails. Réécris ce mail de façon concise et directe. Supprime tout surplus, formules de politesse inutiles et répétitions. Conserve uniquement les informations essentielles et l'intention principale.",
  },
  neutre: {
    key: 'neutre',
    label: 'Neutre',
    systemPrompt:
      "Tu es un assistant expert en rédaction d'emails. Réécris ce mail de façon professionnelle et factuelle. Ton neutre, sans émotion ni familiarité. Style formel standard adapté à un contexte professionnel.",
  },
  decontracte: {
    key: 'decontracte',
    label: 'Décontracté',
    systemPrompt:
      "Tu es un assistant expert en rédaction d'emails. Réécris ce mail de façon informelle et naturelle, comme entre collègues qui se connaissent bien. Ton détendu, phrases courtes, vocabulaire accessible. Évite le jargon corporatif.",
  },
  agressif: {
    key: 'agressif',
    label: 'Agressif',
    systemPrompt:
      "Tu es un assistant expert en rédaction d'emails. Réécris ce mail de façon ferme, assertive et sans détour. Ton direct, phrases affirmatives courtes. Supprime les formules de politesse superflues. L'intention doit être claire et non négociable.",
  },
  empathique: {
    key: 'empathique',
    label: 'Empathique',
    systemPrompt:
      "Tu es un assistant expert en rédaction d'emails. Réécris ce mail de façon chaleureuse et attentionnée. Exprime de la compréhension et de l'intérêt sincère pour l'interlocuteur. Ton bienveillant, inclusif et humain.",
  },
}

export const TONE_KEYS = Object.keys(tones) as ToneKey[]
```

- [ ] **Step 4: Run tests to confirm pass**

```powershell
npm test -- __tests__/lib/tones.test.ts
```

Expected: `3 tests passed`

- [ ] **Step 5: Commit**

```bash
git add lib/tones.ts __tests__/lib/tones.test.ts
git commit -m "feat: add 5 tone configs in lib/tones.ts"
```

---

### Task 4: lib/mistral.ts

**Files:**
- Create: `lib/mistral.ts`
- Create: `__tests__/lib/mistral.test.ts`

- [ ] **Step 1: Write the failing tests**

```typescript
// __tests__/lib/mistral.test.ts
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
```

- [ ] **Step 2: Run to confirm failure**

```powershell
npm test -- __tests__/lib/mistral.test.ts
```

Expected: FAIL — `Cannot find module '@/lib/mistral'`

- [ ] **Step 3: Implement lib/mistral.ts**

```typescript
// lib/mistral.ts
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
```

- [ ] **Step 4: Run tests to confirm pass**

```powershell
npm test -- __tests__/lib/mistral.test.ts
```

Expected: `8 tests passed`

- [ ] **Step 5: Commit**

```bash
git add lib/mistral.ts __tests__/lib/mistral.test.ts
git commit -m "feat: add adaptTone() with typed Mistral errors"
```

---

### Task 5: app/api/adapt/route.ts

**Files:**
- Create: `app/api/adapt/route.ts`

Note: Route handler tests require Next.js test utilities that add significant complexity. Skip unit tests for the route — the logic is thin glue (error mapping). The `lib/` functions are tested; manual smoke test in Task 9 covers the route.

- [ ] **Step 1: Create app/api/adapt/ directory**

```powershell
New-Item -ItemType Directory -Force app/api/adapt
```

- [ ] **Step 2: Implement route.ts**

```typescript
// app/api/adapt/route.ts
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
```

- [ ] **Step 3: Commit**

```bash
git add app/api/adapt/route.ts
git commit -m "feat: add POST /api/adapt route handler"
```

---

### Task 6: components/ToneForm.tsx

**Files:**
- Create: `components/ToneForm.tsx`
- Create: `__tests__/components/ToneForm.test.tsx`

- [ ] **Step 1: Write the failing tests**

```tsx
// __tests__/components/ToneForm.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ToneForm from '@/components/ToneForm'

const defaultProps = {
  content: '',
  onContentChange: vi.fn(),
  onResult: vi.fn(),
  onError: vi.fn(),
}

describe('ToneForm', () => {
  it('renders textarea, tone selector, and submit button', () => {
    render(<ToneForm {...defaultProps} />)
    expect(screen.getByRole('textbox')).toBeInTheDocument()
    expect(screen.getByRole('combobox')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /adapter/i })).toBeInTheDocument()
  })

  it('submit button is disabled when content is empty', () => {
    render(<ToneForm {...defaultProps} content="" />)
    expect(screen.getByRole('button', { name: /adapter/i })).toBeDisabled()
  })

  it('submit button is enabled when content is not empty', () => {
    render(<ToneForm {...defaultProps} content="hello" />)
    expect(screen.getByRole('button', { name: /adapter/i })).not.toBeDisabled()
  })

  it('shows all 5 tone options', () => {
    render(<ToneForm {...defaultProps} />)
    const select = screen.getByRole('combobox')
    expect(select.querySelectorAll('option')).toHaveLength(5)
  })

  it('calls onContentChange when textarea changes', async () => {
    const onContentChange = vi.fn()
    render(<ToneForm {...defaultProps} onContentChange={onContentChange} />)
    await userEvent.type(screen.getByRole('textbox'), 'a')
    expect(onContentChange).toHaveBeenCalled()
  })
})
```

- [ ] **Step 2: Run to confirm failure**

```powershell
npm test -- __tests__/components/ToneForm.test.tsx
```

Expected: FAIL — `Cannot find module '@/components/ToneForm'`

- [ ] **Step 3: Implement components/ToneForm.tsx**

```tsx
// components/ToneForm.tsx
'use client'

import { useState } from 'react'
import { TONE_KEYS, tones } from '@/lib/tones'
import type { ToneKey } from '@/lib/tones'

interface ToneFormProps {
  content: string
  onContentChange: (value: string) => void
  onResult: (result: string) => void
  onError: (message: string) => void
}

export default function ToneForm({ content, onContentChange, onResult, onError }: ToneFormProps) {
  const [tone, setTone] = useState<ToneKey>('neutre')
  const [isLoading, setIsLoading] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setIsLoading(true)
    onError('')

    try {
      const res = await fetch('/api/adapt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, tone }),
      })

      const data = (await res.json()) as {
        result?: string
        error?: { code: string; message: string }
      }

      if (!res.ok || !data.result) {
        const code = data.error?.code ?? ''
        if (code === 'MISTRAL_AUTH_ERROR') {
          onError('Clé API Mistral invalide ou manquante.')
        } else if (code === 'MISTRAL_QUOTA_EXCEEDED') {
          onError('Quota Mistral dépassé. Vérifie ton abonnement.')
        } else if (code === 'MISTRAL_UNREACHABLE') {
          onError("Impossible de joindre l'API Mistral. Vérifie ta connexion.")
        } else {
          onError('Erreur serveur interne. Consulte les logs.')
        }
        return
      }

      onResult(data.result)
    } catch {
      onError("Impossible de joindre l'API Mistral. Vérifie ta connexion.")
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1">
        <span className="font-medium text-sm">Contenu du mail</span>
        <textarea
          value={content}
          onChange={(e) => onContentChange(e.target.value)}
          className="min-h-[150px] rounded-md border border-gray-300 p-3 resize-y focus:outline-none focus:ring-2 focus:ring-blue-500"
          placeholder="Collez votre mail ici…"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="font-medium text-sm">Tonalité</span>
        <select
          value={tone}
          onChange={(e) => setTone(e.target.value as ToneKey)}
          className="rounded-md border border-gray-300 p-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {TONE_KEYS.map((key) => (
            <option key={key} value={key}>
              {tones[key].label}
            </option>
          ))}
        </select>
      </label>

      <button
        type="submit"
        disabled={!content.trim() || isLoading}
        className="rounded-md bg-blue-600 px-4 py-2 font-medium text-white transition-opacity hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isLoading ? 'Adaptation en cours…' : 'Adapter'}
      </button>
    </form>
  )
}
```

- [ ] **Step 4: Run tests to confirm pass**

```powershell
npm test -- __tests__/components/ToneForm.test.tsx
```

Expected: `5 tests passed`

- [ ] **Step 5: Commit**

```bash
git add components/ToneForm.tsx __tests__/components/ToneForm.test.tsx
git commit -m "feat: add ToneForm component"
```

---

### Task 7: components/ToneResult.tsx

**Files:**
- Create: `components/ToneResult.tsx`
- Create: `__tests__/components/ToneResult.test.tsx`

- [ ] **Step 1: Write the failing tests**

```tsx
// __tests__/components/ToneResult.test.tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ToneResult from '@/components/ToneResult'

const RESULT_TEXT = 'This is the adapted email.'

describe('ToneResult', () => {
  it('renders the result text in a readonly textarea', () => {
    render(<ToneResult result={RESULT_TEXT} onReinject={vi.fn()} />)
    const textarea = screen.getByRole('textbox')
    expect(textarea).toHaveValue(RESULT_TEXT)
    expect(textarea).toHaveAttribute('readonly')
  })

  it('renders copy and reinject buttons', () => {
    render(<ToneResult result={RESULT_TEXT} onReinject={vi.fn()} />)
    expect(screen.getByRole('button', { name: /copier/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /utiliser comme entrée/i })).toBeInTheDocument()
  })

  it('calls onReinject with result text when reinject button clicked', async () => {
    const onReinject = vi.fn()
    render(<ToneResult result={RESULT_TEXT} onReinject={onReinject} />)
    await userEvent.click(screen.getByRole('button', { name: /utiliser comme entrée/i }))
    expect(onReinject).toHaveBeenCalledWith(RESULT_TEXT)
  })

  it('shows "Copié !" feedback after copy click then resets', async () => {
    vi.useFakeTimers()
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    })
    render(<ToneResult result={RESULT_TEXT} onReinject={vi.fn()} />)

    await userEvent.click(screen.getByRole('button', { name: /copier/i }))
    expect(screen.getByRole('button', { name: /copié/i })).toBeInTheDocument()

    await act(() => { vi.advanceTimersByTime(2000) })
    expect(screen.getByRole('button', { name: /^copier$/i })).toBeInTheDocument()
    vi.useRealTimers()
  })
})
```

- [ ] **Step 2: Run to confirm failure**

```powershell
npm test -- __tests__/components/ToneResult.test.tsx
```

Expected: FAIL — `Cannot find module '@/components/ToneResult'`

- [ ] **Step 3: Implement components/ToneResult.tsx**

```tsx
// components/ToneResult.tsx
'use client'

import { useState } from 'react'

interface ToneResultProps {
  result: string
  onReinject: (result: string) => void
}

export default function ToneResult({ result, onReinject }: ToneResultProps) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    await navigator.clipboard.writeText(result)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="flex flex-col gap-3">
      <textarea
        readOnly
        value={result}
        className="min-h-[150px] rounded-md border border-gray-300 bg-gray-50 p-3 resize-y"
      />
      <div className="flex gap-2">
        <button
          onClick={handleCopy}
          className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium transition-colors hover:bg-gray-50"
        >
          {copied ? 'Copié !' : 'Copier'}
        </button>
        <button
          onClick={() => onReinject(result)}
          className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium transition-colors hover:bg-gray-50"
        >
          Utiliser comme entrée
        </button>
      </div>
    </div>
  )
}
```

- [ ] **Step 4: Run tests to confirm pass**

```powershell
npm test -- __tests__/components/ToneResult.test.tsx
```

Expected: `4 tests passed`

- [ ] **Step 5: Commit**

```bash
git add components/ToneResult.tsx __tests__/components/ToneResult.test.tsx
git commit -m "feat: add ToneResult component with copy feedback"
```

---

### Task 8: app/page.tsx + app/layout.tsx

**Files:**
- Modify: `app/page.tsx`
- Modify: `app/layout.tsx`

- [ ] **Step 1: Implement app/page.tsx**

```tsx
// app/page.tsx
'use client'

import { useState } from 'react'
import ToneForm from '@/components/ToneForm'
import ToneResult from '@/components/ToneResult'

export default function Home() {
  const [content, setContent] = useState('')
  const [result, setResult] = useState('')
  const [error, setError] = useState('')

  function handleResult(value: string) {
    setResult(value)
    setError('')
  }

  function handleError(message: string) {
    setError(message)
    setResult('')
  }

  function handleReinject(value: string) {
    setContent(value)
    setResult('')
    setError('')
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-12 flex flex-col gap-8">
      <h1 className="text-2xl font-bold tracking-tight">Email Tonality Adaptator</h1>

      <ToneForm
        content={content}
        onContentChange={setContent}
        onResult={handleResult}
        onError={handleError}
      />

      {error && (
        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-red-700 text-sm">
          {error}
        </p>
      )}

      {result && !error && (
        <ToneResult result={result} onReinject={handleReinject} />
      )}
    </main>
  )
}
```

- [ ] **Step 2: Implement app/layout.tsx**

```tsx
// app/layout.tsx
import type { Metadata } from 'next'
import { Geist } from 'next/font/google'
import './globals.css'

const geist = Geist({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'Email Tonality Adaptator',
  description: 'Réécris tes emails selon la tonalité de ton choix',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body className={geist.className}>{children}</body>
    </html>
  )
}
```

- [ ] **Step 3: Run full test suite to confirm nothing broke**

```powershell
npm test
```

Expected: all tests pass

- [ ] **Step 4: Commit**

```bash
git add app/page.tsx app/layout.tsx
git commit -m "feat: wire page.tsx with ToneForm and ToneResult"
```

---

### Task 9: Manual smoke test

**Files:** none — verification only

- [ ] **Step 1: Ensure .env.local has a real API key**

Open `.env.local` and replace the placeholder:
```
MISTRAL_API_KEY=sk-<your-actual-key>
```

- [ ] **Step 2: Start dev server**

```powershell
npm run dev
```

- [ ] **Step 3: Open browser at http://localhost:3000**

Verify the page loads with the form.

- [ ] **Step 4: Smoke test — happy path**

1. Paste a sample email in the textarea
2. Select "Synthétique"
3. Click "Adapter"
4. Confirm result appears in the result zone
5. Click "Copier" — verify button shows "Copié !" for ~2s
6. Click "Utiliser comme entrée" — verify result moves to textarea, result zone clears

- [ ] **Step 5: Smoke test — disabled button**

Clear the textarea. Confirm "Adapter" button is disabled.

- [ ] **Step 6: Smoke test — error path**

Temporarily set `MISTRAL_API_KEY=invalid` in `.env.local`, restart `next dev`, try to adapt. Confirm error message "Clé API Mistral invalide ou manquante." appears in red.

Restore the real key and restart.

- [ ] **Step 7: Run final test suite**

```powershell
npm test
```

Expected: all tests green.

- [ ] **Step 8: Final commit**

```bash
git add -A
git commit -m "feat: complete Email Tonality Adaptator MVP"
```
