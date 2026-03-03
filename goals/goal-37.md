# Install TanStack Query and create MCP HTTP client

| Field        | Value                                                                  |
| ------------ | ---------------------------------------------------------------------- |
| **ID**       | 37                                                                     |
| **State**    | completed                                                              |
| **Priority** | high                                                                   |
| **Parent**   | [Goal 25: Phase 1: Project Scaffolding & MCP Connectivity](goal-25.md) |
| **Created**  | 2026-03-02T18:24:05.921Z                                               |
| **Updated**  | 2026-03-02T18:31:45.979Z                                               |

## Description

Install @tanstack/react-query and @tanstack/react-query-devtools. Create QueryClient provider in the app root. Create src/lib/mcp-client.ts -- an HTTP client module that wraps fetch() calls to the MCP server at localhost:8080. Implement typed functions for each MCP operation: listGoals(filters?), getGoal(id), createGoal(data), createGoalBatch(goals), updateGoal(id, data), deleteGoal(id). Create src/hooks/useGoals.ts with TanStack Query hooks (useQuery/useMutation) wrapping each MCP operation. Verify by fetching and console-logging the goal list on the index route.
