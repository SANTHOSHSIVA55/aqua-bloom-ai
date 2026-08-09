import { describe, it, expect, vi, afterEach } from 'vitest'
import { formatRelative, formatDateTime, formatHourLabel } from '../utils/format'

afterEach(() => {
  vi.useRealTimers()
})

describe('formatRelative', () => {
  it('returns an em-dash for empty or invalid input', () => {
    expect(formatRelative(null)).toBe('—')
    expect(formatRelative('not-a-date')).toBe('—')
  })

  it('renders "Just now" for recent timestamps', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T12:00:00Z'))
    expect(formatRelative('2026-01-01T12:00:20Z')).toBe('Just now')
  })

  it('renders minutes/hours/days ago', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T12:00:00Z'))
    expect(formatRelative('2026-01-01T11:40:00Z')).toBe('20m ago')
    expect(formatRelative('2026-01-01T09:00:00Z')).toBe('3h ago')
    expect(formatRelative('2025-12-30T12:00:00Z')).toBe('2d ago')
  })
})

describe('formatDateTime', () => {
  it('renders a localized date-time for valid input', () => {
    const out = formatDateTime('2026-01-02T03:04:05Z')
    expect(out).toMatch(/2026/)
    expect(out).toMatch(/Jan/)
    expect(out).not.toBe('—')
  })

  it('returns an em-dash for invalid input', () => {
    expect(formatDateTime()).toBe('—')
  })
})

describe('formatHourLabel', () => {
  it('pads hour to two digits', () => {
    expect(formatHourLabel('2026-01-02T09:00:00')).toBe('09:00')
    expect(formatHourLabel('2026-01-02T14:00:00')).toBe('14:00')
  })

  it('returns an em-dash for invalid input', () => {
    expect(formatHourLabel(null)).toBe('—')
  })
})
