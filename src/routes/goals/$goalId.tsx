import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/goals/$goalId')({
  component: GoalDetailPage,
})

function GoalDetailPage() {
  const { goalId } = Route.useParams()

  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold">Goal #{goalId}</h2>
      <p className="text-muted-foreground mt-2 text-sm">
        Goal detail view will go here
      </p>
    </div>
  )
}
