import { describe, it, expect, vi } from 'vitest'
import { render, screen, act, fireEvent } from '@testing-library/react'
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
    vi.useFakeTimers({ toFake: ['setTimeout'] })
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    })
    render(<ToneResult result={RESULT_TEXT} onReinject={vi.fn()} />)

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: /copier/i }))
    })
    expect(screen.getByRole('button', { name: /copié/i })).toBeInTheDocument()

    await act(() => { vi.advanceTimersByTime(2000) })
    expect(screen.getByRole('button', { name: /^copier$/i })).toBeInTheDocument()
    vi.useRealTimers()
  })
})
