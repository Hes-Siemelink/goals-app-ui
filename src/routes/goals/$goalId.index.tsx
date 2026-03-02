import { createFileRoute } from '@tanstack/react-router'
import { GoalDetail } from '@/components/goals/GoalDetail'

export const Route = createFileRoute('/goals/$goalId/')({
  component: GoalDetailPage,
})

function GoalDetailPage() {
  const { goalId } = Route.useParams()

  return <GoalDetail goalId={Number(goalId)} />
}
