# Sketch the UI layout & key screens

| Field        | Value                                              |
| ------------ | -------------------------------------------------- |
| **ID**       | 32                                                 |
| **State**    | completed                                          |
| **Priority** | high                                               |
| **Parent**   | [Goal 24: Phase 0: Discovery & Design](goal-24.md) |
| **Created**  | 2026-03-02T18:14:43.048Z                           |
| **Updated**  | 2026-03-02T18:23:41.348Z                           |

## Description

DECIDED -- UI Layout and Key Screens:

- **Overall:** Sidebar (280px, collapsible) + main content panel, dark mode via Tailwind.
- **Sidebar:** App title, New Goal button, filter controls (state/priority), goal tree with hierarchy indentation and expand/collapse. Each item shows title, colored state dot (gray=todo, blue=in_progress, green=completed), priority indicator.
- **Main Panel Detail View:** Large title, rendered markdown description, metadata chips (state, priority, assignee), action buttons (Edit, Delete, Change State), sub-goals list with add sub-goal.
- **Main Panel Create/Edit:** Inline form (no modal) with title, description textarea, priority select, state select, assignee input, parent goal searchable select. Save/Cancel buttons.
- **Responsive:** Below 768px sidebar becomes slide-out drawer.
- **Empty State:** Friendly illustration + "Create your first goal" CTA.
