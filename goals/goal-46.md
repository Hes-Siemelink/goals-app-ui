# State transition actions

| Field        | Value                                                |
| ------------ | ---------------------------------------------------- |
| **ID**       | 46                                                   |
| **State**    | completed                                            |
| **Priority** | medium                                               |
| **Parent**   | [Goal 26: Phase 2: Core Goal CRUD Views](goal-26.md) |
| **Created**  | 2026-03-02T18:44:12.679Z                             |
| **Updated**  | 2026-03-02T18:48:22.000Z                             |

## Description

Add quick state transition buttons to the goal detail view. Based on current state, show contextual actions: todo -> 'Start' (sets in_progress), in_progress -> 'Complete' (sets completed), completed -> 'Reopen' (sets todo). Uses useUpdateGoal() mutation to patch just the state field. Show toast on success. Buttons should use appropriate colors (primary for Start, success/green for Complete, secondary for Reopen).
