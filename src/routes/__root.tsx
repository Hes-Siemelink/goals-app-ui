import { createRootRoute, Outlet } from '@tanstack/react-router'
import { Toaster } from '@/components/ui/sonner'
import { GoalSidebar } from '@/components/goals/GoalSidebar'

export const Route = createRootRoute({
  component: RootLayout,
})

function RootLayout() {
  return (
    <div className="bg-background text-foreground flex h-screen overflow-hidden">
      <GoalSidebar />

      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>

      <Toaster />
    </div>
  )
}
