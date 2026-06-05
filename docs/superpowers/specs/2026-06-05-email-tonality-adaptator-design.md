# Email Tonality Adaptator — Design Brainstorm

_Date : 2026-06-05_

---

## Contexte

Web app Next.js permettant de réécrire un mail selon une tonalité choisie parmi 5 présets fixes, via l'API Mistral.

---

## Stack

| Couche              | Choix                                       |
| ------------------- | ------------------------------------------- |
| Framework           | Next.js (App Router)                        |
| Backend             | Server Components + Route Handler           |
| LLM API             | Mistral (`mistral-large-latest`)            |
| Déploiement initial | Local (`next dev`)                          |
| Déploiement prod    | Vercel                                      |
| Gestion clé API     | `.env.local` (dev) + variable Vercel (prod) |

---

## Tonalités

5 présets fixes :

| Clé           | Label       | Intent                                |
| ------------- | ----------- | ------------------------------------- |
| `synthetique` | Synthétique | Concis, direct, supprime le surplus   |
| `neutre`      | Neutre      | Professionnel, factuel, sans émotion  |
| `decontracte` | Décontracté | Informel, naturel, entre collègues    |
| `agressif`    | Agressif    | Ferme, assertif, sans détour          |
| `empathique`  | Empathique  | Chaleureux, attentionné, compréhensif |

---

## Architecture & Structure fichiers

```
app/
├── page.tsx                  # Shell (state lifting content + result)
├── layout.tsx                # Root layout
├── api/
│   └── adapt/
│       └── route.ts          # POST handler → lib/mistral.ts
lib/
├── mistral.ts                # Client Mistral, adaptTone(), erreurs typées
└── tones.ts                  # Config des 5 tonalités (label + systemPrompt)
components/
├── ToneForm.tsx              # Client Component : textarea + sélecteur + submit
└── ToneResult.tsx            # Client Component : résultat + copier + réinjecter
.env.local                    # MISTRAL_API_KEY, MISTRAL_MODEL (gitignored)
```

---

## Flux de données

```
User saisit mail + choisit tonalité
        ↓
ToneForm POST /api/adapt { content, tone }
        ↓
route.ts lit MISTRAL_API_KEY (serveur uniquement)
        ↓
lib/mistral.ts → API Mistral (system prompt tonalité + contenu mail)
        ↓
Retourne { result: string } ou erreur typée
        ↓
ToneResult affiche résultat
```

---

## Composants

### `ToneForm.tsx`

- Textarea (label "Contenu du mail", min-height 150px)
- Sélecteur tonalité (5 options)
- Bouton "Adapter" — désactivé si vide, état loading pendant appel
- State local : `content`, `tone`, `isLoading`

### `ToneResult.tsx`

- Affiché après génération réussie
- Zone read-only avec le texte adapté
- Bouton **Copier** → `navigator.clipboard.writeText()` + feedback "Copié !" (2s)
- Bouton **Utiliser comme entrée** → remonte `result` dans `content` via callback

### Gestion d'état partagé

`page.tsx` détient `content` + `result` — props descendantes vers les deux composants. Pas de Zustand / Context.

---

## Intégration Mistral

### Prompt structure

```
[system] : systemPrompt de la tonalité sélectionnée (depuis tones.ts)
[user]   : "Voici le mail à adapter :\n\n{content}"
```

### Modèle

- Défaut : `mistral-small-latest`
- Override via `MISTRAL_MODEL` env var

### Erreurs typées (`lib/mistral.ts`)

- `MistralAuthError` — clé invalide / manquante
- `MistralQuotaError` — quota dépassé
- `MistralUnreachableError` — timeout / réseau

---

## Gestion d'erreurs

| Cas                                        | HTTP | `error.code`             | Message utilisateur                                          |
| ------------------------------------------ | ---- | ------------------------ | ------------------------------------------------------------ |
| Clé API invalide / manquante (401 Mistral) | 401  | `MISTRAL_AUTH_ERROR`     | "Clé API Mistral invalide ou manquante."                     |
| Quota dépassé (429 Mistral)                | 429  | `MISTRAL_QUOTA_EXCEEDED` | "Quota Mistral dépassé. Vérifie ton abonnement."             |
| API injoignable / timeout                  | 503  | `MISTRAL_UNREACHABLE`    | "Impossible de joindre l'API Mistral. Vérifie ta connexion." |
| Erreur interne serveur                     | 500  | `SERVER_ERROR`           | "Erreur serveur interne. Consulte les logs."                 |

`route.ts` mappe les erreurs typées de `lib/mistral.ts` vers ces codes avant réponse client.

---

## Déploiement

### Local

```
.env.local
MISTRAL_API_KEY=sk-...
MISTRAL_MODEL=mistral-large-latest
```

`.gitignore` : `.env.local`, `.env*.local`

### Vercel

Variables d'environnement dashboard :

- `MISTRAL_API_KEY`
- `MISTRAL_MODEL` (optionnel)

### Git

- `main` = stable / prod → auto-deploy Vercel
- Développement sur feature branches

---

## Hors scope MVP

- Historique des adaptations
- Authentification utilisateur
- Streaming de la réponse Mistral
- Export PDF / email direct
- Tonalités personnalisées
