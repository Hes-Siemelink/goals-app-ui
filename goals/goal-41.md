# Goal list sidebar component

| Field        | Value                                                |
| ------------ | ---------------------------------------------------- |
| **ID**       | 41                                                   |
| **State**    | completed                                            |
| **Priority** | high                                                 |
| **Parent**   | [Goal 26: Phase 2: Core Goal CRUD Views](goal-26.md) |
| **Created**  | 2026-03-02T18:44:12.669Z                             |
| **Updated**  | 2026-03-02T18:45:40.959Z                             |

## Description

Build the GoalSidebar component that replaces the placeholder in \_\_root.tsx. Fetches all goals using useGoals() hook. Renders each goal as a clickable item showing: title (truncated), colored state dot (gray=todo, blue=in_progress, green=completed), priority indicator. Clicking a goal navigates to /goals/:id. Shows loading skeleton while fetching. Include a 'New Goal' button at the top that navigates to /goals/new.
