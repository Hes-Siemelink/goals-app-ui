# Goal detail view

| Field        | Value                                                |
| ------------ | ---------------------------------------------------- |
| **ID**       | 42                                                   |
| **State**    | completed                                            |
| **Priority** | high                                                 |
| **Parent**   | [Goal 26: Phase 2: Core Goal CRUD Views](goal-26.md) |
| **Created**  | 2026-03-02T18:44:12.671Z                             |
| **Updated**  | 2026-03-02T18:48:20.607Z                             |

## Description

Build the GoalDetail component for the /goals/$goalId route. Fetches a single goal using useGoal(id). Displays: title (large heading), description (full text), state badge, priority badge, assignee (or 'Unassigned'), timestamps (created/updated in relative format). Action buttons: Edit (navigates to edit mode), Delete (with confirmation, then navigates back to /), state transition buttons (e.g. Start, Complete, Reopen depending on current state). Shows loading skeleton while fetching. Shows error state if goal not found.
