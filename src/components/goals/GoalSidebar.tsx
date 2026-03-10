import { useState, useCallback, useMemo, useEffect } from 'react'
import { Link, useParams } from '@tanstack/react-router'
import { Plus, ChevronRight, ChevronDown, Filter, X, Moon, Sun } from 'lucide-react'
import { useGoals } from '@/hooks/useGoals'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  stateConfig,
  buildGoalTree,
  filterGoalTree,
  getExpandedIdsForFilter,
  type GoalTreeNode,
  type GoalFilters,
} from '@/lib/goal-utils'
import type { Goal, GoalState, GoalPriority } from '@/types'
import { useTheme } from 'next-themes'

function GoalItem({ goal, depth = 0 }: { goal: Goal; depth?: number }) {
  const params = useParams({ strict: false })
  const isActive = params.goalId === String(goal.id)
  const state = stateConfig[goal.state]

  return (
    <Link
      to="/goals/$goalId"
      params={{ goalId: String(goal.id) }}
      className={`hover:bg-accent flex items-center gap-2 rounded-md py-2 pr-3 text-sm transition-colors ${
        isActive ? 'bg-accent font-medium' : ''
      }`}
      style={{ paddingLeft: `${12 + depth * 16}px` }}
    >
      <span
        className={`h-2 w-2 shrink-0 rounded-full ${state.dotClass}`}
        title={state.label}
      />
      <span className="min-w-0 flex-1 truncate">{goal.title}</span>
    </Link>
  )
}

function GoalTreeItem({
  node,
  depth = 0,
  expandedIds,
  toggleExpanded,
}: {
  node: GoalTreeNode
  depth?: number
  expandedIds: Set<number>
  toggleExpanded: (id: number) => void
}) {
  const hasChildren = node.children.length > 0
  const isExpanded = expandedIds.has(node.goal.id)

  return (
    <div>
      <div className="relative flex items-center">
        {hasChildren && (
          <button
            type="button"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              toggleExpanded(node.goal.id)
            }}
            className="text-muted-foreground hover:text-foreground absolute z-10 flex h-5 w-5 items-center justify-center"
            style={{ left: `${depth * 16}px` }}
          >
            {isExpanded ? (
              <ChevronDown className="h-3 w-3" />
            ) : (
              <ChevronRight className="h-3 w-3" />
            )}
          </button>
        )}
        <div className="min-w-0 flex-1">
          <GoalItem
            goal={node.goal}
            depth={hasChildren ? depth + 1 : depth}
          />
        </div>
      </div>
      {hasChildren && isExpanded && (
        <div>
          {node.children.map((child) => (
            <GoalTreeItem
              key={child.goal.id}
              node={child}
              depth={depth + 1}
              expandedIds={expandedIds}
              toggleExpanded={toggleExpanded}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function SidebarSkeleton() {
  return (
    <div className="space-y-2 p-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-2 px-3 py-2">
          <Skeleton className="h-2 w-2 rounded-full" />
          <Skeleton className="h-4 flex-1" />
        </div>
      ))}
    </div>
  )
}

export function GoalSidebar() {
  const { data: goals, isLoading, error } = useGoals()
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set())
  const [showFilters, setShowFilters] = useState(false)
  const [filters, setFilters] = useState<GoalFilters>({
    state: 'all',
    priority: 'all',
  })
  const { theme, setTheme } = useTheme()

  const hasActiveFilters =
    (filters.state && filters.state !== 'all') ||
    (filters.priority && filters.priority !== 'all')

  const toggleExpanded = useCallback((id: number) => {
    setExpandedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) {
        next.delete(id)
      } else {
        next.add(id)
      }
      return next
    })
  }, [])

  const tree = useMemo(() => (goals ? buildGoalTree(goals) : []), [goals])
  const filteredTree = useMemo(
    () => filterGoalTree(tree, filters),
    [tree, filters],
  )

  // Auto-expand parents that have matching descendants when filters change
  useEffect(() => {
    if (hasActiveFilters) {
      const autoExpand = getExpandedIdsForFilter(tree, filters)
      setExpandedIds((prev) => {
        const next = new Set(prev)
        for (const id of autoExpand) next.add(id)
        return next
      })
    }
  }, [filters, tree, hasActiveFilters])

  function clearFilters() {
    setFilters({ state: 'all', priority: 'all' })
  }

  return (
    <aside className="border-border bg-muted/30 flex w-72 shrink-0 flex-col border-r">
      <div className="border-border flex items-center justify-between border-b p-4">
        <h1 className="text-lg font-semibold tracking-tight">Goals</h1>
        <div className="flex gap-1">
          <Button
            variant={hasActiveFilters ? 'secondary' : 'ghost'}
            size="icon"
            onClick={() => setShowFilters((p) => !p)}
            title="Filter goals"
          >
            <Filter className="h-4 w-4" />
          </Button>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title="Toggle dark mode"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="icon" asChild>
            <Link to="/goals/new">
              <Plus className="h-4 w-4" />
              <span className="sr-only">New Goal</span>
            </Link>
          </Button>
        </div>
      </div>

      {showFilters && (
        <div className="border-border space-y-2 border-b p-3">
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-xs font-medium uppercase tracking-wider">
              Filters
            </span>
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-muted-foreground hover:text-foreground flex items-center gap-1 text-xs"
              >
                <X className="h-3 w-3" />
                Clear
              </button>
            )}
          </div>
          <Select
            value={filters.state ?? 'all'}
            onValueChange={(v) =>
              setFilters((f) => ({ ...f, state: v as GoalState | 'all' }))
            }
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="State" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All states</SelectItem>
              <SelectItem value="todo">To Do</SelectItem>
              <SelectItem value="in_progress">In Progress</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
          <Select
            value={filters.priority ?? 'all'}
            onValueChange={(v) =>
              setFilters((f) => ({
                ...f,
                priority: v as GoalPriority | 'all',
              }))
            }
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue placeholder="Priority" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All priorities</SelectItem>
              <SelectItem value="high">High</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="low">Low</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      <ScrollArea className="flex-1">
        {isLoading && <SidebarSkeleton />}

        {error && (
          <div className="text-destructive p-4 text-sm">
            Failed to load goals
          </div>
        )}

        {goals && goals.length === 0 && (
          <div className="text-muted-foreground p-4 text-center text-sm">
            No goals yet. Create your first one!
          </div>
        )}

        {goals && goals.length > 0 && filteredTree.length === 0 && (
          <div className="text-muted-foreground p-4 text-center text-sm">
            No goals match the current filters.
          </div>
        )}

        {filteredTree.length > 0 && (
          <div className="space-y-0.5 p-2">
            {filteredTree.map((node) => (
              <GoalTreeItem
                key={node.goal.id}
                node={node}
                expandedIds={expandedIds}
                toggleExpanded={toggleExpanded}
              />
            ))}
          </div>
        )}
      </ScrollArea>
    </aside>
  )
}
