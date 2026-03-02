export interface Goal {
  id: number
  title: string
  description: string
  state: GoalState
  priority: GoalPriority
  assignee: string | null
  parent_id: number | null
  created_at: string
  updated_at: string
}

export type GoalState = 'todo' | 'in_progress' | 'completed'
export type GoalPriority = 'low' | 'medium' | 'high'

export interface ListGoalsFilters {
  state?: GoalState | 'all'
  assignee?: string | 'all'
  parent_id?: string | 'all' | 'none'
}

export interface CreateGoalInput {
  title: string
  description: string
  priority?: GoalPriority
  assignee?: string
  parent_id?: number
}

export interface UpdateGoalInput {
  id: number
  title?: string
  description?: string
  state?: GoalState
  priority?: GoalPriority
  assignee?: string
  parent_id?: number
}
