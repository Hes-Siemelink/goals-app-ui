import type { GoalState, GoalPriority } from '@/types'

export const stateConfig: Record<
  GoalState,
  {
    label: string
    dotClass: string
    badgeVariant: 'default' | 'secondary' | 'outline'
  }
> = {
  todo: {
    label: 'To Do',
    dotClass: 'bg-muted-foreground',
    badgeVariant: 'secondary',
  },
  in_progress: {
    label: 'In Progress',
    dotClass: 'bg-blue-500',
    badgeVariant: 'default',
  },
  completed: {
    label: 'Completed',
    dotClass: 'bg-green-500',
    badgeVariant: 'outline',
  },
}

export const priorityConfig: Record<
  GoalPriority,
  { label: string; indicator: string; className: string }
> = {
  low: {
    label: 'Low',
    indicator: '!',
    className: 'text-muted-foreground',
  },
  medium: {
    label: 'Medium',
    indicator: '!!',
    className: 'text-yellow-500',
  },
  high: {
    label: 'High',
    indicator: '!!!',
    className: 'text-red-500',
  },
}

export function formatRelativeTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffSecs / 60)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSecs < 60) return 'just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 30) return `${diffDays}d ago`
  return date.toLocaleDateString()
}
