import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useGoal, useUpdateGoal } from '@/hooks/useGoals'
import { GoalForm } from '@/components/goals/GoalForm'
import { Skeleton } from '@/components/ui/skeleton'
import type { GoalFormData } from '@/components/goals/GoalForm'

export const Route = createFileRoute('/goals/$goalId/edit')({
  component: EditGoalPage,
})

function EditGoalPage() {
  const { goalId } = Route.useParams()
  const id = Number(goalId)
  const navigate = useNavigate()
  const { data: goal, isLoading } = useGoal(id)
  const updateGoal = useUpdateGoal()

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-28 w-full" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      </div>
    )
  }

  if (!goal) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-muted-foreground">Goal not found</p>
      </div>
    )
  }

  function handleSubmit(data: GoalFormData) {
    updateGoal.mutate(
      {
        id,
        title: data.title,
        description: data.description,
        priority: data.priority,
        state: data.state,
        assignee: data.assignee || undefined,
      },
      {
        onSuccess: () => {
          toast.success('Goal updated')
          navigate({
            to: '/goals/$goalId',
            params: { goalId: String(id) },
          })
        },
        onError: () => {
          toast.error('Failed to update goal')
        },
      },
    )
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      <h2 className="mb-6 text-2xl font-bold">Edit Goal</h2>
      <GoalForm
        initialData={{
          title: goal.title,
          description: goal.description,
          priority: goal.priority,
          assignee: goal.assignee ?? '',
          state: goal.state,
        }}
        showState
        onSubmit={handleSubmit}
        isPending={updateGoal.isPending}
        submitLabel="Save Changes"
      />
    </div>
  )
}
