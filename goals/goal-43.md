# Create goal form

| Field        | Value                                                |
| ------------ | ---------------------------------------------------- |
| **ID**       | 43                                                   |
| **State**    | completed                                            |
| **Priority** | high                                                 |
| **Parent**   | [Goal 26: Phase 2: Core Goal CRUD Views](goal-26.md) |
| **Created**  | 2026-03-02T18:44:12.673Z                             |
| **Updated**  | 2026-03-02T18:48:20.685Z                             |

## Description

Build the CreateGoalForm component for a /goals/new route. Form fields: title (required text input), description (textarea), priority (select: low/medium/high, default medium), assignee (optional text input). Uses useCreateGoal() mutation. On success: show toast notification, navigate to the new goal detail view. On error: show toast with error message. Cancel button navigates back.
