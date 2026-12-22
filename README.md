# PowerStudent School ERP demo

Stages A and B/C foundation: presenter access, school and admission-rule setup, enquiry/follow-up handling, applications, one-step decisions, phone intake, and database-backed dashboard counts. The database starts empty; there are no seed records.

## Requirements

- Node.js 20.19+ (Node 24 recommended)
- MySQL 8.0+

## Start

1. Create an empty MySQL database, for example `powerstudent_demo`.
2. Copy `server/.env.example` to `server/.env` and set `DATABASE_URL`.
3. From this folder run `npm install`, `npm run db:generate`, `npm run db:migrate`, and `npm run dev`.
4. Open http://localhost:5173. On the empty database, choose **Create presenter account**. This creates only the login; it does not add schools or sample business records.
5. Sign in and create the two fictional schools, their years, classes, sections and admission settings in the interface.
6. Open **Dashboard** for school admin, principal, accountant and presenter parent views. Open **Admission management** to create enquiries, schedule follow-ups, create drafts, register applications and save a principal decision.
7. Share the public form URL `http://localhost:5173/apply/<school-slug>` for the selected school. Public submissions that pass that school’s saved requirements become registered immediately and show a reference. Only the form is public; parent and staff views need the presenter session.

The API runs on port 4000. Presenter sessions use an HTTP-only cookie. This is a controlled local demo, not a production identity system. Uploaded files, external messages and payments are not part of this stage.

## Commands

- `npm run test` — server validation and workflow-rule tests
- `npm run build` — Vite production build
- `npm run db:migrate` — create/apply the development migration

## Current scope

- Dashboard counts and monthly enquiry/registration charts are derived from MySQL records and scoped by school/year/class.
- Staff can create, search, edit and delete unlinked enquiries; linked enquiries can be archived. Follow-ups support owner/date filtering, rescheduling and outcomes.
- Staff drafts can be edited while draft/returned. Registration validates saved school fields, creates a unique reference and is safe to repeat. Enquiry conversion reopens its linked draft.
- The principal can approve, reject or return a registered application for correction. Other status changes are rejected by the server.
- The public phone form reads school rules from MySQL and registers a valid submission without login. No messages or payments are sent.
- Assessment scheduling, document upload/verification, fee collection, seat confirmation/cancellation, snapshots and restore are later steps.
