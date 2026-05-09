import '@testing-library/jest-dom'
import { vi } from 'vitest'

// Mock completo de la API de Tauri para tests frontend
vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn(),
}))

vi.mock('@tauri-apps/api/event', () => ({
  listen: vi.fn(() => Promise.resolve(() => {})),
  emit: vi.fn(),
}))
