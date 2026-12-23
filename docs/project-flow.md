# PowerStudent School ERP — As-Built Project Flow Documentation

> **Verification Legend**
> - **Verified in browser**: Observed directly in the running application (`http://localhost:5174/`) during this documentation pass.
> - **Read from code**: Verified by reading the source files in `client/`, `server/`, and `server/prisma/schema.prisma`. Authenticated portals (`SUPER_ADMIN`, `SCHOOL_ADMIN`, `PARENT_STUDENT`) and first-run setup were not logged into in the browser because credentials in the local database are bcrypt-hashed and no database modifications were permitted.
> - **Not found**: Absent from the current codebase.

---

## 1. Overview

### Purpose
`Read from code` `Verified in browser`  
PowerStudent is a controlled **School ERP Admissions Demo** covering school structure setup, admission rule configuration, public inquiry intake, staff enquiry/follow-up management, online and staff-assisted application registration (with optional DEMO form fee), entrance exams, interviews, merit lists, waitlisting, principal decisions, document verification, DEMO admission fee collection/reversal, admission confirmation (creating a student & enrolment), and admission cancellation. No real money moves and no external emails/SMS are sent.

### Tech Stack
`Read from code`
- **Frontend**: React 19 (`19.1.1`), Vite 7 (`7.1.12`), React Router DOM 7 (`7.9.5`), Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React icons (`0.468.0`), Recharts (`3.11.3`).
- **Backend**: Node.js (ESM), Express 5 (`5.1.0`), `express-session` (`1.18.2`), `bcryptjs` (`3.0.2`), `zod` (`4.1.12`), `dotenv` (`16.6.1`).
- **Database & ORM**: MySQL 8+ with Prisma (`@prisma/client` & `prisma` `6.19.0`).
- **Testing**: Node built-in test runner (`node --test`) + `supertest` (`7.1.4`).

### Folder Structure
`Read from code`
```text
School-ERP/
├── package.json                  # Workspace scripts (dev, build, test, db:*)
├── README.md                     # Setup & scope notes
├── PowerStudent_Proposal_V2_1.md # Original V2.0 proposal text
├── client/
│   ├── index.html                # HTML shell
│   ├── vite.config.js            # Vite on :5173, proxies /api -> http://localhost:4000
│   └── src/
│       ├── main.jsx              # BrowserRouter mount
│       ├── App.jsx               # Routing, Auth, SuperAdminPanel, Workspace (Setup & ParentAccess), ParentPortal
│       ├── PublicSite.jsx        # PublicNav, PublicHome, PublicAbout, PublicInquiry, PublicRegistration, PublicFooter
│       ├── StageTwo.jsx          # Dashboard, Enquiries, Applications, Assessments, Operations, PublicAdmissionPage
│       └── *.css                 # styles.css, motion.css, readable.css, parent.css
└── server/
    ├── .env / .env.example       # DATABASE_URL, PORT (4000), SESSION_SECRET
    ├── prisma/
    │   ├── schema.prisma         # MySQL schema & enums
    │   └── migrations/           # 4 Prisma SQL migrations
    └── src/
        ├── index.js              # Express server bootstrap on PORT (4000)
        ├── db.js                 # PrismaClient singleton
        ├── app.js                # Auth, RBAC/school-scope middleware, Schools/Years/Classes/Sections/Config routes
        ├── app.test.js           # Integration tests (supertest)
        ├── domain/
        │   ├── statusFlow.js     # ApplicationStatus state machine
        │   └── statusFlow.test.js
        ├── routes/
        │   ├── admissions.js     # Public inquiry, Enquiries, Follow-ups, Applications, Decisions, Parent portal, Public registration, Dashboard
        │   ├── assessments.js    # Exam slots/results, Interview slots/results, Merit list, Waitlist
        │   └── operations.js     # Documents, DEMO payments/reversals, Print receipt, Confirm, Cancel
        └── scripts/
            └── provision-school-admins.js # CLI script to provision missing SCHOOL_ADMIN accounts
```

### How to Run It
`Read from code` `Verified in browser`
1. Create an empty MySQL 8+ database (e.g., `powerstudent_demo`).
2. Copy `server/.env.example` to `server/.env` and configure `DATABASE_URL`, `PORT=4000`, and `SESSION_SECRET`.
3. From the root folder:
   - `npm install`
   - `npm run db:generate`
   - `npm run db:deploy` (or `npm run db:migrate`)
   - `npm run dev` (starts Express API on `http://localhost:4000` and Vite on `http://localhost:5173`, or next free port such as `5174` if `5173` is occupied).
4. Run tests: `npm test` (11/11 tests passed during verification).
5. Build frontend: `npm run build`.

---

## 2. Roles & Capabilities

| Role | Who they are | Can do | Cannot do |
| :--- | :--- | :--- | :--- |
| **Public Visitor** | Unauthenticated user | View `/`, `/about`, `/inquiry`, `/register`, `/apply/:slug`, `/login`. Submit public inquiry (`POST /api/public/inquiries`). Submit public registration (`POST /api/public/schools/:slug/applications`) which auto-creates a `PARENT_STUDENT` login. Perform one-time `SUPER_ADMIN` setup if no `SUPER_ADMIN` exists. | Access `/workspace`, `/parent`, or any `/api/*` route outside `/api/auth/*`, `/api/public/*`, and `/api/health`. |
| **Super Admin** (`SUPER_ADMIN`) | Global presenter / platform owner | View all schools and their active `SCHOOL_ADMIN` usernames (`GET /api/schools`). Create a school + auto-provision its `SCHOOL_ADMIN` login (`POST /api/schools`). Reset a school's `SCHOOL_ADMIN` password (`POST /api/schools/:schoolId/admin-account/reset-password`). Backend also permits `PATCH /api/schools/:id`, though no UI exists for it. | Access `/workspace` (School Admin workspace), academic years, classes, sections, admission configs, enquiries, applications, fees, documents, or `/parent/*` routes (`403 Forbidden`). |
| **School Admin** (`SCHOOL_ADMIN`) | Staff account scoped to one `schoolId` | Manage their own school's academic years, classes, sections, and admission rules. Manage enquiries, follow-ups, applications, drafts, principal decisions, exam/interview slots & scores, waitlist, document uploads/reviews, DEMO admission fees/reversals, printable receipts, confirmation, cancellation, and parent portal account provisioning/linking/password resets. Switch Dashboard preview tabs (`School Admin`, `Principal`, `Accountant`, `Parent`). | Create new schools (`POST /api/schools` returns `403`), view/reset other schools (`403`), or access `/api/parent/*` routes (`403`) or `/parent` UI. |
| **Parent / Student** (`PARENT_STUDENT`) | Family account scoped to one `schoolId` and linked `Guardian` record(s) | View own profile and linked applications (`GET /api/parent/profile`, `GET /api/parent/applications`, `GET /api/parent/applications/:id`). Register another child in their school (`/parent/register/:slug`, `POST /api/parent/registrations`). Edit & resubmit `RETURNED` applications. Upload documents (initial or replacing `REJECTED` ones) and view their own uploaded files. | Access any `/api/*` route not starting with `/api/parent/` (`403`), including `/api/receipts/:id/print`! Cannot edit applications that are not `RETURNED`, cannot review documents, cannot record fees, and cannot view other families' records. |

---

## 3. Every Screen, by Role

### Public Visitor Screens
1. **Home** — `/` (`PublicHome`) `Verified in browser` `Read from code`
   - **Who can open**: Anyone (unauthenticated or authenticated).
   - **What it shows**: Top navigation bar (`PublicNav`), hero section ("A bright beginning starts right here.") with illustration cards, 3 feature cards ("Find your school", "Share your inquiry", "Hear from the team"), callout banner ("Tell us a little about your child."), and `PublicFooter`.
2. **About** — `/about` (`PublicAbout`) `Verified in browser` `Read from code`
   - **Who can open**: Anyone.
   - **What it shows**: `PublicNav`, explanation of the admissions inquiry experience, 3 cards ("Family information", "School-specific choices", "Presenter-led follow-up"), demo disclaimer, "Make an inquiry" CTA, and `PublicFooter`.
3. **Inquiry** — `/inquiry` (`PublicInquiry`) `Verified in browser` `Read from code`
   - **Who can open**: Anyone.
   - **What it shows**: `PublicNav`, Admission Information Sheet form with 3 sections (01 School and admission, 02 Father's information, 03 Mother's information), typed parent signature, and submit button. After submission, shows an "INQUIRY RECEIVED" confirmation screen with `INQ-...` number.
4. **Registration School Picker** — `/register` (`PublicRegistration`) `Verified in browser` `Read from code`
   - **Who can open**: Anyone.
   - **What it shows**: `PublicNav`, grid of active schools from `/api/public/inquiry-options` with academic year and class counts and a "Register" link to `/apply/:slug` (or empty state if no active schools exist).
5. **Public Online Admission Form** — `/apply/:slug` (`PublicAdmissionPage` with `parentSession=false`) `Verified in browser` `Read from code`
   - **Who can open**: Anyone (for an active school `slug`).
   - **What it shows**: School header with `DEMO` pill, 2-step progress indicator, Academic Year / Class / Section Preference selectors. Once a class is selected, loads school-specific `requiredFields` and `formFee` and shows Applicant details, Parent or guardian details, form fee notice, and "Register application" button. On success, shows Application Reference, one-time Parent/Student credentials (`username` + `temporaryPassword`), and DEMO form-fee receipt (if `formFee > 0`).
6. **Login / First-Run Setup** — `/login` (`AuthScreen`) `Verified in browser` `Read from code`
   - **Who can open**: Unauthenticated visitors (authenticated users are redirected to `/parent` or `/workspace`).
   - **What it shows**: `PublicNav`, left demo banner, and right auth card. When `GET /api/auth/state` returns `setupRequired: true`, shows "Set up your presenter login" (`SUPER_ADMIN` creation). When `setupRequired: false`, shows "Welcome back" login form.

### Any Authenticated Role (`mustChangePassword === true`)
7. **Force Password Change** — Any non-public route (`ForcePasswordChange`) `Read from code`
   - **Who can open**: Any logged-in user whose `mustChangePassword` flag is `true` (e.g., newly provisioned `SCHOOL_ADMIN`, password-reset `SCHOOL_ADMIN`, or admin-provisioned/reset `PARENT_STUDENT`).
   - **What it shows**: "Choose a new password" card with New password, Confirm password, Save password button, and Sign out button.

### Super Admin Screens (`SUPER_ADMIN`)
8. **Super Admin Portal** — Any non-public route, typically `/workspace` (`SuperAdminPanel`) `Read from code`
   - **Who can open**: `SUPER_ADMIN` only.
   - **What it shows**: Topbar with username & logout, "Create a school" form (auto-provisions `SCHOOL_ADMIN`), "School accounts" list with "Reset password" per school, and a dismissible `CredentialReveal` banner when credentials are generated.

### School Admin Screens (`SCHOOL_ADMIN`)
All School Admin screens live inside `/workspace` (`Workspace` component) with a persistent sidebar, topbar (School & Academic Year selectors), and right rail (except on `dashboard`, `enquiries`, `applications`, `parent-access` which replace the setup grid):
9. **Academic Structure (School Setup)** — `/workspace` (`section="schools"`) `Read from code`
   - **Who can open**: `SCHOOL_ADMIN` only.
   - **What it shows**: School profile card (monogram, slug, stats, Edit button, broken Add School button), Academic Years panel (list, edit, archive, Add academic year), Classes & Sections panel (list, edit, archive, Add class, Add/Edit/Archive section), and Setup Checklist right rail.
   - **Modals**: School (`school`), Academic Year (`year`), Class (`class`), Section (`section`).
10. **Admission Settings** — `/workspace` (`section="settings"`) `Read from code`
    - **Who can open**: `SCHOOL_ADMIN` only.
    - **What it shows**: Scope bar (Academic Year & Class selectors), Application form card (`requiredFields`, `documentTypes` comma-separated), Assessments card (Entrance exam toggle + max score, Interview toggle + required checkbox), Registration & Admission Fees card (`formFee`, `admissionFee`, preview), and Save admission rules button.
11. **Dashboard** — `/workspace` (`section="dashboard"`) `Read from code`
    - **Who can open**: `SCHOOL_ADMIN` only.
    - **What it shows**: View-switcher tabs (`School Admin`, `Principal`, `Accountant`, `Parent`), Class filter dropdown, 4 clickable KPI metric cards, Recharts bar chart ("Enquiry to registration" monthly), "Seats by class" capacity progress bars. When `Parent` tab is selected, shows a guardian selector and that guardian's linked applications.
12. **Enquiries** — `/workspace` (`section="enquiries"`) `Read from code`
    - **Who can open**: `SCHOOL_ADMIN` only.
    - **What it shows**: "Open public form" link, "New enquiry" button, search/class/owner/overdue filters, Enquiries table with status badges, status history, and row actions (add/edit follow-up, edit enquiry, convert to application, delete, reopen, view inquiry sheet, archive).
    - **Modals**: `EnquiryModal` (create/edit), `FollowUpModal`, `InquirySheetModal`.
13. **Applications** — `/workspace` (`section="applications"`) `Read from code`
    - **Who can open**: `SCHOOL_ADMIN` only.
    - **What it shows**: "Exams & waiting list" button, "New draft" button, search/class/status filters, Applications table with row actions (edit draft, register, delete draft, resubmit, review decision, operations).
    - **Modals**: `ApplicationModal` (create/edit), `DecisionModal`, `AssessmentModal`, `ApplicationOperationsModal`.
14. **Parent Accounts** — `/workspace` (`section="parent-access"`) `Read from code`
    - **Who can open**: `SCHOOL_ADMIN` only.
    - **What it shows**: List of school `Guardian` records with linked applications, existing `PARENT_STUDENT` logins with "Reset password", or "Provision login" / "Link existing login" controls.
15. **Printable DEMO Receipt** — `/api/receipts/:id/print` `Read from code`
    - **Who can open**: `SCHOOL_ADMIN` only (in a new browser tab from `ApplicationOperationsModal`).
    - **What it shows**: Server-rendered HTML receipt labelled `DEMO RECEIPT · NO PAYMENT TAKEN` with school name, fee type, receipt number, applicant, reference, timestamp, method, amount, and a `Print this DEMO receipt` button (`window.print()`).
16. **Document File Viewer** — `/api/documents/:id/file` `Read from code`
    - **Who can open**: `SCHOOL_ADMIN` only (new tab).
    - **What it shows**: Inline synthetic PDF/PNG/JPG/JPEG file from `server/uploads/demo/`.

### Parent / Student Screens (`PARENT_STUDENT`)
17. **Parent Portal** — `/parent` (`ParentPortal`) `Read from code`
    - **Who can open**: `PARENT_STUDENT` only.
    - **What it shows**: Topbar with school name, username, logout; "Register another child" link; list of linked applications with status pill, latest school remark, inline correction/resubmit form (when `RETURNED`), required documents checklist with upload/view controls, and list of DEMO receipts (number + amount).
18. **Parent-Session Child Registration** — `/parent/register/:slug` (`PublicAdmissionPage` with `parentSession=true`) `Read from code`
    - **Who can open**: `PARENT_STUDENT` only.
    - **What it shows**: Same form as `/apply/:slug` but hides the "Parent or guardian" section (uses the logged-in parent's linked `Guardian` record) and posts to `POST /api/parent/registrations`.
19. **Parent Document File Viewer** — `/api/parent/documents/:id/file` `Read from code`
    - **Who can open**: `PARENT_STUDENT` (only for documents belonging to their own linked applications).
    - **What it shows**: Inline synthetic file.

---

## 4. Screen-by-Screen Controls, APIs & Database Effects

### 4.1 `PublicNav` & `PublicFooter` (Shared on Public Pages)
`Verified in browser` `Read from code`
- **Brand link** (`PowerStudent School admissions`), **Home** (`/`), **About** (`/about`), **Inquiry** (`/inquiry`), **Registration** (`/register`), **Login** (`/login`), Footer **Presenter login** (`/login`): Client-side navigation via React Router `<Link>`. No API/DB changes.

### 4.2 `/` — `PublicHome`
`Verified in browser` `Read from code`
- **"Register your child"** (`<Link to="/register">`), **"Make an inquiry"** (`<Link to="/inquiry">`), **"Open inquiry form"** (`<Link to="/inquiry">`): Client-side navigation. No API/DB changes.

### 4.3 `/about` — `PublicAbout`
`Verified in browser` `Read from code`
- **"Make an inquiry"** (`<Link to="/inquiry">`): Client-side navigation.

### 4.4 `/inquiry` — `PublicInquiry`
`Verified in browser` `Read from code`
- **On load**: Calls `GET /api/public/inquiry-options` to populate active schools, non-archived years, and non-archived classes; auto-selects the first school, its active (or first) year, and first class.
- **School dropdown (`School *`)**: Required. Selecting a school resets `academicYearId` and `classId` to `""`.
- **Academic year dropdown (`Academic year *`)**: Required. Selecting a year resets `classId` to `""`.
- **Class dropdown (`Class for admission *`)**: Required.
- **Form fields**: `Child's full name *` (min 2, max 160), `Date of birth *` (`YYYY-MM-DD`), `Gender *` (`Boy` | `Girl`), `Last school attended` (max 200), `Last school board` (`""` | `Playgroup` | `SSC` | `CBSE` | `ICSE` | `IGCSE`), `Child has Aadhaar card?` (`""` | `Yes` | `No`), `Source of information` (`""` | `Ex-student` | `Family/Friend` | `Social Media` | `Banner` | `Word of Mouth`), `Residential address` (max 2000), Father & Mother `Name`, `Qualification`, `Occupation`, `Contact number`, `Office address`, `Parent / guardian typed signature` (max 160).
- **"Submit inquiry" button**:
  - **User does**: Submits form.
  - **Validation & errors**: Client HTML5 `required`; server Zod `publicInquiryInput` requires at least one parent name (`fatherName || motherName`) and one parent contact (`fatherContact || motherContact`), valid school/year/class scope (`404`).
  - **API**: `POST /api/public/inquiries`
  - **DB tables changed**: `Enquiry` (insert; `status` = `NEW`, `details` JSON stores all sheet fields).
  - **Status**: `null` -> `NEW`.
  - **Success**: Shows `INQ-<8-char>` confirmation screen with **"Submit another inquiry"** button (resets `saved=null` and `form=initial`, leaving dropdowns blank).
  - **Failure**: Displays `.inquiry-error` banner with validation or server error.
  - **Disabled when**: `sending === true` ("Submitting…").

### 4.5 `/register` — `PublicRegistration`
`Verified in browser` `Read from code`
- **On load**: Calls `GET /api/public/inquiry-options`.
- **"Register" link** per school card: Navigates to `/apply/:slug`.
- **"Make an inquiry" link** (when no active schools): Navigates to `/inquiry`.

### 4.6 `/apply/:slug` & `/parent/register/:slug` — `PublicAdmissionPage`
`Verified in browser` `Read from code`
- **On load / Year or Class change**: Calls `GET /api/public/schools/:slug/admission-form?yearId=...&classId=...`. Returns school info, years, classes+sections, and `rules` (`requiredFields`, `formFee`, etc.).
- **Dropdowns**: `Academic year *` (resets class & section), `Applying for class *` (resets section), `Section preference` (shown only if `chosenClass.sections.length > 0`).
- **Inputs** (shown once `selection.classId` is set): `Applicant full name *` (min 2), `Home address`, `Previous school`, dynamic `rules.requiredFields` inputs (`*`), and (when `parentSession === false`) `Guardian full name *` (min 2), `Relationship`, `Phone`, `Email`.
- **"Register application" button**:
  - **User does**: Clicks submit. If `rules.formFee > 0`, a browser `window.confirm` asks `"Complete DEMO form fee of ₹...? No real payment will be taken."` Cancelling sends `demoPaymentConfirmed: false`.
  - **Validation & errors**: Server checks `school.isActive`, `schoolScope`, `section` belongs to class, `guardian.name` present (for public), `demoPaymentConfirmed === true` if `formFee > 0` (`402`), and all `rules.requiredFields` non-empty (`400`).
  - **API**: `POST /api/public/schools/:slug/applications` (public) or `POST /api/parent/registrations` (parent session). Uses client-generated `requestKey` (`crypto.randomUUID()`) for idempotency.
  - **DB tables changed**:
    - `Application` (insert with `status="REGISTERED"`, generated `reference` `PS-YY-XXXXXXXX`, `rulesSnapshot`, `registeredAt`).
    - Public only: `Guardian` (insert), `ApplicationGuardian` (insert), `PortalUser` (insert `PARENT_STUDENT` with `mustChangePassword=false`), `ParentGuardianAccess` (insert).
    - Parent session only: `ApplicationGuardian` (insert linking existing `Guardian`).
    - If `formFee > 0`: `DemoPayment` (insert `purpose="APPLICATION_FORM_FEE"`, `status="POSTED"`) and `Receipt` (insert `FORM-YY-...`).
  - **Status**: `DRAFT` (virtual) -> `REGISTERED`.
  - **Success**: Shows `APPLICATION REGISTERED` screen with `reference`, one-time `credentials` (public first submission only), and `DEMO FORM FEE RECEIPT` (if `formFee > 0`). For `parentSession`, shows "Return to parent portal" link (`/parent`).
  - **Failure**: Shows `.public-submit-error` banner.
  - **Disabled when**: `submitting || busy`.

### 4.7 `/login` — `AuthScreen`
`Verified in browser` `Read from code`
- **On load**: `GET /api/auth/state` checks if any `SUPER_ADMIN` exists (`setupRequired`).
- **Inputs**: `Username` (min 3, max 100), `Password` (min 10 in setup mode; min 1 in login mode).
- **"Create presenter account" / "Sign in" button**:
  - **API**: `POST /api/auth/setup` (if `setupRequired`) or `POST /api/auth/login`.
  - **Validation & errors**: `409` if setup already complete. On login, `429` after 5 failed attempts per username or IP within 15 minutes (`LoginThrottle`); `401` on bad credentials/inactive user.
  - **DB tables changed**: Setup inserts `PortalUser` (`role="SUPER_ADMIN"`, `setupKey="primary"`). Login deletes matching `LoginThrottle` rows on success or upserts failure count on failure.
  - **Success**: Sets `express-session` cookie (`powerstudent.session`), navigates to `/parent` (`PARENT_STUDENT`) or `/workspace` (`SUPER_ADMIN` / `SCHOOL_ADMIN`).
  - **Disabled when**: `busy === true`.

### 4.8 `ForcePasswordChange`
`Read from code`
- **Inputs**: `New password` (min 10), `Confirm password` (min 10).
- **"Save password" button**:
  - **Validation**: Client checks `password === confirm`; server checks `min(10).max(128)`.
  - **API**: `PATCH /api/auth/password`
  - **DB tables changed**: `PortalUser` (`passwordHash` updated, `mustChangePassword=false`, `credentialVersion` incremented).
  - **Success**: Reloads `/api/auth/me` and enters the user's portal.
- **"Sign out" button**: `DELETE /api/auth/session` -> destroys session, clears cookie, navigates to `/login`.

### 4.9 `SuperAdminPanel`
`Read from code`
- **Sign out button**: `DELETE /api/auth/session` -> `/login`.
- **"Create a school" form** (`Name`, `School URL key` regex `^[a-z0-9]+(?:-[a-z0-9]+)*$`, `Logo path`):
  - **Button**: `"Create school and login"` -> `POST /api/schools`.
  - **DB tables changed**: `School` (insert) + `PortalUser` (insert `SCHOOL_ADMIN`, username `admin-<slug>-<4hex>`, `mustChangePassword=true`).
  - **Success**: Displays `CredentialReveal` banner with one-time username & temporary password; clears form; refreshes school list.
  - **Failure**: `409` if slug/username collides; `400` on validation error.
- **"Reset password" button** (per school in "School accounts" list):
  - **Disabled when**: `!school.portalUsers?.length`.
  - **API**: `POST /api/schools/:schoolId/admin-account/reset-password`.
  - **DB tables changed**: `PortalUser` (updates `passwordHash`, sets `mustChangePassword=true`, increments `credentialVersion`).
  - **Success**: Shows `CredentialReveal` banner.
- **`CredentialReveal` banner**: `"Copy credentials"` (copies `username\ntemporaryPassword` to clipboard) and `"Close credentials"` (`X`).

### 4.10 `/workspace` — `Workspace` (School Admin)
`Read from code`
- **Sidebar navigation**:
  - `Dashboard` -> `setSection("dashboard")`
  - `Admission management` (accordion toggle) -> `Enquiries` (`setSection("enquiries")`), `Applications` (`setSection("applications")`)
  - `Parent accounts` -> `setSection("parent-access")`
  - `School setup` (accordion toggle) -> `Academic structure` (`setSection("schools")`), `Admission settings` (`setSection("settings")`)
  - `Sign out` (`LogOut` icon) -> `DELETE /api/auth/session` -> `/login`.
- **Topbar selectors**:
  - `Active school` `<select>`: Updates `activeSchoolId` (for `SCHOOL_ADMIN`, only 1 school is loaded).
  - `Academic year` `<select>`: Updates `activeYearId`.

#### Section: `schools` (Academic Structure)
- **"Add school" / "Create first school" buttons**: Opens `school` modal (`POST /api/schools`). **Broken for `SCHOOL_ADMIN`**: server returns `403 Forbidden` because `roleAllowed` blocks `SCHOOL_ADMIN` from `POST /api/schools`.
- **School card "Open workspace"**: Sets `activeSchoolId` and `activeYearId`.
- **School card Edit (`Settings2` icon)**: Opens `school` modal in edit mode -> `PATCH /api/schools/:id` -> updates `School`.
- **"Add academic year" / Edit year / Archive year**:
  - Add/Edit modal -> `POST /api/schools/:schoolId/years` or `PATCH /api/years/:id`. Validates `startsOn < endsOn`. If `isActive: true`, deactivates other years in the school first. Updates `AcademicYear`.
  - Archive (`Trash2` icon) -> `window.confirm` -> `PATCH /api/years/:id/archive` -> sets `isArchived=true, isActive=false`.
- **"Add a class" / Edit class / Archive class**:
  - Add/Edit modal -> `POST /api/schools/:schoolId/classes` or `PATCH /api/classes/:id` -> updates `SchoolClass`.
  - Archive (`Trash2` icon) -> `window.confirm` -> `PATCH /api/classes/:id/archive` -> sets `isArchived=true`.
- **"+ Section" / Edit section / Archive section**:
  - Add/Edit modal -> `POST /api/classes/:classId/sections` or `PATCH /api/sections/:id` (`seatLimit >= 0`) -> updates `Section`.
  - Archive (`Trash2` icon) -> `window.confirm` -> `PATCH /api/sections/:id/archive` -> sets `isArchived=true`.

#### Section: `settings` (Admission Rules)
- **Scope bar**: `Academic year` and `Class` dropdowns. Selecting both triggers `GET /api/schools/:schoolId/admission-config?yearId=...&classId=...`.
- **Form fields**: `Required application fields` (comma-separated), `Required document types` (comma-separated), `Entrance examination` switch + `Maximum score` (required > 0 when enabled), `Interview` switch + `Interview is required before approval` checkbox, `Registration form fee` (`>= 0`), `Admission fee` (`>= 0`).
- **"Save admission rules" button**:
  - **API**: `PUT /api/schools/:schoolId/admission-config?yearId=...&classId=...`
  - **DB tables changed**: `AdmissionConfig` (marks previous active version `isActive=false`, creates new version `version + 1` with `isActive=true`).
  - **Success**: Shows `"Admission rules saved"` toast.
  - **Disabled when**: `configBusy || !activeClass`.

#### Section: `dashboard` (StageTwo Dashboard)
- **Role view tabs** (`School Admin`, `Principal`, `Accountant`, `Parent`):
  - Calls `GET /api/dashboard?schoolId=...&yearId=...&classId=...&view=...`.
  - When `Parent` tab is selected, also calls `GET /api/parent/guardians?schoolId=...&yearId=...` (note: for `SCHOOL_ADMIN`, `roleAllowed` blocks `/api/parent/*` with `403`! See Section 8).
- **Class filter dropdown**: Filters dashboard counts, chart, and vacancies by `classId`.
- **4 KPI Metric cards**: Clicking a card sets `statusFilter` (if applicable) and navigates to `enquiries` or `applications`.
- **"Manage class capacity" button**: Calls `onSchools()` -> switches to `schools` section.

#### Section: `enquiries` (StageTwo Enquiries)
- **"Open public form" link**: Opens `/apply/<school-slug>` in new tab.
- **"New enquiry" button**: Opens `EnquiryModal` -> `POST /api/enquiries` -> inserts `Enquiry` (`status="NEW"`), returns `possibleDuplicates`.
- **Filters**: Search box (`q`), Class (`classId`), Follow-up owner (`owner`), `Overdue follow-ups` checkbox (`outstanding=true`), `Refresh` button.
- **Row actions**:
  - **Add / Edit follow-up** (`BellPlus` / `CalendarClock`, hidden when `NOT_INTERESTED`): Opens `FollowUpModal` -> `POST /api/enquiries/:id/follow-ups` or `PATCH /api/follow-ups/:id`. Updates `FollowUp`, and if `enquiryStatus` changed, updates `Enquiry.status` and inserts `EnquiryStatusHistory`. (Cannot set `NOT_INTERESTED` if `applicationId` is linked -> `409`).
  - **Edit enquiry** (`Pencil`, hidden if `applicationId` or `NOT_INTERESTED`): Opens `EnquiryModal` -> `PATCH /api/enquiries/:id` -> updates `Enquiry`.
  - **Create linked application** (`FilePlus2`, shown only if `!applicationId && status === "INTERESTED"`): Calls `POST /api/enquiries/:id/application` -> inserts `Application` (`DRAFT`), `Guardian`, `ApplicationGuardian`, and sets `Enquiry.applicationId`; switches to `applications` screen.
  - **Delete unlinked enquiry** (`Trash2`, hidden if `applicationId` or `NOT_INTERESTED`): `window.confirm` -> `DELETE /api/enquiries/:id` -> deletes `Enquiry`.
  - **Reopen enquiry** (`ArrowDownLeft`, shown only when `NOT_INTERESTED`): `window.prompt` for note -> `POST /api/enquiries/:id/reopen` -> `NOT_INTERESTED` -> `INTERESTED`, inserts `EnquiryStatusHistory`.
  - **View inquiry sheet** (`Eye`): Opens `InquirySheetModal` (read-only view of `Enquiry.details`).
  - **Archive enquiry** (`MoreHorizontal`, hidden when `NOT_INTERESTED`): `window.confirm` -> `PATCH /api/enquiries/:id/archive` -> sets `isArchived=true`.

#### Section: `applications` (StageTwo Applications)
- **"Exams & waiting list" button**: Opens `AssessmentModal`.
- **"New draft" button**: Opens `ApplicationModal` -> `POST /api/applications` -> inserts `Application` (`DRAFT`), `Guardian`, `ApplicationGuardian`.
- **Filters**: Search (`q`), Class (`classId`), Status (`status`), `Refresh` button.
- **Row actions**:
  - **Edit draft** (`FilePlus2`, shown when `DRAFT` or `RETURNED`): Opens `ApplicationModal` -> `PATCH /api/applications/:id` -> updates `Application` & `Guardian`.
  - **Register application** (`ArrowRight`, shown when `DRAFT`): `POST /api/applications/:id/register`. Validates `applicantName`, `guardianData.name`, and `rulesSnapshot.requiredFields`. Transitions `DRAFT` -> `REGISTERED`, sets `reference` & `registeredAt`.
  - **Delete draft** (`Trash2`, shown when `DRAFT`): `window.confirm` -> `DELETE /api/applications/:id` -> deletes `Application`.
  - **Resubmit corrected application** (`Send`, shown when `RETURNED`): `POST /api/applications/:id/resubmit`. Validates `requiredFields`. Transitions `RETURNED` -> `REGISTERED`.
  - **Review decision** (`BadgeCheck`, shown when `REGISTERED`): Opens `DecisionModal` (`APPROVED`, `RETURNED`, `REJECTED`, `remarks` min 2 chars) -> `POST /api/applications/:id/decision`. For `APPROVED`, validates exam score (if `entranceExamEnabled`), interview outcome (if `interviewRequired`), and all `documentTypes` have latest `reviewStatus === "APPROVED"`. Transitions `REGISTERED` -> target status and inserts `AdmissionDecision`.
  - **Documents, fees and confirmation** (`FileCheck2`, shown when `status !== "DRAFT"`): Opens `ApplicationOperationsModal`.

#### `AssessmentModal` (inside `applications`)
- **Class selector**: Loads `GET /api/assessments` + `admission-config`.
- **Entrance exam slot form** / **Edit slot**: `POST /api/exam-slots` or `PATCH /api/exam-slots/:id`. Requires `entranceExamEnabled` and `maximumScore === config.examMaximumScore`. Inserts/updates `EntranceExamSlot`.
- **Interview slot form** / **Edit or reschedule**: `POST /api/interview-slots` or `PATCH /api/interview-slots/:id`. Requires `interviewEnabled`. Inserts/updates `InterviewSlot`.
- **Save exam result form**: `POST /api/applications/:id/exam-results` (only `REGISTERED` applicants, `score <= slot.maximumScore`, slot not full). Upserts `ExamResult`.
- **Save interview outcome form**: `POST /api/applications/:id/interview-results` (only `REGISTERED` applicants, slot not full). Upserts `InterviewResult`.
- **Merit list actions**:
  - **"Waitlist if seats full"** (shown for `REGISTERED` or `APPROVED`): `POST /api/applications/:id/waitlist`. Checks exam/interview completion (if `REGISTERED`), `sectionId` set, and `occupied >= section.seatLimit`. Transitions to `WAITLISTED` and creates/updates `WaitlistEntry` (`resumeStatus` = prior status).
  - **"Release when seat opens"** (shown for `WAITLISTED`): `POST /api/applications/:id/waitlist/release`. Checks FIFO order in section, `occupied < section.seatLimit`, sets `releasedAt`, restores `Application.status` to `resumeStatus`.

#### `ApplicationOperationsModal` (inside `applications`)
- **On load**: `GET /api/applications/:id/records`.
- **Upload synthetic file** (hidden if `CONFIRMED`, `CANCELLED`, or `REJECTED`): `POST /api/applications/:id/documents` (`.pdf,.png,.jpg,.jpeg`, `< 3.5 MB`). Inserts or replaces `REJECTED` `ApplicationDocument` with `reviewStatus="PENDING"`.
- **Open file link**: `/api/documents/:id/file` (new tab).
- **Verify (`Check`) / Reject (`X`) document buttons** (hidden if `CONFIRMED`, `CANCELLED`, `REJECTED`): `PATCH /api/documents/:id/review`. Reject prompts for reason (`remarks` required). Updates `ApplicationDocument`.
- **Record DEMO fee form** (shown only if `status === "APPROVED"` and `fee.due > 0`): `POST /api/applications/:id/payments` with `requestKey`, `amount <= due`, `methodLabel`. Inserts `DemoPayment` (`POSTED`, `ADMISSION_FEE`) and `Receipt` (`DEMO-RCPT-YY-...`).
- **Receipt link** (`Printer` icon): Opens `/api/receipts/:id/print` in new tab.
- **Reverse payment button** (shown if `payment.status === "POSTED"` and `application.status !== "CANCELLED"`): `window.prompt` for reason -> `POST /api/payments/:id/reversal`. Inserts `PaymentReversal`, sets `DemoPayment.status="REVERSED"`.
- **Confirm admission section** (shown if `status === "APPROVED"`): Section dropdown + **"Confirm admission"** button -> `POST /api/applications/:id/confirm`. Checks `sectionId`, active section capacity (`occupied < seatLimit`), all `documentTypes` `APPROVED`, and `paid >= admissionFee`. Creates `Student` (`ADM-YY-...`), `StudentGuardian`, `Enrolment` (`isActive=true`), and sets `Application.status="CONFIRMED"`.
- **Cancel admission button** (shown if `status === "CONFIRMED"`): `window.prompt` for reason -> `POST /api/applications/:id/cancel`. Reverses all `POSTED` `DemoPayment`s, sets `Enrolment.isActive=false` + `cancelledAt` + `cancelReason`, `Student.isActive=false`, `Application.status="CANCELLED"`.

#### Section: `parent-access` (`ParentAccessPanel`)
- **Refresh button**: Calls `GET /api/parent-access` & `GET /api/parent-users`.
- **"Provision login"** (shown when guardian has 0 linked `parentUsers`): `POST /api/guardians/:id/portal-access` (`{mode:"create"}`) -> creates `PortalUser` (`PARENT_STUDENT`, `mustChangePassword=true`) + `ParentGuardianAccess`; shows `CredentialReveal`.
- **Link dropdown + "Link account"**: `POST /api/guardians/:id/portal-access` (`{mode:"link", parentUserId}`) -> inserts `ParentGuardianAccess`.
- **"Reset password"** (per linked `PortalUser`): `POST /api/parent-users/:id/reset-password` -> sets new temp password, `mustChangePassword=true`, increments `credentialVersion`; shows `CredentialReveal`.

### 4.11 `/parent` — `ParentPortal` (Parent / Student)
`Read from code`
- **Sign out**: `DELETE /api/auth/session` -> `/login`.
- **"Register another child" link**: Navigates to `/parent/register/:slug`.
- **Returned application correction form** (shown only when `application.status === "RETURNED"`):
  - Inputs: `Applicant name`, `Other required fields (JSON)` `<textarea>`.
  - **"Save corrections and resubmit" button**: Calls `PATCH /api/parent/applications/:id` then `POST /api/parent/applications/:id/resubmit`. Transitions `RETURNED` -> `REGISTERED`.
- **Required documents**:
  - **"View file" link**: `/api/parent/documents/:id/file` (new tab).
  - **File picker** (shown when `!["REJECTED","CONFIRMED","CANCELLED"].includes(status)` and `(!doc || doc.reviewStatus === "REJECTED")`): `POST /api/parent/applications/:id/documents` -> uploads/replaces `ApplicationDocument` (`PENDING`).
- **Receipts**: Displays read-only rows for form fee & admission fee receipts (no print link).

---

## 5. End-to-End Journeys (Step by Step)

1. **School Setup** `Read from code`
   - First-run `/login` creates `SUPER_ADMIN` (`POST /api/auth/setup`).
   - `SUPER_ADMIN` creates a school (`POST /api/schools`), receiving one-time `SCHOOL_ADMIN` credentials (`mustChangePassword: true`).
   - `SCHOOL_ADMIN` logs in (`/login`), sets a private password (`ForcePasswordChange` -> `PATCH /api/auth/password`), then in `/workspace` creates Academic Year (`POST /api/schools/:id/years`), Classes (`POST /api/schools/:id/classes`), Sections with `seatLimit` (`POST /api/classes/:id/sections`), and Admission Rules (`PUT /api/schools/:id/admission-config`).
2. **Enquiry & Follow-Up** `Verified in browser (public)` `Read from code (admin)`
   - Public visitor submits `/inquiry` (`POST /api/public/inquiries`) OR `SCHOOL_ADMIN` creates an enquiry in `/workspace` (`POST /api/enquiries`). Status starts at `NEW`.
   - `SCHOOL_ADMIN` schedules a follow-up (`POST /api/enquiries/:id/follow-ups`), updating status to `FOLLOW_UP_PENDING`, `INTERESTED`, or `NOT_INTERESTED` (recorded in `EnquiryStatusHistory`).
   - `NOT_INTERESTED` enquiries can be reopened to `INTERESTED` (`POST /api/enquiries/:id/reopen`).
   - `INTERESTED` enquiries can be converted to a `DRAFT` application (`POST /api/enquiries/:id/application`).
3. **Registration with Form Fee** `Verified in browser (form)` `Read from code (fee submission)`
   - Applicant opens `/register` -> `/apply/:slug` (or logged-in parent opens `/parent/register/:slug`), selects year & class, fills fields.
   - If `rules.formFee > 0`, browser prompts `window.confirm` for DEMO form fee.
   - `POST /api/public/schools/:slug/applications` creates `Application` (`REGISTERED`, `PS-YY-...`), `Guardian`, `ApplicationGuardian`, `PortalUser` (`PARENT_STUDENT`), `ParentGuardianAccess`, `DemoPayment` (`APPLICATION_FORM_FEE`), and `Receipt` (`FORM-YY-...`), returning one-time parent credentials.
4. **Login** `Verified in browser (form)` `Read from code (session)`
   - User submits `/login` (`POST /api/auth/login`). Throttled after 5 failures for 15 minutes (`LoginThrottle`). Session cookie `powerstudent.session` is issued. If `mustChangePassword` is true, `ForcePasswordChange` is shown before any workspace/portal.
5. **Document Upload** `Read from code`
   - Either `PARENT_STUDENT` (in `/parent` via `POST /api/parent/applications/:id/documents`) or `SCHOOL_ADMIN` (in `ApplicationOperationsModal` via `POST /api/applications/:id/documents`) uploads a `.pdf`/`.png`/`.jpg`/`.jpeg` under 3.5 MB. Saved to `server/uploads/demo/` with `ApplicationDocument.reviewStatus = "PENDING"`.
6. **Document Rejection & Re-upload** `Read from code`
   - `SCHOOL_ADMIN` clicks Reject (`X`) in `ApplicationOperationsModal`, entering mandatory `remarks` (`PATCH /api/documents/:id/review` -> `REJECTED`).
   - Parent (or Admin) sees the rejection remark and uploads a replacement file to the same endpoint, which overwrites the `ApplicationDocument` row (`reviewStatus = "PENDING"`, `remarks = null`) and deletes the old file from disk.
7. **Correction & Resubmission** `Read from code`
   - Principal/Admin saves decision `RETURNED` with remarks (`POST /api/applications/:id/decision`).
   - Parent in `/parent` edits `applicantName` / `customFieldValues` (`PATCH /api/parent/applications/:id`) and clicks "Save corrections and resubmit" (`POST /api/parent/applications/:id/resubmit`), OR `SCHOOL_ADMIN` edits the draft (`PATCH /api/applications/:id`) and clicks Resubmit (`POST /api/applications/:id/resubmit`). Status returns to `REGISTERED`.
8. **Exam & Interview** `Read from code`
   - `SCHOOL_ADMIN` opens `AssessmentModal`, creates `EntranceExamSlot` (`POST /api/exam-slots`) and/or `InterviewSlot` (`POST /api/interview-slots`), then assigns `REGISTERED` applicants and records scores (`POST /api/applications/:id/exam-results`) or outcomes (`POST /api/applications/:id/interview-results`). Merit list ranks applicants by latest exam score.
9. **Waiting List** `Read from code`
   - When a section is full (`occupied >= seatLimit`), `SCHOOL_ADMIN` clicks "Waitlist if seats full" (`POST /api/applications/:id/waitlist`). Application moves from `REGISTERED` or `APPROVED` to `WAITLISTED`, storing `resumeStatus` and `position` in `WaitlistEntry`.
   - When a seat opens (`occupied < seatLimit`), `SCHOOL_ADMIN` clicks "Release when seat opens" (`POST /api/applications/:id/waitlist/release`) in strict FIFO `position` order, restoring `status` to `resumeStatus`.
10. **Approval** `Read from code`
    - `SCHOOL_ADMIN` opens `DecisionModal` on a `REGISTERED` application and submits `APPROVED` with remarks (`POST /api/applications/:id/decision`). Server verifies required exam score, required interview outcome, and all `documentTypes` have `reviewStatus === "APPROVED"`.
11. **Admission Fee** `Read from code`
    - On an `APPROVED` application, `SCHOOL_ADMIN` opens `ApplicationOperationsModal` and records one or more partial/full DEMO payments (`POST /api/applications/:id/payments`, capped at `due`). Each creates a `DemoPayment` (`POSTED`, `ADMISSION_FEE`) and `Receipt` (`DEMO-RCPT-YY-...`), printable via `/api/receipts/:id/print`. Payments can be reversed before cancellation (`POST /api/payments/:id/reversal`).
12. **Confirmation** `Read from code`
    - On an `APPROVED` application with all required documents `APPROVED`, `paid >= admissionFee`, and an active section with `occupied < seatLimit`, `SCHOOL_ADMIN` clicks "Confirm admission" (`POST /api/applications/:id/confirm`). Creates `Student` (`ADM-YY-...`), `StudentGuardian`, `Enrolment` (`isActive: true`), and sets `Application.status = "CONFIRMED"`. Idempotent on retry.
13. **Cancellation** `Read from code`
    - On a `CONFIRMED` application, `SCHOOL_ADMIN` clicks "Cancel admission" and enters a reason (`POST /api/applications/:id/cancel`). Reverses all `POSTED` `DemoPayment`s, deactivates `Enrolment` (with `cancelledAt` & `cancelReason`) and `Student`, frees the section seat, and sets `Application.status = "CANCELLED"`.
14. **Password Reset** `Read from code`
    - `SUPER_ADMIN` resets a `SCHOOL_ADMIN` password via `POST /api/schools/:schoolId/admin-account/reset-password`.
    - `SCHOOL_ADMIN` resets a `PARENT_STUDENT` password via `POST /api/parent-users/:id/reset-password`.
    - Both issue a one-time temporary password, set `mustChangePassword = true`, and increment `credentialVersion` (invalidating active sessions).
    - **Not found**: Self-service "Forgot password" or `SUPER_ADMIN` password reset UI.

---

## 6. All Statuses & Allowed Transitions

`Read from code`

### Application Status (`server/src/domain/statusFlow.js`)
```mermaid
stateDiagram-v2
    [*] --> DRAFT: Staff draft / Enquiry convert
    [*] --> REGISTERED: Public or Parent registration
    DRAFT --> REGISTERED: Register (POST /register)
    REGISTERED --> APPROVED: Principal decision (APPROVED)
    REGISTERED --> RETURNED: Principal decision (RETURNED)
    REGISTERED --> REJECTED: Principal decision (REJECTED)
    REGISTERED --> WAITLISTED: Waitlist (seats full)
    RETURNED --> REGISTERED: Resubmit after correction
    APPROVED --> WAITLISTED: Waitlist (seats full)
    APPROVED --> CONFIRMED: Confirm admission
    WAITLISTED --> REGISTERED: Waitlist release (resumeStatus=REGISTERED)
    WAITLISTED --> APPROVED: Waitlist release (resumeStatus=APPROVED)
    CONFIRMED --> CANCELLED: Cancel admission
    REJECTED --> [*]
    CANCELLED --> [*]
```

### Other Status Enums
- **EnquiryStatus**: `NEW` -> `FOLLOW_UP_PENDING` / `INTERESTED` / `NOT_INTERESTED`; `NOT_INTERESTED` -> `INTERESTED` (via `/reopen`).
- **ApplicationDocument.reviewStatus**: `PENDING` -> `APPROVED` | `REJECTED`; `REJECTED` -> `PENDING` (on re-upload).
- **DemoPayment.status**: `POSTED` -> `REVERSED`.
- **SnapshotStatus**: `PREPARING`, `READY`, `FAILED` (present in `schema.prisma`, unused).

---

## 7. Security & Access Control

`Read from code`
- **Session & Credential Validation** (`server/src/app.js`):
  - Uses `express-session` with HTTP-only `Lax` cookie (`powerstudent.session`, 8-hour maxAge).
  - `/api` middleware (excluding `/api/auth/*`, `/api/public/*`, `/api/health`) loads `PortalUser` from MySQL on every request and verifies `user.isActive` and `user.credentialVersion === req.session.credentialVersion`.
  - **Minor gap**: `PATCH /api/auth/password` and `DELETE /api/auth/session` only check `req.session.portalUserId` without re-checking `isActive` or `credentialVersion`.
- **Brute-Force Protection**: `POST /api/auth/login` tracks failures in `LoginThrottle` by SHA-256 hash of `user:<username>` and `ip:<ip>` (5 attempts per 15-minute window -> 15-minute `429` block).
- **Role Checks (`roleAllowed` in `server/src/app.js`)**:
  - `SUPER_ADMIN`: Restricted to `GET /schools`, `POST /schools`, `PATCH /schools/:id`, and `/schools/:schoolId/admin-account(/reset-password)?`.
  - `SCHOOL_ADMIN`: Restricted to non-`/parent/` routes, excluding `/schools` and `/schools/:schoolId/admin-account*`.
  - `PARENT_STUDENT`: Restricted strictly to `/parent/*` routes.
- **School & Resource Ownership (`SCHOOL_ADMIN`)**:
  - Middleware rejects (`403`) if `req.params.schoolId`, path `/schools/:id`, `req.query.schoolId`, or `req.body.schoolId` differs from `req.auth.schoolId`.
  - `verifySchoolResource()` extracts the resource ID from `/years/:id`, `/classes/:id`, `/sections/:id`, `/enquiries/:id`, `/follow-ups/:id`, `/applications/:id`, `/documents/:id`, `/payments/:id`, `/receipts/:id`, `/exam-slots/:id`, `/interview-slots/:id`, `/guardians/:id`, `/parent-users/:id`, and `/schools/:id`, queries MySQL for its `schoolId`, and returns `404` if missing or mismatched.
- **Parent Ownership (`PARENT_STUDENT`)**:
  - Every `/api/parent/*` route scopes queries with `parentOwnedApplicationWhere(req.auth)` (`schoolId: user.schoolId` AND `guardians.some.guardian.portalUsers.some.parentUserId === user.id`).
  - `GET /api/parent/documents/:id/file` also verifies the document's `filePath` resolves inside `uploads/demo/` and belongs to a parent-owned application.

---

## 8. Problems, Gaps & Differences from `PowerStudent_Proposal_V2_1.md`

### Broken Flows & Bugs
1. **Broken "Add school" button for `SCHOOL_ADMIN`** (`Read from code`): In `Workspace` (`App.jsx`), `SCHOOL_ADMIN` is shown `"Add school"` / `"Create first school"`, which calls `POST /api/schools`, but `roleAllowed` blocks `SCHOOL_ADMIN` on `/schools` with `403 Forbidden`.
2. **Broken Dashboard "Parent" view tab for `SCHOOL_ADMIN`** (`Read from code`): Selecting the `Parent` tab in `StageTwo.jsx` calls `GET /api/parent/guardians`, which `roleAllowed` blocks for `SCHOOL_ADMIN` with `403 Forbidden`.
3. **Missing Section assignment UI before Confirmation/Waitlist** (`Read from code`): `ApplicationModal` (staff draft create/edit) has no `sectionId` field. Unless a public applicant chose a `Section preference`, `application.sectionId` is `null`, causing `"Waitlist if seats full"` in `AssessmentModal` to fail with `"Choose a section before checking its seat limit."`
4. **Parent Portal cannot print/view DEMO receipts** (`Read from code`): `ParentPortal` displays receipt numbers as plain text with no print link, and `roleAllowed` blocks `PARENT_STUDENT` from `GET /api/receipts/:id/print` (`403`).
5. **Hardcoded Setup Checklist milestone** (`Read from code`): In `App.jsx`, `"Configure admission rules"` has `done={false}` hardcoded, so the checklist never reaches 4 of 4 (max 75%), and the counter formula `[1, ...]` starts at 1 once any school exists.
6. **Parent Portal `RETURNED` editor uses raw JSON** (`Read from code`): `ParentPortal` renders `Other required fields (JSON)` as a raw `<textarea>` requiring manual JSON editing.
7. **Mislabelled header on `Parent accounts` tab** (`Read from code`): In `App.jsx`, selecting `parent-access` falls through to `"Admission management"` in the breadcrumb and `"Application review"` in the `h1`.
8. **`/register` route triggers auth-check loader** (`Read from code`): `App.jsx` `load()` skips auth check for `/`, `/about`, `/inquiry`, `/apply/`, but forgot `/register`, causing a workspace loading/error flash if the API is unreachable.
9. **Garbled separator characters in UI strings** (`Read from code`): Literal `?` / `` appears in `Enquiries` status history, `FollowUpModal` history, and `Loading saved settings` in `App.jsx` / `StageTwo.jsx`.

### Missing Features & Unprotected/Unused Pieces
10. **No `SuperAdminPanel` school edit UI**: `PATCH /api/schools/:id` exists and is allowed for `SUPER_ADMIN`, but has no UI in `SuperAdminPanel`.
11. **No self-service password reset / forgot password**: Only admin-triggered resets exist; `SUPER_ADMIN` password cannot be reset in UI.
12. **No Snapshot & Restore**: `Snapshot` model exists in `schema.prisma`, but no API routes or UI exist.
13. **Parent Portal hides Exam/Interview & Waitlist info**: `GET /api/parent/applications` does not return `examResults`, `interviewResults`, `waitlistEntry`, or `student` admission number.
14. **Form fee receipt can be reversed by staff**: `ApplicationOperationsModal` shows a `Reverse` button on `APPLICATION_FORM_FEE` payments too, not just `ADMISSION_FEE`.

### Differences from `PowerStudent_Proposal_V2_1.md`
*(Note: Three-role login architecture and the registration form fee were intentionally added after the proposal.)*
- **Three-role authentication vs. single presenter login**: Proposal V2.0 specified one presenter login with a role-switcher. Current code implements `SUPER_ADMIN`, `SCHOOL_ADMIN`, and `PARENT_STUDENT` accounts with login throttling, `mustChangePassword`, and `credentialVersion` (while still keeping the 4-tab view switcher on `SCHOOL_ADMIN`'s Dashboard).
- **Registration Form Fee added**: `AdmissionConfig.formFee`, `APPLICATION_FORM_FEE` payments, and `FORM-YY-...` receipts were added after the proposal.
- **Expanded Public Website & Inquiry Sheet**: Added `/`, `/about`, `/inquiry` (with `Enquiry.details` JSON, `EnquiryStatus`, `EnquiryStatusHistory`), and `/register` school picker beyond the proposal's `/apply/:slug` form.
- **Unimplemented Proposal V2.0 items**:
  - Snapshot & Restore with linked demo files (`Not found`).
  - Dashboard preview tabs for `Teacher`, `Student`, `Staff`, and `Super Admin` (`Not found`).
  - Accountant receipt search by reference, date, or applicant (`Not found`; receipts are only opened from individual applications).
  - Print/preview of outbound messages (`Not found`).
