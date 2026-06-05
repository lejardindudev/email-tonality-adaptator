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
