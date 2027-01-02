# PowerStudent ERP development instructions

- Work only on the page or feature explicitly requested in the current user prompt.
- Do not automatically start another page, step, phase, or module.
- Do not implement upcoming functionality from a technical plan or project tracker unless the user requests it now.
- After the requested task is complete, stop and wait for the user's next instruction.
- Do not modify unrelated pages, components, or functionality.
- Do not delete or revert previously implemented work without the user's explicit permission.
- Do not make backend, database, Prisma, or API changes unless the user explicitly requests them.
- Continue using realistic, interconnected mock data and localStorage for frontend demonstrations.
- Do not push to GitHub or deploy unless the user explicitly requests it.

## Page-by-page workflow

- Treat one user prompt as authorization for one page only. Inspect and change only the page explicitly named in the current prompt, plus the minimum shared support it requires.
- Do not infer the next task from `PROJECT_TRACKER.md`, a technical plan, or the order of pages. After the requested page is handled, stop and wait for the user's next instruction.
- Do not redesign the application independently. Preserve existing implementations and localStorage data unless the user explicitly requests a change.
- Do not modify multiple pages unless the current prompt explicitly authorizes each page.
- For a requested page, inspect both that page and the approved references before editing: Vehicle Management, Driver Management, Attendant Management, Department & Designation, and Performance Evaluation.
- Reuse the approved references' actual components, CSS classes, colors, typography, spacing, buttons, tables, filters, cards, badges, modals, and pagination. Do not introduce a new design system.
- Test the requested page, report exactly what changed and any remaining limitations, then stop. Do not push, deploy, or change backend/database/API code unless explicitly requested.

## Local Git commit workflow

- After completing every explicitly assigned task, review the changes made during that task and run `npm run build` plus relevant verification checks.
- If verification passes, stage only files and changes related to the current task and create a separate local Git commit with a meaningful message, such as `feat(teacher): implement teacher dashboard` or `fix(transport): correct stop management UI`.
- Verify Git status after committing and report the task, files created or modified, build and verification status, commit ID and message, current branch, remaining uncommitted changes, and commits ahead of `origin/main`.
- Local commits are mandatory after each successfully completed task; do not wait for separate permission to commit locally.
- Do not commit unrelated pre-existing changes, credentials, secrets, temporary files, or failed or incomplete implementations.
- Do not reset or discard existing changes.
- Do not automatically push to GitHub or start the next task. Stop after committing and wait for the user's next instruction.
