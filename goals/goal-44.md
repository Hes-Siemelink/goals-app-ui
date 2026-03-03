# Edit goal form

| Field        | Value                                                |
| ------------ | ---------------------------------------------------- |
| **ID**       | 44                                                   |
| **State**    | completed                                            |
| **Priority** | high                                                 |
| **Parent**   | [Goal 26: Phase 2: Core Goal CRUD Views](goal-26.md) |
| **Created**  | 2026-03-02T18:44:12.676Z                             |
| **Updated**  | 2026-03-02T18:48:21.200Z                             |

## Description

Build the EditGoalForm component for the /goals/$goalId/edit route. Pre-populates form with existing goal data fetched via useGoal(id). Same fields as create form plus state selector. Uses useUpdateGoal() mutation. On success: show toast, navigate to goal detail view. On error: show toast with error. Cancel navigates back to detail view. Should handle loading state while fetching initial goal data.
