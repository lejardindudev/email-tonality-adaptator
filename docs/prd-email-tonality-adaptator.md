# PRD — Email Tonality Adaptator

_Date: 2026-06-05_

---

## Overview

**Problem:** Writing emails in the right tone for a given context is time-consuming and cognitively demanding. Users rewrite the same content multiple times to match different audiences.

**Proposed solution:** A Next.js web app that rewrites any email in one of 5 fixed tone presets via the Mistral API — single input, instant rewrite, one-click copy.

**Success metric:** User copies the adapted result without editing it.

---

## User Stories

1. As a user, I want to paste my email and select a tone so that I get a rewritten version immediately.
2. As a user, I want to see a loading state while the rewrite is in progress so that I know the app is working.
3. As a user, I want to copy the adapted result in one click so that I can paste it directly into my email client.
4. As a user, I want to use the adapted result as new input so that I can chain tone transformations.
5. As a user, I want to see a clear error message when something goes wrong so that I know what to fix.

---

## Acceptance Criteria

### Story 1 — Paste + select + submit

- ✅ Textarea accepts any text; tone selector shows 5 presets (Synthétique, Neutre, Décontracté, Agressif, Empathique)
- ✅ "Adapter" button triggers POST `/api/adapt` with `{ content, tone }`
- ❌ Button disabled when textarea is empty
- ❌ Button disabled during in-flight request (prevents double-submit)

### Story 2 — Loading state

- ✅ Button shows loading indicator while awaiting Mistral response
- ❌ UI not blocked; user can see the form is in a pending state

### Story 3 — Copy result

- ✅ Result displayed in read-only zone after successful response
- ✅ "Copier" button writes text to clipboard
- ✅ Button shows "Copié !" feedback for 2 seconds then resets
- ❌ Copy button only visible when a result exists

### Story 4 — Reinject result as input

- ✅ "Utiliser comme entrée" button replaces textarea content with current result
- ✅ Result zone clears after reinjection (ready for next adaptation)

### Story 5 — Error handling

- ✅ Auth error (401) → "Clé API Mistral invalide ou manquante."
- ✅ Quota error (429) → "Quota Mistral dépassé. Vérifie ton abonnement."
- ✅ Unreachable (timeout/network) → "Impossible de joindre l'API Mistral. Vérifie ta connexion."
- ✅ Internal server error (500) → "Erreur serveur interne. Consulte les logs."
- ❌ Error message replaces result zone; no crash

---

## Technical Spec

### Files

| File                        | Role                                                             |
| --------------------------- | ---------------------------------------------------------------- |
| `app/page.tsx`              | State owner: `content`, `result` — props to children             |
| `app/layout.tsx`            | Root layout                                                      |
| `app/api/adapt/route.ts`    | POST handler → `lib/mistral.ts`; maps typed errors to HTTP codes |
| `lib/mistral.ts`            | Mistral client, `adaptTone()`, typed error classes               |
| `lib/tones.ts`              | 5 tone configs: key, label, systemPrompt                         |
| `components/ToneForm.tsx`   | Client Component: textarea + tone selector + submit              |
| `components/ToneResult.tsx` | Client Component: result display + copy + reinject               |

### API

**POST `/api/adapt`**

```
Request:  { content: string, tone: keyof Tones }
Response: { result: string }
Errors:   { error: { code: string, message: string } }
```

### Mistral prompt structure

```
[system] systemPrompt from tones.ts for selected tone
[user]   "Voici le mail à adapter :\n\n{content}"
```

Model: `MISTRAL_MODEL` env var (default: `mistral-small-latest`)

### Typed errors

- `MistralAuthError` → HTTP 401, code `MISTRAL_AUTH_ERROR`
- `MistralQuotaError` → HTTP 429, code `MISTRAL_QUOTA_EXCEEDED`
- `MistralUnreachableError` → HTTP 503, code `MISTRAL_UNREACHABLE`

### Environment variables

```
MISTRAL_API_KEY   # required
MISTRAL_MODEL     # optional, defaults to mistral-large-latest
```

`.env.local` for dev (gitignored). Vercel dashboard for prod.

### Deployment

- **Dev:** `next dev` with `.env.local`
- **Prod:** Vercel, auto-deploy from `main`
- **Branch strategy:** feature branches → `main`

---

## Out of Scope

- Streaming Mistral responses
- User authentication
- Adaptation history / persistence
- Custom tone presets
- PDF export or direct email send
- Internationalization (UI language fixed)

---

## Open Questions

_None — design doc is complete._
