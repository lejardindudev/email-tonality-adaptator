'use client'

import { useState, useRef, useEffect } from 'react'

interface ToneResultProps {
  result: string
  onReinject: (result: string) => void
}

export default function ToneResult({ result, onReinject }: ToneResultProps) {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  async function handleCopy() {
    if (!navigator.clipboard) return
    await navigator.clipboard.writeText(result)
    setCopied(true)
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => setCopied(false), 2000)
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
