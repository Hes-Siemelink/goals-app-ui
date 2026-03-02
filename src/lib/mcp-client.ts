import type {
  Goal,
  ListGoalsFilters,
  CreateGoalInput,
  UpdateGoalInput,
} from '@/types'

// In dev, Vite proxies /mcp -> http://localhost:8080/mcp (see vite.config.ts)
const MCP_ENDPOINT = '/mcp'

// --- JSON-RPC types ---

interface JsonRpcRequest {
  jsonrpc: '2.0'
  id?: number
  method: string
  params?: Record<string, unknown>
}

interface JsonRpcResponse {
  jsonrpc: '2.0'
  id: number
  result?: {
    content?: Array<{ type: string; text: string }>
    [key: string]: unknown
  }
  error?: {
    code: number
    message: string
  }
}

// --- JSON post-processing ---
// The server's toDisplayJson() doesn't properly quote strings containing colons
// in titles, so Jackson serializes e.g. "Phase 0: Discovery" as
// { "Phase 0": "Discovery" } instead of a flat string.
// This function detects and collapses those back into strings.

/** Fields on a Goal object that should always be scalar strings. */
const STRING_FIELDS = new Set(['title', 'description', 'state', 'priority', 'assignee'])

export function collapseObjectToString(obj: unknown): string {
  if (typeof obj === 'string') return obj
  if (obj == null) return ''
  if (typeof obj !== 'object') return String(obj)

  // For a mapping like { "Phase 0": "Discovery & Design" }, reconstruct "Phase 0: Discovery & Design"
  const entries = Object.entries(obj as Record<string, unknown>)
  return entries
    .map(([k, v]) => {
      const valStr = typeof v === 'object' && v !== null ? collapseObjectToString(v) : String(v ?? '')
      return `${k}: ${valStr}`
    })
    .join('\n')
}

export function fixGoalObject(obj: Record<string, unknown>): Record<string, unknown> {
  const fixed = { ...obj }
  for (const field of STRING_FIELDS) {
    if (field in fixed && typeof fixed[field] === 'object' && fixed[field] !== null) {
      fixed[field] = collapseObjectToString(fixed[field])
    }
  }
  return fixed
}

export function fixJsonArtifacts(data: unknown): unknown {
  if (Array.isArray(data)) {
    return data.map((item) =>
      typeof item === 'object' && item !== null
        ? fixGoalObject(item as Record<string, unknown>)
        : item,
    )
  }
  if (typeof data === 'object' && data !== null) {
    return fixGoalObject(data as Record<string, unknown>)
  }
  return data
}

// --- Streamable HTTP Client ---

class McpHttpClient {
  private sessionId: string | null = null
  private initialized = false
  private initializing = false
  private initPromise: Promise<void> | null = null
  private requestId = 0

  /**
   * Ensure we have an active session. Idempotent — if already
   * initialized, resolves immediately.
   */
  async ensureInitialized(): Promise<void> {
    if (this.initialized) return

    // If an init attempt is already in flight, wait for it
    if (this.initPromise) {
      return this.initPromise
    }

    this.initPromise = this.initialize()
    try {
      await this.initPromise
    } finally {
      this.initPromise = null
    }
  }

  private async initialize(): Promise<void> {
    if (this.initializing) return
    this.initializing = true

    try {
      // Step 1: Send `initialize` JSON-RPC
      const response = await this.postRequest('initialize', {
        protocolVersion: '2024-11-05',
        capabilities: {},
        clientInfo: {
          name: 'goals-app-ui',
          version: '0.1.0',
        },
      })

      if (response.error) {
        throw new Error(`MCP initialize failed: ${response.error.message}`)
      }

      console.log('[MCP] Initialized:', response.result)

      // Step 2: Send `notifications/initialized` (no response expected)
      await this.postNotification('notifications/initialized')

      this.initialized = true
      console.log('[MCP] Session established:', this.sessionId)
    } catch (err) {
      this.sessionId = null
      this.initialized = false
      throw err
    } finally {
      this.initializing = false
    }
  }

  /**
   * Send a JSON-RPC request (with id) and return the response.
   */
  private async postRequest(
    method: string,
    params?: Record<string, unknown>,
  ): Promise<JsonRpcResponse> {
    const id = ++this.requestId

    const request: JsonRpcRequest = {
      jsonrpc: '2.0',
      id,
      method,
      ...(params !== undefined && { params }),
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json, text/event-stream',
    }

    if (this.sessionId) {
      headers['mcp-session-id'] = this.sessionId
    }

    const response = await fetch(MCP_ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify(request),
    })

    // Capture session ID from response header
    const newSessionId = response.headers.get('mcp-session-id')
    if (newSessionId) {
      this.sessionId = newSessionId
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '')
      throw new Error(
        `MCP POST failed (${response.status}): ${text || response.statusText}`,
      )
    }

    return await response.json()
  }

  /**
   * Send a JSON-RPC notification (no id, no response expected).
   */
  private async postNotification(
    method: string,
    params?: Record<string, unknown>,
  ): Promise<void> {
    const request: JsonRpcRequest = {
      jsonrpc: '2.0',
      method,
      ...(params !== undefined && { params }),
    }

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept': 'application/json, text/event-stream',
    }

    if (this.sessionId) {
      headers['mcp-session-id'] = this.sessionId
    }

    const response = await fetch(MCP_ENDPOINT, {
      method: 'POST',
      headers,
      body: JSON.stringify(request),
    })

    // Capture session ID from response header
    const newSessionId = response.headers.get('mcp-session-id')
    if (newSessionId) {
      this.sessionId = newSessionId
    }

    if (!response.ok && response.status !== 202) {
      const text = await response.text().catch(() => '')
      throw new Error(
        `MCP notification failed (${response.status}): ${text || response.statusText}`,
      )
    }
  }

  /**
   * Call an MCP tool and return the parsed result.
   */
  async callTool(
    toolName: string,
    args: Record<string, unknown> = {},
  ): Promise<unknown> {
    await this.ensureInitialized()

    const response = await this.postRequest('tools/call', {
      name: toolName,
      arguments: args,
    })

    if (response.error) {
      throw new Error(`MCP tool error (${toolName}): ${response.error.message}`)
    }

    const content = response.result?.content
    if (!content || content.length === 0) {
      return null
    }

    const text = content[0].text

    // Server returns JSON content
    try {
      const parsed = JSON.parse(text)
      return fixJsonArtifacts(parsed)
    } catch {
      return text
    }
  }

  /**
   * Reset the client session (e.g. on server restart).
   */
  reset(): void {
    this.sessionId = null
    this.initialized = false
  }
}

// --- Singleton client instance ---

const client = new McpHttpClient()

// Expose for debugging in dev console
if (typeof window !== 'undefined') {
  ;(window as unknown as Record<string, unknown>).__mcpClient = client
}

// --- Goal API functions ---
// These maintain the exact same signatures as before so the hooks don't change.

export async function listGoals(
  filters: ListGoalsFilters = {},
): Promise<Goal[]> {
  const args: Record<string, unknown> = {}
  if (filters.state && filters.state !== 'all') args.state = filters.state
  if (filters.assignee && filters.assignee !== 'all')
    args.assignee = filters.assignee
  if (filters.parent_id && filters.parent_id !== 'all')
    args.parent_id = filters.parent_id

  const result = await client.callTool('list_goals', args)
  if (Array.isArray(result)) return result as Goal[]
  return []
}

export async function getGoal(id: number): Promise<Goal> {
  const result = await client.callTool('get_goal', { id })
  if (Array.isArray(result)) return result[0] as Goal
  return result as Goal
}

export async function createGoal(input: CreateGoalInput): Promise<Goal> {
  const result = await client.callTool('create_goal', { ...input })
  if (Array.isArray(result)) return result[0] as Goal
  return result as Goal
}

export async function createGoalBatch(
  goals: CreateGoalInput[],
): Promise<Goal[]> {
  const result = await client.callTool('create_goal_batch', { batch: goals })
  if (Array.isArray(result)) return result as Goal[]
  return []
}

export async function updateGoal(input: UpdateGoalInput): Promise<Goal> {
  const result = await client.callTool('update_goal', { ...input })
  if (Array.isArray(result)) return result[0] as Goal
  return result as Goal
}

export async function deleteGoal(id: number): Promise<void> {
  await client.callTool('delete_goal', { id })
}
