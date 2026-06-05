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
