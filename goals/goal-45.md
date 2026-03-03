# Delete goal with confirmation

| Field        | Value                                                |
| ------------ | ---------------------------------------------------- |
| **ID**       | 45                                                   |
| **State**    | completed                                            |
| **Priority** | medium                                               |
| **Parent**   | [Goal 26: Phase 2: Core Goal CRUD Views](goal-26.md) |
| **Created**  | 2026-03-02T18:44:12.677Z                             |
| **Updated**  | 2026-03-02T18:48:21.731Z                             |

## Description

Implement delete functionality accessible from the goal detail view. Show a confirmation dialog (using shadcn AlertDialog or similar pattern) before deleting. Uses useDeleteGoal() mutation. On success: show toast, navigate to /. On error: show toast with error. The delete button should be styled as destructive.
