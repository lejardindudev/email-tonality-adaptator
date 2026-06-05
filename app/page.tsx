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
