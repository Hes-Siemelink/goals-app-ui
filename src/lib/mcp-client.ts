import yaml from 'js-yaml'
import type {
  Goal,
  ListGoalsFilters,
  CreateGoalInput,
  UpdateGoalInput,
} from '@/types'

// In dev, Vite proxies /mcp -> http://localhost:8080 (see vite.config.ts)
const MCP_BASE_PATH = '/mcp'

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

// --- YAML post-processing ---
// The server's toDisplayYaml() doesn't quote strings containing colons,
// so js-yaml mis-parses e.g. `title:\n  Phase 0: Discovery` as
// { title: { "Phase 0": "Discovery" } } instead of { title: "Phase 0: Discovery" }.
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

export function fixYamlArtifacts(data: unknown): unknown {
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

// --- SSE Session Manager ---

type PendingRequest = {
  resolve: (value: JsonRpcResponse) => void
  reject: (reason: Error) => void
}

class McpSseClient {
  private eventSource: EventSource | null = null
  private sessionEndpoint: string | null = null
  private initialized = false
  private connecting = false
  private requestId = 0
  private pendingRequests = new Map<number, PendingRequest>()
  private connectPromise: Promise<void> | null = null

  /**
   * Ensure we have an active SSE session. Idempotent — if already
   * connected and initialized, resolves immediately.
   */
  async ensureConnected(): Promise<void> {
    if (this.initialized && this.eventSource?.readyState === EventSource.OPEN) {
      return
    }

    // If a connection attempt is already in flight, wait for it
    if (this.connectPromise) {
      return this.connectPromise
    }

    this.connectPromise = this.connect()
    try {
      await this.connectPromise
    } finally {
      this.connectPromise = null
    }
  }

  private async connect(): Promise<void> {
    if (this.connecting) return
    this.connecting = true

    // Tear down any previous connection
    this.disconnect()

    try {
      // Step 1: Open SSE stream and wait for `endpoint` event
      const sessionEndpoint = await this.openSseStream()
      this.sessionEndpoint = sessionEndpoint

      // Step 2: Send `initialize` JSON-RPC
      await this.sendInitialize()

      // Step 3: Send `notifications/initialized` (no response expected)
      await this.sendNotification('notifications/initialized')

      this.initialized = true
      console.log('[MCP] Session established:', this.sessionEndpoint)
    } catch (err) {
      this.disconnect()
      throw err
    } finally {
      this.connecting = false
    }
  }

  private openSseStream(): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      const es = new EventSource(MCP_BASE_PATH)

      const timeout = setTimeout(() => {
        es.close()
        reject(new Error('Timed out waiting for MCP endpoint event'))
      }, 10_000)

      es.addEventListener('endpoint', (event: MessageEvent) => {
        clearTimeout(timeout)
        // data is something like "?sessionId=<uuid>"
        const endpoint = (event.data as string).trim()
        resolve(endpoint)
      })

      es.onerror = () => {
        // If we haven't received the endpoint yet, this is a connection failure
        if (!this.sessionEndpoint) {
          clearTimeout(timeout)
          es.close()
          reject(new Error('Failed to connect to MCP server SSE stream'))
          return
        }

        // If we were already connected, try to reconnect
        console.warn('[MCP] SSE connection lost, will reconnect on next call')
        this.initialized = false
        this.sessionEndpoint = null
        // Reject any pending requests
        for (const [id, pending] of this.pendingRequests) {
          pending.reject(new Error('SSE connection lost'))
          this.pendingRequests.delete(id)
        }
      }

      es.onmessage = (event: MessageEvent) => {
        // Default "message" events carry JSON-RPC responses
        try {
          const response: JsonRpcResponse = JSON.parse(event.data as string)
          if (response.id != null) {
            const pending = this.pendingRequests.get(response.id)
            if (pending) {
              this.pendingRequests.delete(response.id)
              pending.resolve(response)
            }
          }
        } catch {
          console.warn('[MCP] Failed to parse SSE message:', event.data)
        }
      }

      this.eventSource = es
    })
  }

  private async sendInitialize(): Promise<void> {
    const response = await this.sendRequest('initialize', {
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
  }

  /**
   * Send a JSON-RPC request (with id) and wait for the response
   * on the SSE stream.
   */
  private sendRequest(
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

    return new Promise<JsonRpcResponse>((resolve, reject) => {
      // Register the pending request BEFORE sending, so we don't miss the response
      this.pendingRequests.set(id, { resolve, reject })

      const timeout = setTimeout(() => {
        this.pendingRequests.delete(id)
        reject(new Error(`MCP request timed out: ${method} (id=${id})`))
      }, 30_000)

      // Wrap resolve/reject to clear timeout
      const originalResolve = resolve
      const originalReject = reject
      this.pendingRequests.set(id, {
        resolve: (value) => {
          clearTimeout(timeout)
          originalResolve(value)
        },
        reject: (reason) => {
          clearTimeout(timeout)
          originalReject(reason)
        },
      })

      this.postJsonRpc(request).catch((err) => {
        clearTimeout(timeout)
        this.pendingRequests.delete(id)
        reject(err)
      })
    })
  }

  /**
   * Send a JSON-RPC notification (no id, no response expected).
   */
  private async sendNotification(
    method: string,
    params?: Record<string, unknown>,
  ): Promise<void> {
    const request: JsonRpcRequest = {
      jsonrpc: '2.0',
      method,
      ...(params !== undefined && { params }),
    }

    await this.postJsonRpc(request)
  }

  private async postJsonRpc(request: JsonRpcRequest): Promise<void> {
    if (!this.sessionEndpoint) {
      throw new Error('No MCP session endpoint available')
    }

    const url = `${MCP_BASE_PATH}/${this.sessionEndpoint}`
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    })

    if (!response.ok) {
      const text = await response.text().catch(() => '')
      throw new Error(
        `MCP POST failed (${response.status}): ${text || response.statusText}`,
      )
    }

    // Some MCP transports (e.g. Streamable HTTP) return the JSON-RPC
    // response in the POST body instead of on the SSE stream.
    const contentType = response.headers.get('content-type') ?? ''
    if (contentType.includes('application/json') && request.id != null) {
      try {
        const body: JsonRpcResponse = await response.json()
        if (body.id != null) {
          const pending = this.pendingRequests.get(body.id)
          if (pending) {
            this.pendingRequests.delete(body.id)
            pending.resolve(body)
          }
        }
      } catch {
        // Not valid JSON — fall through, response will arrive on SSE
      }
    }
  }

  /**
   * Call an MCP tool and return the parsed result.
   */
  async callTool(
    toolName: string,
    args: Record<string, unknown> = {},
  ): Promise<unknown> {
    await this.ensureConnected()

    const response = await this.sendRequest('tools/call', {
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

    // Try JSON first, then YAML, then return raw text
    try {
      return JSON.parse(text)
    } catch {
      // Server returns YAML (via toDisplayYaml)
      try {
        const yamlResult = yaml.load(text)
        return fixYamlArtifacts(yamlResult)
      } catch {
        return text
      }
    }
  }

  /**
   * Tear down the SSE connection.
   */
  disconnect(): void {
    if (this.eventSource) {
      this.eventSource.close()
      this.eventSource = null
    }
    this.sessionEndpoint = null
    this.initialized = false

    // Reject any pending requests
    for (const [id, pending] of this.pendingRequests) {
      pending.reject(new Error('MCP client disconnected'))
      this.pendingRequests.delete(id)
    }
  }
}

// --- Singleton client instance ---

const client = new McpSseClient()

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
