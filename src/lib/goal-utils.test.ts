import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import {
  stateConfig,
  priorityConfig,
  formatRelativeTime,
  buildGoalTree,
  filterGoalTree,
  getExpandedIdsForFilter,
} from '@/lib/goal-utils'
import type { Goal } from '@/types'

function makeGoal(overrides: Partial<Goal> & { id: number }): Goal {
  return {
    title: `Goal ${overrides.id}`,
    description: '',
    state: 'todo',
    priority: 'medium',
    assignee: null,
    parent_id: null,
    created_at: '2026-01-01T00:00:00Z',
    updated_at: '2026-01-01T00:00:00Z',
    ...overrides,
  }
}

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

describe('buildGoalTree', () => {
  it('returns empty array for empty input', () => {
    expect(buildGoalTree([])).toEqual([])
  })

  it('places root goals at top level', () => {
    const goals = [makeGoal({ id: 1 }), makeGoal({ id: 2 })]
    const tree = buildGoalTree(goals)
    expect(tree).toHaveLength(2)
    expect(tree[0].goal.id).toBe(1)
    expect(tree[1].goal.id).toBe(2)
  })

  it('nests children under their parents', () => {
    const goals = [
      makeGoal({ id: 1 }),
      makeGoal({ id: 2, parent_id: 1 }),
      makeGoal({ id: 3, parent_id: 1 }),
    ]
    const tree = buildGoalTree(goals)
    expect(tree).toHaveLength(1)
    expect(tree[0].children).toHaveLength(2)
    expect(tree[0].children[0].goal.id).toBe(2)
    expect(tree[0].children[1].goal.id).toBe(3)
  })

  it('treats orphans (parent not in list) as roots', () => {
    const goals = [makeGoal({ id: 5, parent_id: 999 })]
    const tree = buildGoalTree(goals)
    expect(tree).toHaveLength(1)
    expect(tree[0].goal.id).toBe(5)
  })

  it('sorts by priority (high first), then by id', () => {
    const goals = [
      makeGoal({ id: 1, priority: 'low' }),
      makeGoal({ id: 2, priority: 'high' }),
      makeGoal({ id: 3, priority: 'medium' }),
    ]
    const tree = buildGoalTree(goals)
    expect(tree.map((n) => n.goal.id)).toEqual([2, 3, 1])
  })

  it('sorts children within each parent', () => {
    const goals = [
      makeGoal({ id: 1 }),
      makeGoal({ id: 10, parent_id: 1, priority: 'low' }),
      makeGoal({ id: 11, parent_id: 1, priority: 'high' }),
    ]
    const tree = buildGoalTree(goals)
    expect(tree[0].children.map((n) => n.goal.id)).toEqual([11, 10])
  })

  it('supports multi-level nesting', () => {
    const goals = [
      makeGoal({ id: 1 }),
      makeGoal({ id: 2, parent_id: 1 }),
      makeGoal({ id: 3, parent_id: 2 }),
    ]
    const tree = buildGoalTree(goals)
    expect(tree).toHaveLength(1)
    expect(tree[0].children).toHaveLength(1)
    expect(tree[0].children[0].children).toHaveLength(1)
    expect(tree[0].children[0].children[0].goal.id).toBe(3)
  })
})

describe('filterGoalTree', () => {
  const goals = [
    makeGoal({ id: 1, state: 'completed', priority: 'high' }),
    makeGoal({ id: 2, parent_id: 1, state: 'todo', priority: 'medium' }),
    makeGoal({
      id: 3,
      parent_id: 1,
      state: 'in_progress',
      priority: 'high',
    }),
    makeGoal({ id: 4, state: 'todo', priority: 'low' }),
  ]
  const tree = buildGoalTree(goals)

  it('returns full tree when filters are "all"', () => {
    const result = filterGoalTree(tree, { state: 'all', priority: 'all' })
    expect(result).toBe(tree) // same reference, not filtered
  })

  it('filters by state, keeping parents with matching children', () => {
    const result = filterGoalTree(tree, { state: 'todo' })
    // Goal 1 (completed) is kept because child 2 is todo; Goal 4 is todo
    expect(result).toHaveLength(2)
    expect(result[0].goal.id).toBe(1)
    expect(result[0].children).toHaveLength(1)
    expect(result[0].children[0].goal.id).toBe(2)
    expect(result[1].goal.id).toBe(4)
  })

  it('filters by priority', () => {
    const result = filterGoalTree(tree, { priority: 'high' })
    // Goal 1 (high) and its child 3 (high); Goal 4 (low) excluded
    expect(result).toHaveLength(1)
    expect(result[0].goal.id).toBe(1)
    expect(result[0].children).toHaveLength(1)
    expect(result[0].children[0].goal.id).toBe(3)
  })

  it('filters by both state and priority', () => {
    const result = filterGoalTree(tree, {
      state: 'in_progress',
      priority: 'high',
    })
    // Only goal 3 matches both, so goal 1 is kept as parent
    expect(result).toHaveLength(1)
    expect(result[0].goal.id).toBe(1)
    expect(result[0].children).toHaveLength(1)
    expect(result[0].children[0].goal.id).toBe(3)
  })

  it('returns empty when nothing matches', () => {
    const result = filterGoalTree(tree, {
      state: 'completed',
      priority: 'low',
    })
    expect(result).toHaveLength(0)
  })
})

describe('getExpandedIdsForFilter', () => {
  const goals = [
    makeGoal({ id: 1, state: 'completed', priority: 'high' }),
    makeGoal({ id: 2, parent_id: 1, state: 'todo', priority: 'medium' }),
    makeGoal({ id: 3, state: 'todo', priority: 'low' }),
  ]
  const tree = buildGoalTree(goals)

  it('returns empty set when no filters active', () => {
    const ids = getExpandedIdsForFilter(tree, { state: 'all', priority: 'all' })
    expect(ids.size).toBe(0)
  })

  it('returns parent ids that have matching descendants', () => {
    const ids = getExpandedIdsForFilter(tree, { state: 'todo' })
    // Goal 1 should be expanded because child 2 is todo
    expect(ids.has(1)).toBe(true)
    expect(ids.has(2)).toBe(false)
    expect(ids.has(3)).toBe(false)
  })
})
