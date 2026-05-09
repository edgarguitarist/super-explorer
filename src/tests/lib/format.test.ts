import { describe, it, expect } from 'vitest'
import { formatBytes, formatPercent, formatDuration } from '@/lib/format'

describe('formatBytes', () => {
  it('null retorna —', () => expect(formatBytes(null)).toBe('—'))
  it('0 retorna 0 B', () => expect(formatBytes(0)).toBe('0 B'))
  it('1023 retorna 1023 B', () => expect(formatBytes(1023)).toBe('1023 B'))
  it('1024 retorna 1 KB', () => expect(formatBytes(1024)).toBe('1 KB'))
  it('1.5 MB', () => expect(formatBytes(1024 * 1024 * 1.5)).toBe('1.5 MB'))
  it('1 GB', () => expect(formatBytes(1024 ** 3)).toBe('1 GB'))
  it('1 TB', () => expect(formatBytes(1024 ** 4)).toBe('1 TB'))
})

describe('formatPercent', () => {
  it('75 → 75.0%', () => expect(formatPercent(75)).toBe('75.0%'))
  it('33.333 con 2 decimales', () => expect(formatPercent(33.333, 2)).toBe('33.33%'))
})

describe('formatDuration', () => {
  it('< 1000 ms → ms', () => expect(formatDuration(500)).toBe('500ms'))
  it('>= 1000 ms → segundos', () => expect(formatDuration(2500)).toBe('2.5s'))
})
