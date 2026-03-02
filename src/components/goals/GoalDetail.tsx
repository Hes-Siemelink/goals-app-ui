import { useNavigate, Link } from '@tanstack/react-router'
import {
  Pencil,
  Trash2,
  Play,
  CheckCircle2,
  RotateCcw,
  User,
  Calendar,
  Clock,
  Plus,
  ChevronRight,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  useGoal,
  useGoals,
  useUpdateGoal,
  useDeleteGoal,
} from '@/hooks/useGoals'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  stateConfig,
  priorityConfig,
  formatRelativeTime,
} from '@/lib/goal-utils'
import type { Goal, GoalState } from '@/types'

function GoalDetailSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <Skeleton className="h-8 w-2/3" />
      <div className="flex gap-2">
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-6 w-16" />
      </div>
      <Skeleton className="h-24 w-full" />
      <div className="flex gap-2">
        <Skeleton className="h-5 w-32" />
        <Skeleton className="h-5 w-32" />
      </div>
    </div>
  )
}

function StateTransitionButton({
  goal,
  onTransition,
  isPending,
}: {
  goal: Goal
  onTransition: (newState: GoalState) => void
  isPending: boolean
}) {
  switch (goal.state) {
    case 'todo':
      return (
        <Button
          size="sm"
          onClick={() => onTransition('in_progress')}
          disabled={isPending}
        >
          <Play className="mr-1 h-3 w-3" />
          Start
        </Button>
      )
    case 'in_progress':
      return (
        <Button
          size="sm"
          variant="default"
          className="bg-green-600 hover:bg-green-700"
          onClick={() => onTransition('completed')}
          disabled={isPending}
        >
          <CheckCircle2 className="mr-1 h-3 w-3" />
          Complete
        </Button>
      )
    case 'completed':
      return (
        <Button
          size="sm"
          variant="secondary"
          onClick={() => onTransition('todo')}
          disabled={isPending}
        >
          <RotateCcw className="mr-1 h-3 w-3" />
          Reopen
        </Button>
      )
  }
}

export function GoalDetail({ goalId }: { goalId: number }) {
  const navigate = useNavigate()
  const { data: goal, isLoading, error } = useGoal(goalId)
  const updateGoal = useUpdateGoal()
  const deleteGoal = useDeleteGoal()
  const { data: parentGoal } = useGoal(goal?.parent_id ?? -1)
  const { data: allGoals } = useGoals()
  const childGoals = allGoals?.filter((g) => g.parent_id === goalId) ?? []

  if (isLoading) return <GoalDetailSkeleton />

  if (error || !goal) {
    return (
      <div className="flex h-full items-center justify-center">
        <div className="text-center">
          <h2 className="text-destructive text-lg font-semibold">
            Goal not found
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            This goal may have been deleted.
          </p>
          <Button
            variant="outline"
            className="mt-4"
            onClick={() => navigate({ to: '/' })}
          >
            Go back
          </Button>
        </div>
      </div>
    )
  }

  const state = stateConfig[goal.state]
  const priority = priorityConfig[goal.priority]
  const currentGoalId = goal.id

  function handleStateTransition(newState: GoalState) {
    updateGoal.mutate(
      { id: currentGoalId, state: newState },
      {
        onSuccess: () => {
          toast.success(`Goal moved to ${stateConfig[newState].label}`)
        },
        onError: () => {
          toast.error('Failed to update goal state')
        },
      },
    )
  }

  function handleDelete() {
    deleteGoal.mutate(currentGoalId, {
      onSuccess: () => {
        toast.success('Goal deleted')
        navigate({ to: '/' })
      },
      onError: () => {
        toast.error('Failed to delete goal')
      },
    })
  }

  return (
    <div className="p-6">
      {/* Parent breadcrumb */}
      {parentGoal && (
        <div className="text-muted-foreground mb-2 flex items-center gap-1 text-sm">
          <Link
            to="/goals/$goalId"
            params={{ goalId: String(parentGoal.id) }}
            className="hover:text-foreground transition-colors"
          >
            {parentGoal.title}
          </Link>
          <ChevronRight className="h-3 w-3" />
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-2xl font-bold">{goal.title}</h2>
        <div className="flex shrink-0 gap-2">
          <StateTransitionButton
            goal={goal}
            onTransition={handleStateTransition}
            isPending={updateGoal.isPending}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              navigate({
                to: '/goals/new',
                search: { parentId: goal.id },
              })
            }
          >
            <Plus className="mr-1 h-3 w-3" />
            Sub-goal
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              navigate({
                to: '/goals/$goalId/edit',
                params: { goalId: String(goal.id) },
              })
            }
          >
            <Pencil className="mr-1 h-3 w-3" />
            Edit
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" size="sm">
                <Trash2 className="mr-1 h-3 w-3" />
                Delete
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete goal?</AlertDialogTitle>
                <AlertDialogDescription>
                  This will permanently delete &ldquo;{goal.title}&rdquo;. This
                  action cannot be undone.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  className="bg-destructive hover:bg-destructive/90 text-white"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>

      {/* Badges */}
      <div className="mt-3 flex flex-wrap gap-2">
        <Badge variant={state.badgeVariant}>
          <span
            className={`mr-1.5 inline-block h-2 w-2 rounded-full ${state.dotClass}`}
          />
          {state.label}
        </Badge>
        <Badge variant="outline">
          <span className={`mr-1 font-bold ${priority.className}`}>
            {priority.indicator}
          </span>
          {priority.label} priority
        </Badge>
      </div>

      <Separator className="my-4" />

      {/* Description */}
      {goal.description && (
        <div className="prose prose-sm dark:prose-invert max-w-none">
          <p className="text-sm leading-relaxed whitespace-pre-wrap">
            {goal.description}
          </p>
        </div>
      )}

      {!goal.description && (
        <p className="text-muted-foreground text-sm italic">
          No description provided.
        </p>
      )}

      <Separator className="my-4" />

      {/* Metadata */}
      <div className="text-muted-foreground flex flex-wrap gap-4 text-sm">
        <div className="flex items-center gap-1.5">
          <User className="h-3.5 w-3.5" />
          {goal.assignee || 'Unassigned'}
        </div>
        <div className="flex items-center gap-1.5">
          <Calendar className="h-3.5 w-3.5" />
          Created {formatRelativeTime(goal.created_at)}
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5" />
          Updated {formatRelativeTime(goal.updated_at)}
        </div>
      </div>

      {/* Child goals */}
      {childGoals.length > 0 && (
        <>
          <Separator className="my-4" />
          <div>
            <div className="text-muted-foreground mb-2 flex items-center justify-between text-sm font-medium">
              <span>
                Sub-goals ({childGoals.filter((g) => g.state === 'completed').length}/
                {childGoals.length} completed)
              </span>
            </div>
            <div className="space-y-1">
              {childGoals.map((child) => {
                const childState = stateConfig[child.state]
                const childPriority = priorityConfig[child.priority]
                return (
                  <Link
                    key={child.id}
                    to="/goals/$goalId"
                    params={{ goalId: String(child.id) }}
                    className="hover:bg-accent flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors"
                  >
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${childState.dotClass}`}
                      title={childState.label}
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {child.title}
                    </span>
                    <span
                      className={`shrink-0 text-xs font-bold ${childPriority.className}`}
                    >
                      {childPriority.indicator}
                    </span>
                  </Link>
                )
              })}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
