import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  stateConfig,
  priorityConfig,
  formatRelativeTime,
} from '@/lib/goal-utils'

describe('stateConfig', () => {
  it('has entries for all three goal states', () => {
    expect(stateConfig).toHaveProperty('todo')
    expect(stateConfig).toHaveProperty('in_progress')
    expect(stateConfig).toHaveProperty('completed')
  })

  it('each entry has label, dotClass, and badgeVariant', () => {
    for (const state of Object.values(stateConfig)) {
      expect(state).toHaveProperty('label')
      expect(state).toHaveProperty('dotClass')
      expect(state).toHaveProperty('badgeVariant')
      expect(typeof state.label).toBe('string')
      expect(typeof state.dotClass).toBe('string')
      expect(['default', 'secondary', 'outline']).toContain(state.badgeVariant)
    }
  })

  it('returns correct labels', () => {
    expect(stateConfig.todo.label).toBe('To Do')
    expect(stateConfig.in_progress.label).toBe('In Progress')
    expect(stateConfig.completed.label).toBe('Completed')
  })
})

describe('priorityConfig', () => {
  it('has entries for all three priority levels', () => {
    expect(priorityConfig).toHaveProperty('low')
    expect(priorityConfig).toHaveProperty('medium')
    expect(priorityConfig).toHaveProperty('high')
  })

  it('each entry has label, indicator, and className', () => {
    for (const priority of Object.values(priorityConfig)) {
      expect(priority).toHaveProperty('label')
      expect(priority).toHaveProperty('indicator')
      expect(priority).toHaveProperty('className')
      expect(typeof priority.label).toBe('string')
      expect(typeof priority.indicator).toBe('string')
      expect(typeof priority.className).toBe('string')
    }
  })

  it('returns correct labels', () => {
    expect(priorityConfig.low.label).toBe('Low')
    expect(priorityConfig.medium.label).toBe('Medium')
    expect(priorityConfig.high.label).toBe('High')
  })

  it('indicators increase with priority', () => {
    expect(priorityConfig.low.indicator.length).toBeLessThan(
      priorityConfig.medium.indicator.length,
    )
    expect(priorityConfig.medium.indicator.length).toBeLessThan(
      priorityConfig.high.indicator.length,
    )
  })
})

describe('formatRelativeTime', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('returns "just now" for times less than 60 seconds ago', () => {
    const now = new Date('2026-03-02T12:00:00Z')
    vi.setSystemTime(now)

    expect(formatRelativeTime('2026-03-02T12:00:00Z')).toBe('just now')
    expect(formatRelativeTime('2026-03-02T11:59:30Z')).toBe('just now')
  })

  it('returns minutes ago for times 1-59 minutes ago', () => {
    const now = new Date('2026-03-02T12:00:00Z')
    vi.setSystemTime(now)

    expect(formatRelativeTime('2026-03-02T11:55:00Z')).toBe('5m ago')
    expect(formatRelativeTime('2026-03-02T11:01:00Z')).toBe('59m ago')
  })

  it('returns hours ago for times 1-23 hours ago', () => {
    const now = new Date('2026-03-02T12:00:00Z')
    vi.setSystemTime(now)

    expect(formatRelativeTime('2026-03-02T11:00:00Z')).toBe('1h ago')
    expect(formatRelativeTime('2026-03-02T00:00:00Z')).toBe('12h ago')
  })

  it('returns days ago for times 1-29 days ago', () => {
    const now = new Date('2026-03-02T12:00:00Z')
    vi.setSystemTime(now)

    expect(formatRelativeTime('2026-03-01T12:00:00Z')).toBe('1d ago')
    expect(formatRelativeTime('2026-02-15T12:00:00Z')).toBe('15d ago')
  })

  it('returns a locale date string for times 30+ days ago', () => {
    const now = new Date('2026-03-02T12:00:00Z')
    vi.setSystemTime(now)

    const result = formatRelativeTime('2026-01-01T12:00:00Z')
    // Should be a formatted date, not a relative string
    expect(result).not.toContain('ago')
    expect(result).not.toBe('just now')
  })
})
