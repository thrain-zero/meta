import { render } from '@testing-library/react'
import { vi } from 'vitest'
import App from './App'

// jsdom has no matchMedia. Hoisted, because the app reads it on import.
vi.hoisted(() => {
  window.matchMedia = ((media: string) => ({
    media,
    matches: false,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia
})

describe('App', () => {
  it('should render successfully', () => {
    const { baseElement } = render(<App />)
    expect(baseElement).toBeTruthy()
  })
})
