import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  listGoals,
  getGoal,
  createGoal,
  updateGoal,
  deleteGoal,
} from '@/lib/mcp-client'
import type {
  ListGoalsFilters,
  CreateGoalInput,
  UpdateGoalInput,
} from '@/types'

// Query keys
export const goalKeys = {
  all: ['goals'] as const,
  lists: () => [...goalKeys.all, 'list'] as const,
  list: (filters: ListGoalsFilters) => [...goalKeys.lists(), filters] as const,
  details: () => [...goalKeys.all, 'detail'] as const,
  detail: (id: number) => [...goalKeys.details(), id] as const,
}

// --- Queries ---

export function useGoals(filters: ListGoalsFilters = {}) {
  return useQuery({
    queryKey: goalKeys.list(filters),
    queryFn: () => listGoals(filters),
  })
}

export function useGoal(id: number) {
  return useQuery({
    queryKey: goalKeys.detail(id),
    queryFn: () => getGoal(id),
    enabled: id > 0,
  })
}

// --- Mutations ---

export function useCreateGoal() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: CreateGoalInput) => createGoal(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: goalKeys.lists() })
    },
  })
}

export function useUpdateGoal() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: UpdateGoalInput) => updateGoal(input),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: goalKeys.lists() })
      queryClient.invalidateQueries({
        queryKey: goalKeys.detail(data.id),
      })
    },
  })
}

export function useDeleteGoal() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: number) => deleteGoal(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: goalKeys.lists() })
    },
  })
}
