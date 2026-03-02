import { describe, it, expect } from 'vitest'
import {
  collapseObjectToString,
  fixGoalObject,
  fixJsonArtifacts,
} from '@/lib/mcp-client'

describe('collapseObjectToString', () => {
  it('returns strings as-is', () => {
    expect(collapseObjectToString('hello')).toBe('hello')
    expect(collapseObjectToString('')).toBe('')
  })

  it('returns empty string for null/undefined', () => {
    expect(collapseObjectToString(null)).toBe('')
    expect(collapseObjectToString(undefined)).toBe('')
  })

  it('converts numbers to strings', () => {
    expect(collapseObjectToString(42)).toBe('42')
  })

  it('converts booleans to strings', () => {
    expect(collapseObjectToString(true)).toBe('true')
  })

  it('collapses a simple key-value object into "key: value"', () => {
    const obj = { 'Phase 0': 'Discovery & Design' }
    expect(collapseObjectToString(obj)).toBe('Phase 0: Discovery & Design')
  })

  it('collapses multiple entries with newlines', () => {
    const obj = { 'Part A': 'First', 'Part B': 'Second' }
    expect(collapseObjectToString(obj)).toBe('Part A: First\nPart B: Second')
  })

  it('handles nested objects recursively', () => {
    const obj = { outer: { inner: 'value' } }
    expect(collapseObjectToString(obj)).toBe('outer: inner: value')
  })

  it('handles null values within objects', () => {
    const obj = { key: null }
    expect(collapseObjectToString(obj)).toBe('key: ')
  })
})

describe('fixGoalObject', () => {
  it('leaves correctly-typed string fields unchanged', () => {
    const goal = {
      id: 1,
      title: 'My Goal',
      description: 'A description',
      state: 'todo',
      priority: 'high',
      assignee: null,
    }
    const result = fixGoalObject(goal)
    expect(result.title).toBe('My Goal')
    expect(result.description).toBe('A description')
    expect(result.state).toBe('todo')
    expect(result.priority).toBe('high')
  })

  it('collapses an object-valued title back into a string', () => {
    const goal = {
      id: 24,
      title: { 'Phase 0': 'Discovery & Design' },
      description: 'Some description',
      state: 'completed',
      priority: 'high',
    }
    const result = fixGoalObject(goal)
    expect(result.title).toBe('Phase 0: Discovery & Design')
  })

  it('collapses an object-valued description back into a string', () => {
    const goal = {
      id: 35,
      title: 'Set up shadcn/ui',
      description: { 'Initialize shadcn/ui': 'Button, Input, Textarea' },
      state: 'completed',
      priority: 'high',
    }
    const result = fixGoalObject(goal)
    expect(result.description).toBe(
      'Initialize shadcn/ui: Button, Input, Textarea',
    )
  })

  it('does not modify non-string fields like id or parent_id', () => {
    const goal = {
      id: 1,
      title: 'Test',
      parent_id: null,
      created_at: '2026-01-01T00:00:00Z',
    }
    const result = fixGoalObject(goal)
    expect(result.id).toBe(1)
    expect(result.parent_id).toBeNull()
    expect(result.created_at).toBe('2026-01-01T00:00:00Z')
  })

  it('does not mutate the original object', () => {
    const goal = {
      id: 1,
      title: { 'Phase 0': 'Test' },
      state: 'todo',
    }
    const original = { ...goal }
    fixGoalObject(goal)
    expect(goal.title).toEqual(original.title) // original unchanged
  })

  it('skips null assignee (does not try to collapse)', () => {
    const goal = {
      id: 1,
      title: 'Test',
      assignee: null,
    }
    const result = fixGoalObject(goal)
    expect(result.assignee).toBeNull()
  })
})

describe('fixJsonArtifacts', () => {
  it('fixes an array of goal objects', () => {
    const data = [
      { id: 1, title: { 'Phase 0': 'Design' }, state: 'todo' },
      { id: 2, title: 'Normal title', state: 'completed' },
    ]
    const result = fixJsonArtifacts(data) as Array<Record<string, unknown>>
    expect(result[0].title).toBe('Phase 0: Design')
    expect(result[1].title).toBe('Normal title')
  })

  it('fixes a single goal object', () => {
    const data = { id: 1, title: { 'Phase 1': 'Scaffolding' }, state: 'todo' }
    const result = fixJsonArtifacts(data) as Record<string, unknown>
    expect(result.title).toBe('Phase 1: Scaffolding')
  })

  it('passes through primitives unchanged', () => {
    expect(fixJsonArtifacts('hello')).toBe('hello')
    expect(fixJsonArtifacts(42)).toBe(42)
    expect(fixJsonArtifacts(null)).toBeNull()
    expect(fixJsonArtifacts(undefined)).toBeUndefined()
  })

  it('passes through arrays with non-object items', () => {
    const data = [1, 'two', null]
    const result = fixJsonArtifacts(data)
    expect(result).toEqual([1, 'two', null])
  })

  it('handles a realistic JSON-parsed goal list from the server', () => {
    // Simulates what the server's toDisplayJson() produces for goals with colons in titles
    const serverParsed = [
      {
        id: 24,
        title: { 'Phase 0': 'Discovery & Design' },
        description:
          'Foundational phase where we align on architecture, technology choices, and UI design.',
        state: 'completed',
        priority: 'high',
        assignee: null,
        created_at: '2026-03-02T18:14:26.534Z',
        updated_at: '2026-03-02T18:23:54.962Z',
        parent_id: null,
      },
      {
        id: 27,
        title: { 'Phase 3': { Hierarchy: 'Filtering & Organization' } },
        description: 'Add support for hierarchical goal relationships.',
        state: 'todo',
        priority: 'medium',
        assignee: null,
        created_at: '2026-03-02T18:14:26.541Z',
        updated_at: '2026-03-02T18:14:26.541Z',
        parent_id: null,
      },
    ]

    const result = fixJsonArtifacts(serverParsed) as Array<
      Record<string, unknown>
    >
    expect(result[0].title).toBe('Phase 0: Discovery & Design')
    expect(result[1].title).toBe('Phase 3: Hierarchy: Filtering & Organization')
    // Non-string fields should be unchanged
    expect(result[0].id).toBe(24)
    expect(result[0].assignee).toBeNull()
    expect(result[0].parent_id).toBeNull()
  })
})
