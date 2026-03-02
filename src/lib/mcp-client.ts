import type {
  Goal,
  ListGoalsFilters,
  CreateGoalInput,
  UpdateGoalInput,
} from '@/types'

const MCP_SERVER_URL = 'http://localhost:8080'

let requestId = 0

interface McpJsonRpcRequest {
  jsonrpc: '2.0'
  id: number
  method: string
  params: Record<string, unknown>
}

interface McpJsonRpcResponse {
  jsonrpc: '2.0'
  id: number
  result?: {
    content?: Array<{ type: string; text: string }>
  }
  error?: {
    code: number
    message: string
  }
}

async function callTool(
  toolName: string,
  args: Record<string, unknown> = {},
): Promise<unknown> {
  const id = ++requestId

  const request: McpJsonRpcRequest = {
    jsonrpc: '2.0',
    id,
    method: 'tools/call',
    params: {
      name: toolName,
      arguments: args,
    },
  }

  const response = await fetch(MCP_SERVER_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(request),
  })

  if (!response.ok) {
    throw new Error(
      `MCP server error: ${response.status} ${response.statusText}`,
    )
  }

  const data: McpJsonRpcResponse = await response.json()

  if (data.error) {
    throw new Error(`MCP error: ${data.error.message}`)
  }

  // MCP tool responses come as content array with text entries (YAML or JSON)
  const content = data.result?.content
  if (!content || content.length === 0) {
    return null
  }

  const text = content[0].text
  // The server returns YAML-formatted text; parse it as JSON if possible,
  // otherwise return the raw text. Most structured responses can be parsed.
  try {
    return JSON.parse(text)
  } catch {
    // If not JSON, try to handle YAML-like responses
    return text
  }
}

// --- Goal API functions ---

export async function listGoals(
  filters: ListGoalsFilters = {},
): Promise<Goal[]> {
  const args: Record<string, unknown> = {}
  if (filters.state && filters.state !== 'all') args.state = filters.state
  if (filters.assignee && filters.assignee !== 'all')
    args.assignee = filters.assignee
  if (filters.parent_id && filters.parent_id !== 'all')
    args.parent_id = filters.parent_id

  const result = await callTool('list_goals', args)
  if (Array.isArray(result)) return result as Goal[]
  return []
}

export async function getGoal(id: number): Promise<Goal> {
  const result = await callTool('get_goal', { id })
  return result as Goal
}

export async function createGoal(input: CreateGoalInput): Promise<Goal> {
  const result = await callTool('create_goal', { ...input })
  return result as Goal
}

export async function createGoalBatch(
  goals: CreateGoalInput[],
): Promise<Goal[]> {
  const result = await callTool('create_goal_batch', { batch: goals })
  if (Array.isArray(result)) return result as Goal[]
  return []
}

export async function updateGoal(input: UpdateGoalInput): Promise<Goal> {
  const result = await callTool('update_goal', { ...input })
  return result as Goal
}

export async function deleteGoal(id: number): Promise<void> {
  await callTool('delete_goal', { id })
}
