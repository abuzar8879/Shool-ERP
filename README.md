# PowerStudent School ERP demo

Stages A–C: presenter access, school and admission-rule setup, enquiry/follow-up handling, applications, one-step decisions, phone intake, database-backed dashboard counts, document review, DEMO receipts, confirmation and cancellation. The database starts empty; there are no seed records.

## Requirements

- Node.js 20.19+ (Node 24 recommended)
- MySQL 8.0+

## Start

1. Create an empty MySQL database, for example `powerstudent_demo`.
2. Copy `server/.env.example` to `server/.env` and set `DATABASE_URL`.
3. From this folder run `npm install`, `npm run db:generate`, `npm run db:migrate`, and `npm run dev`.
4. Open http://localhost:5173. On the empty database, choose **Create presenter account**. This creates only the login; it does not add schools or sample business records.
5. Sign in and create the two fictional schools, their years, classes, sections and admission settings in the interface.
6. Open **Dashboard** for school admin, principal, accountant and presenter parent views. Open **Admission management** to create enquiries, schedule follow-ups, create drafts, register applications and save a principal decision. In Applications, open the file/check action to upload and review synthetic documents, record DEMO fees, print receipts, confirm an approved admission, or cancel a confirmed admission.
7. Share the public form URL `http://localhost:5173/apply/<school-slug>` for the selected school. Public submissions that pass that school’s saved requirements become registered immediately and show a reference. Only the form is public; parent and staff views need the presenter session.

The API runs on port 4000. Presenter sessions use an HTTP-only cookie. This is a controlled local demo, not a production identity system. Document uploads are synthetic local files (PDF, PNG, JPEG or text, up to 3.5 MB). Fee records do not move money; receipts are labelled DEMO. No external messages are sent.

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
- Required documents are stored as local synthetic files and reviewed with approve/reject remarks. A rejected file can be replaced and reviewed again.
- Approved applications can record capped DEMO fee entries with idempotency keys and numbered receipts. Reversals work before confirmation and retain the receipt.
- Confirmation checks required documents, fee balance and section capacity, then creates one student and enrolment. Repeating confirmation returns the existing student. Cancellation requires a reason, releases the seat, deactivates the student and reverses posted demo payments.
- Snapshot and restore remain a later step.

## Phase C API

- `POST /api/applications/:id/documents`, `PATCH /api/documents/:id/review`, `GET /api/documents/:id/file`
- `GET /api/applications/:id/records`, `POST /api/applications/:id/payments`, `POST /api/payments/:id/reversal`
- `GET /api/receipts/:id/print`, `POST /api/applications/:id/confirm`, `POST /api/applications/:id/cancel`

## Public website

- `/` is Home, `/about` describes the inquiry experience, `/inquiry` collects the admission information sheet fields, and `/login` opens presenter access.
- `GET /api/public/inquiry-options` provides active schools, academic years and classes from MySQL. `POST /api/public/inquiries` saves the submitted sheet as a school/year/class-scoped enquiry without requiring login.
- The inquiry stores child details, DOB, gender, prior school and board, Aadhaar yes/no, information source, residential address, both parents' qualifications, occupations, contacts and office addresses, and typed parent signature. These fields are saved in `Enquiry.details` JSON.
- Apply the added migration with `npm run db:deploy`, then regenerate Prisma Client with `npm run db:generate` after stopping any server process that holds the Prisma engine.
