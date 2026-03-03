# Define architecture & data flow

| Field        | Value                                              |
| ------------ | -------------------------------------------------- |
| **ID**       | 31                                                 |
| **State**    | completed                                          |
| **Priority** | high                                               |
| **Parent**   | [Goal 24: Phase 0: Discovery & Design](goal-24.md) |
| **Created**  | 2026-03-02T18:14:43.046Z                           |
| **Updated**  | 2026-03-02T18:23:38.053Z                           |

## Description

DECIDED -- Architecture and Data Flow:

1. **Communication:** Direct HTTP calls from browser to MCP server at localhost:8080, no backend proxy. MCP server must have CORS enabled.
2. **Server State:** TanStack Query for all MCP server interactions -- caching, background refetching, loading/error states, optimistic updates.
3. **Routing:** TanStack Router -- type-safe, built-in data loading. Routes: / (dashboard), /goals/:id (detail), /goals/new (create), /goals/:id/edit (edit).
4. **Data Flow:** Components dispatch mutations via TanStack Query -> HTTP client -> MCP server -> invalidate queries on success -> UI re-renders.
5. **MCP API:** list_goals (filters: state, assignee, parent_id), get_goal, create_goal, create_goal_batch, update_goal, delete_goal.
6. **Error handling:** TanStack Query retry (3 attempts), error boundaries, toast notifications.
