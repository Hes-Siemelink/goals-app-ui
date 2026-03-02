import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  component: HomePage,
})

function HomePage() {
  return (
    <div className="flex h-full items-center justify-center">
      <div className="space-y-2 text-center">
        <h2 className="text-muted-foreground text-xl font-semibold">
          Select a goal or create a new one
        </h2>
        <p className="text-muted-foreground text-sm">
          Use the sidebar to navigate your goals
        </p>
      </div>
    </div>
  )
}
