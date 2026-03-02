import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { toast } from 'sonner'
import { useCreateGoal } from '@/hooks/useGoals'
import { GoalForm } from '@/components/goals/GoalForm'
import type { GoalFormData } from '@/components/goals/GoalForm'

export const Route = createFileRoute('/goals/new')({
  component: NewGoalPage,
})

function NewGoalPage() {
  const navigate = useNavigate()
  const createGoal = useCreateGoal()

  function handleSubmit(data: GoalFormData) {
    createGoal.mutate(
      {
        title: data.title,
        description: data.description,
        priority: data.priority,
        assignee: data.assignee || undefined,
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
      <h2 className="mb-6 text-2xl font-bold">Create New Goal</h2>
      <GoalForm
        onSubmit={handleSubmit}
        isPending={createGoal.isPending}
        submitLabel="Create Goal"
      />
    </div>
  )
}
