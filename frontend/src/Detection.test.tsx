import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Detection, validateFile } from './Detection'
import { HistoryProvider } from './history'
import type { Prediction } from './api'

const response: Prediction = {
  prediction: { class_id: 0, crop: 'Apple', condition: 'Apple scab', score: 0.6 },
  top_k: [{ class_id: 0, crop: 'Apple', condition: 'Apple scab', score: 0.6 }],
  uncertain: true, processing_ms: 15, model_version: 'fixture',
}

function show() {
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
    <HistoryProvider><Detection /></HistoryProvider>
  </QueryClientProvider>)
}

beforeEach(() => {
  localStorage.clear()
  URL.createObjectURL = vi.fn(() => 'blob:preview')
  URL.revokeObjectURL = vi.fn()
})
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('Detection', () => {
  it('validates file type and size', () => {
    expect(validateFile(new File(['x'], 'leaf.gif', { type: 'image/gif' }))).toContain('JPEG')
    expect(validateFile(new File([], 'leaf.png', { type: 'image/png' }))).toContain('8 MiB')
    expect(validateFile(new File(['x'], 'leaf.png', { type: 'image/png' }))).toBeNull()
  })

  it('renders pending, uncertain results and persists predictions', async () => {
    let respond!: (value: Response) => void
    vi.stubGlobal('fetch', vi.fn((path: string) => path.endsWith('/predict')
      ? new Promise<Response>(resolve => { respond = resolve })
      : Promise.resolve(Response.json({ fixture: true }))))
    show()
    expect(screen.getByRole('button', { name: 'Analyze image' })).toBeDisabled()
    fireEvent.change(screen.getByLabelText('Leaf image'), {
      target: { files: [new File(['test'], 'leaf.png', { type: 'image/png' })] },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Analyze image' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Analyzing leaf image')
    respond(Response.json(response))
    expect(await screen.findByText('Apple scab')).toBeVisible()
    expect(screen.getByText(/below its uncertainty/)).toBeVisible()
    await waitFor(() => expect(localStorage.getItem('agrovision.history.v1')).toContain('Apple scab'))
  })
})
