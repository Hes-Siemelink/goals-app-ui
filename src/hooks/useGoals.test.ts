import { describe, it, expect } from 'vitest'
import { goalKeys } from '@/hooks/useGoals'

describe('goalKeys', () => {
  it('all returns the base key', () => {
    expect(goalKeys.all).toEqual(['goals'])
  })

  it('lists returns goals + list', () => {
    expect(goalKeys.lists()).toEqual(['goals', 'list'])
  })

  it('list includes filters in the key', () => {
    const filters = { state: 'todo' as const }
    expect(goalKeys.list(filters)).toEqual(['goals', 'list', filters])
  })

  it('list with empty filters still includes the filter object', () => {
    expect(goalKeys.list({})).toEqual(['goals', 'list', {}])
  })

  it('details returns goals + detail', () => {
    expect(goalKeys.details()).toEqual(['goals', 'detail'])
  })

  it('detail includes the id in the key', () => {
    expect(goalKeys.detail(42)).toEqual(['goals', 'detail', 42])
  })

  it('different filters produce different keys', () => {
    const key1 = goalKeys.list({ state: 'todo' })
    const key2 = goalKeys.list({ state: 'completed' })
    expect(key1).not.toEqual(key2)
  })

  it('different ids produce different keys', () => {
    const key1 = goalKeys.detail(1)
    const key2 = goalKeys.detail(2)
    expect(key1).not.toEqual(key2)
  })
})
