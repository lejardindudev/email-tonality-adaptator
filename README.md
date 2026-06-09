# Email Tonality Adaptator

Paste an email, pick a tone, get an instant rewrite. One-click copy.

Built with Next.js + Mistral API — conceived entirely via an AI-powered workflow.

---

## What it does

- Paste any email text
- Select one of 5 tone presets: **Synthétique, Neutre, Décontracté, Agressif, Empathique**
- Mistral rewrites it instantly
- Copy result in one click — or reinject it as input to chain transformations

---

## How it was built — AI-powered conception

This project follows a structured AI-assisted development methodology:

```
1. Plan        →  Define scope, constraints, and success criteria with the AI
2. PRD         →  Write a full Product Requirements Document (see docs/prd-email-tonality-adaptator.md)
3. Sub-agents  →  Delegate implementation tasks to specialized AI sub-agents
                  (route handler, lib layer, components, wiring)
```

Each layer was implemented independently by a sub-agent working from the PRD as source of truth — no ad-hoc coding, no scope creep.

---

## Stack

| Layer       | Tech                                      |
|-------------|-------------------------------------------|
| Framework   | Next.js (App Router)                      |
| Language    | TypeScript                                |
| LLM         | Mistral API (`mistral-small-latest`)      |
| Deployment  | Local (`next dev`) → Vercel (`main`)      |

---

## File structure

```
app/
├── page.tsx                  # State owner: content + result
├── layout.tsx                # Root layout
├── api/adapt/route.ts        # POST handler → lib/mistral.ts
lib/
├── mistral.ts                # adaptTone(), typed error classes
└── tones.ts                  # 5 tone configs (key, label, systemPrompt)
components/
├── ToneForm.tsx              # Client Component: input + tone selector
└── ToneResult.tsx            # Client Component: result + copy + reinject
docs/
└── prd-email-tonality-adaptator.md
```

---

## Setup

**1. Clone and install**

```bash
npm install
```

**2. Create `.env.local`**

```bash
MISTRAL_API_KEY=your_key_here
MISTRAL_MODEL=mistral-small-latest   # optional
```

**3. Run**

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## API

**POST `/api/adapt`**

```
Request:  { content: string, tone: "synthetique" | "neutre" | "decontracte" | "agressif" | "empathique" }
Response: { result: string }
Errors:   { error: { code: string, message: string } }
```

Typed error codes: `MISTRAL_AUTH_ERROR` (401) · `MISTRAL_QUOTA_EXCEEDED` (429) · `MISTRAL_UNREACHABLE` (503)

---

## Deploy

Push to `main` → Vercel auto-deploys. Set `MISTRAL_API_KEY` in the Vercel dashboard.

---

## Out of scope

Streaming · Auth · History · Custom tones · PDF export · Direct email send
