// @vitest-environment jsdom

import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

globalThis.IS_REACT_ACT_ENVIRONMENT = true

vi.mock('../hooks/useSyncedStorage', () => ({
  useSyncedStorage: (_key, initialValue) => [initialValue, vi.fn()],
}))

import Overview from './Overview'

describe('Today weather and quote', () => {
  let container
  let root

  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })))
    container = document.createElement('div')
    document.body.append(container)
    root = createRoot(container)
  })

  afterEach(() => {
    act(() => root.unmount())
    container.remove()
    vi.unstubAllGlobals()
  })

  it('shows the live weather and daily quote together', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ daily: {
        temperature_2m_max: [0],
      } }),
    }))
    await act(async () => root.render(<Overview />))
    const heading = [...container.querySelectorAll('h2')].find(node => node.textContent === 'Daily outlook')
    const card = heading.closest('section')
    expect(card.textContent).toContain('0°')
    expect(card.textContent).not.toContain('Tempe')
    expect(card.textContent).not.toContain('rain')
    expect(card.querySelector('blockquote').textContent).toBeTruthy()
    expect(container.querySelector('[aria-label="Job type"]')).toBeNull()
  })

  it('reports unavailable weather when the request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    await act(async () => root.render(<Overview />))
    expect(container.textContent).toContain('Unavailable')
    expect(container.textContent).toContain('Daily outlook')
  })
})
