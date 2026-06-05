# Email Tonality Adaptator — Project Context

## Stack

- **Framework**: Next.js (App Router)
- **Language**: TypeScript
- **LLM**: Mistral API (`mistral-small-latest` par défaut)
- **Déploiement**: Local (`next dev`) → Vercel (`main` branch)

## Structure de fichiers (source de vérité)

```
app/
├── page.tsx                  # State owner : content + result
├── layout.tsx                # Root layout uniquement
├── api/adapt/route.ts        # POST handler → lib/mistral.ts
lib/
├── mistral.ts                # adaptTone(), typed error classes
└── tones.ts                  # 5 tone configs (key, label, systemPrompt)
components/
├── ToneForm.tsx              # Client Component
└── ToneResult.tsx            # Client Component
```

Ne pas créer de fichiers hors de cette structure sans raison explicite.

## Règles critiques

**Clé API** : `MISTRAL_API_KEY` est lue uniquement dans `route.ts` (serveur).
Elle ne doit jamais apparaître dans un Client Component, ni être exposée au bundle front.

**State management** : `page.tsx` détient `content` et `result`.
Pas de Zustand, pas de Context — props descendantes uniquement.

**Logique métier** : dans `lib/`, pas dans les composants, pas dans `page.tsx`.

**Modèle Mistral** : `MISTRAL_MODEL` env var, défaut `mistral-small-latest`.
Ne pas hardcoder de nom de modèle ailleurs que dans `lib/mistral.ts`.

## Erreurs typées

`MistralAuthError` / `MistralQuotaError` / `MistralUnreachableError` — définies dans `lib/mistral.ts`, mappées vers HTTP dans `route.ts`. Ne pas gérer les erreurs Mistral dans les composants.

## Hors scope — ne pas implémenter

- Streaming de la réponse Mistral
- Authentification utilisateur
- Historique / persistance
- Tonalités personnalisées
- Export PDF ou envoi email direct

## Référence

PRD complet : `docs/prd-email-tonality-adaptator.md`
