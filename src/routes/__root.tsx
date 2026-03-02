import { createRootRoute, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtools } from '@tanstack/router-devtools'
import { Toaster } from '@/components/ui/sonner'

export const Route = createRootRoute({
  component: RootLayout,
})

function RootLayout() {
  return (
    <div className="bg-background text-foreground flex h-screen overflow-hidden">
      {/* Sidebar */}
      <aside className="border-border bg-muted/30 flex w-72 flex-col border-r">
        <div className="border-border border-b p-4">
          <h1 className="text-lg font-semibold tracking-tight">Goals</h1>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          <p className="text-muted-foreground p-2 text-sm">
            Goal list will go here
          </p>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        <Outlet />
      </main>

      <Toaster />
      <TanStackRouterDevtools position="bottom-right" />
    </div>
  )
}
