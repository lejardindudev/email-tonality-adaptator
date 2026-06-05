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
