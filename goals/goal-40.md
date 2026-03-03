# Remove TanStack logo from UI

| Field        | Value                                         |
| ------------ | --------------------------------------------- |
| **ID**       | 40                                            |
| **State**    | todo                                          |
| **Priority** | low                                           |
| **Parent**   | [Goal 28: Polish & UX Refinement](goal-28.md) |
| **Created**  | 2026-03-02T18:42:29.327Z                      |
| **Updated**  | 2026-03-02T20:33:34.014Z                      |

## Description

Remove the TanStack Router devtools logo/widget from the UI. It currently appears in the bottom-right corner via the TanStackRouterDevtools component imported in `src/routes/__root.tsx`.

Either remove it entirely or gate it behind a development-only flag so it does not appear in production builds.

(Previous fix didn't work)
