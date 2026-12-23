# PowerStudent School ERP — Step-Wise Presentation Deck

> Slide-by-slide demonstration guide covering the complete School ERP Admissions flow across Public, Super Admin, School Admin, and Student/Parent views.

---

## Slide 1: Overview & Roles
- **Purpose**: End-to-end school admissions management demo backed by MySQL + Prisma + Express + React.
- **Roles**:
  1. **Public Visitor**: Views Home/About, submits Inquiries (`/inquiry`), registers online (`/register` → `/apply/:slug`).
  2. **Super Admin**: Global setup — creates schools and provisions/resets School Admin logins.
  3. **School Admin**: School-scoped setup, enquiry follow-ups, document verification, fee collection, approvals, confirmations, and printable forms.
  4. **Student / Parent**: Direct portal access after registration, document upload/re-upload, full application form view, and receipt printing.

---

## Slide 2: Step 1 — Super Admin & School Provisioning
1. Open `/login` on an empty database → **Set up your presenter login** (`SUPER_ADMIN`).
2. Create a school (e.g., *Oakridge Demo*, slug `oakridge-demo`).
3. A `SCHOOL_ADMIN` login is provisioned automatically with `mustChangePassword = true`.
4. Sign out and log in as the School Admin → set a private password.

---

## Slide 3: Step 2 — School Setup & Admission Rules
1. **School setup → Academic structure**:
   - Create an **Academic Year** (with modern large date pickers) and mark it **Active**.
   - Create **Classes** and **Sections** with seat limits.
2. **School setup → Admission settings**:
   - Select Year + Class.
   - Configure **Required application fields** (e.g., `Previous school`), **Entrance exam / Interview** toggles, **Registration form fee**, and **Admission fee**.
   - Setup checklist updates to **4 of 4 setup milestones**.

---

## Slide 4: Step 3 — Public Inquiry & Follow-Up
1. Family visits `/inquiry` and completes the Admission Information Sheet (10-digit phone validation, child & parent details, typed signature).
2. Receives an Inquiry Number (`INQ-...`).
3. **School Admin → Enquiries**:
   - Click **View form** (`VIEW ENQUIRY FORM` column) to open the full printable Enquiry Form in a new tab (Aadhaar excluded).
   - Schedule a **Follow-up** with status: `Follow-up pending`, `Interested`, or `Not interested`.
   - Reopen `Not interested` enquiries with a note if the family returns.
   - Convert `Interested` enquiries into an application draft.

---

## Slide 5: Step 4 — Online Registration & Direct Student View
1. Family visits `/register` → selects school → `/apply/:slug`.
2. Selects Academic Year, Class, and optional Section preference; enters applicant details, 10-digit phone, and valid email.
3. If `formFee > 0`, confirms the **non-refundable DEMO form fee**.
4. On submission:
   - Application is `REGISTERED` (`PS-YY-...`).
   - Browser session is authenticated automatically (no student username/password is displayed).
   - Confirmation screen shows the **full submitted application details**, DEMO form-fee receipt, **Print application form**, and **Open Student Portal & Documents →**.

---

## Slide 6: Step 5 — Student Portal & Document Upload
1. In `/parent`, the top **navigation bar** provides: **Applications**, **Application Form**, and **Register Child**.
2. **Documents** section lists:
   - `Student Aadhaar card (Optional)` — PDF/JPG/PNG
   - `Student photo (Required)` — JPG/PNG only
   - `Father photo (Required)` — JPG/PNG only
   - `Mother photo (Required)` — JPG/PNG only
   - `Birth certificate (Required)` — PDF/JPG/PNG
3. Student uploads files → status becomes **Under review**.
4. Clicking **Application Form** in the navbar shows the full submitted form with photo and **Print application form** button.

---

## Slide 7: Step 6 — Document Verification & Fee Collection
1. **School Admin → Applications**:
   - Click **View form** (`VIEW APPLICATION FORM` column) to print the full application (Aadhaar excluded; photo shows verification badge or placeholder).
   - Open **Documents, fees and confirmation**:
     - Click **Verify** or **Reject** (reason required) on each document.
     - Rejected documents trigger an alert in the Student Portal with the reason; student re-uploads only that document.
2. **Document-before-Fee Gate**:
   - Admission fee payment unlocks **only after all required documents are uploaded** (`PENDING` or `APPROVED`).
   - Record partial or full DEMO admission fee → generates numbered `DEMO-RCPT-...` receipt.
   - Form fee is marked **Non-refundable** and cannot be reversed.

---

## Slide 8: Step 7 — Assessments, Waitlist, Approval, Confirmation & Cancellation
1. **Exams & Waiting List**: Create exam/interview slots, record scores/outcomes, view merit list, and waitlist/release when section seats are full.
2. **Principal Decision**: Approve, Return for correction, or Reject (`REGISTERED` applications). Approval requires all required documents to be **Verified** (optional Aadhaar does not block).
3. **Confirm Admission**: Verifies approved documents, full admission fee paid, and available section seat → creates `Student` (`ADM-...`) and active `Enrolment`.
4. **Cancel Admission**: Requires a reason → releases section seat, deactivates `Student`/`Enrolment`, and reverses posted `ADMISSION_FEE` payments (retaining original receipts and non-refundable form fee).
