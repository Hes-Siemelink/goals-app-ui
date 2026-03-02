import type { Goal, GoalState, GoalPriority } from '@/types'

export interface GoalTreeNode {
  goal: Goal
  children: GoalTreeNode[]
}

/**
 * Build a tree from a flat list of goals using parent_id.
 * Returns only root-level nodes (parent_id === null).
 * Children are sorted by priority (high first), then by id.
 */
export function buildGoalTree(goals: Goal[]): GoalTreeNode[] {
  const byId = new Map<number, GoalTreeNode>()
  const roots: GoalTreeNode[] = []

  // Create nodes
  for (const goal of goals) {
    byId.set(goal.id, { goal, children: [] })
  }

  // Link children to parents
  for (const goal of goals) {
    const node = byId.get(goal.id)!
    if (goal.parent_id != null && byId.has(goal.parent_id)) {
      byId.get(goal.parent_id)!.children.push(node)
    } else {
      roots.push(node)
    }
  }

  // Sort children within each node
  const priorityOrder: Record<GoalPriority, number> = {
    high: 0,
    medium: 1,
    low: 2,
  }
  function sortNodes(nodes: GoalTreeNode[]) {
    nodes.sort((a, b) => {
      const pa = priorityOrder[a.goal.priority] ?? 1
      const pb = priorityOrder[b.goal.priority] ?? 1
      if (pa !== pb) return pa - pb
      return a.goal.id - b.goal.id
    })
    for (const node of nodes) {
      sortNodes(node.children)
    }
  }
  sortNodes(roots)

  return roots
}

export interface GoalFilters {
  state?: GoalState | 'all'
  priority?: GoalPriority | 'all'
}

/**
 * Filter a goal tree, keeping a node if it matches or any descendant matches.
 * Returns a new tree (does not mutate the original).
 */
export function filterGoalTree(
  nodes: GoalTreeNode[],
  filters: GoalFilters,
): GoalTreeNode[] {
  const { state, priority } = filters
  const hasFilter =
    (state && state !== 'all') || (priority && priority !== 'all')

  if (!hasFilter) return nodes

  function matches(goal: Goal): boolean {
    if (state && state !== 'all' && goal.state !== state) return false
    if (priority && priority !== 'all' && goal.priority !== priority)
      return false
    return true
  }

  function filterNodes(nodes: GoalTreeNode[]): GoalTreeNode[] {
    const result: GoalTreeNode[] = []
    for (const node of nodes) {
      const filteredChildren = filterNodes(node.children)
      if (matches(node.goal) || filteredChildren.length > 0) {
        result.push({ ...node, children: filteredChildren })
      }
    }
    return result
  }

  return filterNodes(nodes)
}

/**
 * Collect all ancestor IDs that have matching descendants, so we can auto-expand them.
 */
export function getExpandedIdsForFilter(
  nodes: GoalTreeNode[],
  filters: GoalFilters,
): Set<number> {
  const ids = new Set<number>()
  const { state, priority } = filters
  const hasFilter =
    (state && state !== 'all') || (priority && priority !== 'all')

  if (!hasFilter) return ids

  function matches(goal: Goal): boolean {
    if (state && state !== 'all' && goal.state !== state) return false
    if (priority && priority !== 'all' && goal.priority !== priority)
      return false
    return true
  }

  function walk(nodes: GoalTreeNode[]): boolean {
    let anyMatch = false
    for (const node of nodes) {
      const childMatch = walk(node.children)
      if (childMatch) {
        ids.add(node.goal.id)
        anyMatch = true
      }
      if (matches(node.goal)) {
        anyMatch = true
      }
    }
    return anyMatch
  }

  walk(nodes)
  return ids
}

export const stateConfig: Record<
  GoalState,
  {
    label: string
    dotClass: string
    badgeVariant: 'default' | 'secondary' | 'outline'
  }
> = {
  todo: {
    label: 'To Do',
    dotClass: 'bg-muted-foreground',
    badgeVariant: 'secondary',
  },
  in_progress: {
    label: 'In Progress',
    dotClass: 'bg-blue-500',
    badgeVariant: 'default',
  },
  completed: {
    label: 'Completed',
    dotClass: 'bg-green-500',
    badgeVariant: 'outline',
  },
}

export const priorityConfig: Record<
  GoalPriority,
  { label: string; indicator: string; className: string }
> = {
  low: {
    label: 'Low',
    indicator: '!',
    className: 'text-muted-foreground',
  },
  medium: {
    label: 'Medium',
    indicator: '!!',
    className: 'text-yellow-500',
  },
  high: {
    label: 'High',
    indicator: '!!!',
    className: 'text-red-500',
  },
}

export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffSecs / 60)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSecs < 60) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 30) return `${diffDays}d ago`
  return date.toLocaleDateString()
}
