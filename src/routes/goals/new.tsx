import { createFileRoute, useNavigate, Link } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useCreateGoal, useGoal } from '@/hooks/useGoals'
import { GoalForm } from '@/components/goals/GoalForm'
import type { GoalFormData } from '@/components/goals/GoalForm'

interface NewGoalSearch {
  parentId?: number
}

export const Route = createFileRoute('/goals/new')({
  component: NewGoalPage,
  validateSearch: (search: Record<string, unknown>): NewGoalSearch => ({
    parentId: search.parentId ? Number(search.parentId) : undefined,
  }),
})

function NewGoalPage() {
  const navigate = useNavigate()
  const { parentId } = Route.useSearch()
  const createGoal = useCreateGoal()
  const { data: parentGoal } = useGoal(parentId ?? -1)

  function handleSubmit(data: GoalFormData) {
    createGoal.mutate(
      {
        title: data.title,
        description: data.description,
        priority: data.priority,
        assignee: data.assignee || undefined,
        parent_id: parentId,
      },
      {
        onSuccess: (goal) => {
          toast.success('Goal created')
          navigate({
            to: '/goals/$goalId',
            params: { goalId: String(goal.id) },
          })
        },
        onError: () => {
          toast.error('Failed to create goal')
        },
      },
    )
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      {parentGoal && (
        <div className="text-muted-foreground mb-2 text-sm">
          Sub-goal of{' '}
          <Link
            to="/goals/$goalId"
            params={{ goalId: String(parentGoal.id) }}
            className="text-foreground hover:underline"
          >
            {parentGoal.title}
          </Link>
        </div>
      )}
      <h2 className="mb-6 text-2xl font-bold">
        {parentId ? 'Create Sub-goal' : 'Create New Goal'}
      </h2>
      <GoalForm
        onSubmit={handleSubmit}
        isPending={createGoal.isPending}
        submitLabel={parentId ? 'Create Sub-goal' : 'Create Goal'}
      />
    </div>
  )
}
