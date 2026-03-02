import { createFileRoute, Outlet } from '@tanstack/react-router'

export const Route = createFileRoute('/goals/$goalId')({
  component: GoalIdLayout,
})

function GoalIdLayout() {
  return <Outlet />
}
