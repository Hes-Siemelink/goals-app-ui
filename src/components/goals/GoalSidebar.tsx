import { Link, useParams } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useGoals } from '@/hooks/useGoals'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { stateConfig, priorityConfig } from '@/lib/goal-utils'
import type { Goal } from '@/types'

function GoalItem({ goal }: { goal: Goal }) {
  const params = useParams({ strict: false })
  const isActive = params.goalId === String(goal.id)
  const state = stateConfig[goal.state]
  const priority = priorityConfig[goal.priority]

  return (
    <Link
      to="/goals/$goalId"
      params={{ goalId: String(goal.id) }}
      className={`hover:bg-accent flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors ${
        isActive ? 'bg-accent font-medium' : ''
      }`}
    >
      <span
        className={`h-2 w-2 shrink-0 rounded-full ${state.dotClass}`}
        title={state.label}
      />
      <span className="min-w-0 flex-1 truncate">{goal.title}</span>
      <span
        className={`shrink-0 text-xs font-bold ${priority.className}`}
        title={`${priority.label} priority`}
      >
        {priority.indicator}
      </span>
    </Link>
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

  return (
    <aside className="border-border bg-muted/30 flex w-72 shrink-0 flex-col border-r">
      <div className="border-border flex items-center justify-between border-b p-4">
        <h1 className="text-lg font-semibold tracking-tight">Goals</h1>
        <Button variant="ghost" size="icon" asChild>
          <Link to="/goals/new">
            <Plus className="h-4 w-4" />
            <span className="sr-only">New Goal</span>
          </Link>
        </Button>
      </div>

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

        {goals && goals.length > 0 && (
          <div className="space-y-0.5 p-2">
            {goals.map((goal) => (
              <GoalItem key={goal.id} goal={goal} />
            ))}
          </div>
        )}
      </ScrollArea>
    </aside>
  )
}
