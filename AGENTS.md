# PowerStudent ERP development instructions

- Work only on the page or feature explicitly requested in the current user prompt.
- Do not automatically start another page, step, phase, or module.
- Do not implement upcoming functionality from a technical plan or project tracker unless the user requests it now.
- After the requested task is complete, stop and wait for the user's next instruction.
- Do not modify unrelated pages, components, or functionality.
- Do not delete or revert previously implemented work without the user's explicit permission.
- Do not make backend, database, Prisma, or API changes unless the user explicitly requests them.
- Continue using realistic, interconnected mock data and localStorage for frontend demonstrations.
- Do not push to GitHub, commit, or deploy unless the user explicitly requests it.

## Page-by-page workflow

- Treat one user prompt as authorization for one page only. Inspect and change only the page explicitly named in the current prompt, plus the minimum shared support it requires.
- Do not infer the next task from `PROJECT_TRACKER.md`, a technical plan, or the order of pages. After the requested page is handled, stop and wait for the user's next instruction.
- Do not redesign the application independently. Preserve existing implementations and localStorage data unless the user explicitly requests a change.
- Do not modify multiple pages unless the current prompt explicitly authorizes each page.
- For a requested page, inspect both that page and the approved references before editing: Vehicle Management, Driver Management, Attendant Management, Department & Designation, and Performance Evaluation.
- Reuse the approved references' actual components, CSS classes, colors, typography, spacing, buttons, tables, filters, cards, badges, modals, and pagination. Do not introduce a new design system.
- Test the requested page, report exactly what changed and any remaining limitations, then stop. Do not commit, push, deploy, or change backend/database/API code unless explicitly requested.
