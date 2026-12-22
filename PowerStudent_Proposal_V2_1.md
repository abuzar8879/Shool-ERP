FRUGAL SOLUTIONS

MANAGEMENT APPROVAL PROPOSAL




PowerStudent
School ERP
Interactive Sales Demo
Let school leaders change an admission rule, register a fictional applicant
and see the results immediately. Each change is saved in MySQL.



   IMMEDIATE DEMO BUILD


   Dashboard + Admission Management
   All remaining modules are documented in the full demo roadmap and are subject to subsequent
   approval.




VERSION 2.0                                                                   22 DECEMBER 2026

Proposal only | No production commitments | Demo data only




Prepared for management review and approval
01 / EXECUTIVE PROPOSAL



Decision for management
Approve a sales demo covering Dashboard and Admission Management. The remaining 13 modules
form a roadmap for later decisions.



  Area                      Proposed approach


  Sales objective           Let a principal suggest a change during the meeting. The presenter can make
                            it, refresh the browser and show its effect on the application, receipt and
                            dashboard.

  Change in V2.0            Staff can create, read, update and delete eligible records (CRUD). MySQL
                            supplies all business data. Forms, lists and totals work even when the
                            database starts empty.

  Initial deliverable       Four dashboard views, the 13 admissions functions, two configurable fictional
                            schools and the shared settings needed to demonstrate them.

  Limits                    Use fictional people and documents. Record demo fees without moving
                            money. Preview messages without sending them. Keep unavailable features
                            clearly labelled.

  Approval boundary         This decision covers a guided presentation. Any expansion, live deployment or
                            use of real school data requires its own scope and approval.


  A REQUEST A PRINCIPAL MIGHT MAKE

  “Can you change the Class 6 admission fee and make the interview optional?” Edit the settings, start a
  new application and show the revised fee and shorter workflow. Previously issued receipts retain their
  original amounts.


How management can judge the result
Ask a colleague to complete an unscripted admission using invented details. They should be able to reopen
it after a refresh, correct a mistake and trace the dashboard count to the same applicant without developer
assistance.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                              V2.0 / DEMO PROPOSAL • 02
DOCUMENT GUIDE



Contents
Review the scope and technical approach first, then use the module directory to assess the complete
demonstration vision.



  Section                                                                                            Page


  Executive proposal                                                                                 02

  Demo architecture                                                                                  04

  Roles and configuration                                                                            05

  Demo data and API design                                                                           06


MODULE DIRECTORY

 01   Dashboard                                      07      02   Admission Management                      08-09


 03   Student Management                             10      04   Attendance Management                       11


 05   Academic Management                            12      06   Timetable Management                        13


 07   Examination and Results                        14      08   Fees and Finance                            15


 09   Communication                                  16      10   Parent and Student Portal                   17


 11   Staff and HRMS                                 18      12   Library Management                          19


 13   Transport Management                           20      14   Inventory Management                        21


 15   Reports and Analytics                          22



  Delivery and review                                                                                Page


  Phased demo implementation                                                                         23

  Demo quality standard                                                                              24

  Management approval                                                                                25


Highlighted modules are the initial build; all other modules are proposed extensions.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                     V2.0 / DEMO PROPOSAL • 03
02 / TECHNICAL APPROACH



Demo architecture
React displays saved records. Node.js validates each change and writes it to a single MySQL demo
database.



  Area                      Proposed approach


  Interface                 React with Vite, JavaScript and Tailwind CSS. Reuse forms, tables, filters and
                            confirmation dialogs. Use Recharts for database totals.

  API                       Node.js and Express handle queries, updates and simple status changes.
                            Return saved IDs and field errors. Show a success message only after a
                            successful write.

  Storage                   MySQL 8 with Prisma. Link data by school, academic year and record ID. Use
                            decimal amounts and unique application, admission and receipt numbers
                            within each school.

  Business data             Manage classes, fee amounts, settings and applicants through the interface.
                            No fixed business records, chart values or API responses in source code.

  Access                    Staff screens need a presenter login; the applicant form opens without it. Role
                            switching changes the view. Reset and snapshot controls are checked on the server
                            for the presenter only.

  Excluded services         Leave payment settlement, outbound messaging, device connections, tenant
                            provisioning and production permission management outside the demo.


  HOW ONE CHANGE REACHES THE DASHBOARD

  When an application is approved, the API saves its status. The interface reloads the filtered list and
  dashboard counts. If the save fails, retain the draft, display the error and leave totals unchanged.


Presentation environment
Run the interface, API and MySQL on a controlled demo machine. Prepare a private connection for the
phone walkthrough. Keep school credentials and production connections out of this environment.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                 V2.0 / DEMO PROPOSAL • 04
03 / PRESENTATION DESIGN



Roles and configuration
Switch between two fictional schools during the pitch. Their settings and application records come
from MySQL.



  Area                      Proposed approach


  School profile            Create or edit school name, logo, academic year, classes, sections and seat
                            limits. Archive unused choices and preserve links to existing admissions.

  Admission rules           Select required fields, document types, exam and interview steps, and class
                            fees. Apply the chosen rules to new applications. Retain the terms recorded
                            for existing applications.

  School Admin              Manage settings, enquiries, applications, vacancies and confirmed admissions.
                            Open filtered lists from the dashboard.

  Principal                 Review pending decisions, inspect a dossier and save an approval or a
                            rejection with remarks.

  Accountant                Open an approved applicant, record a demonstration payment and print the
                            saved receipt.

  Parent                    Use a phone to select a child linked through the guardian record on the
                            application. View application status, outstanding documents and admission fees.


  Additional views          Teacher, Student, Staff and Super Admin remain labelled previews. Hide
                            unavailable actions and figures.


  TWO-SCHOOL TEST

  In the first school, enable an interview and require a transfer certificate. In the second, disable the
  interview and change the fee. Switch back and verify that the first school retains its form, charges and
  applicant list.


Mobile coverage
Test the applicant-facing form and Parent dashboard on a phone. The presenter should be able to submit an
application on the phone and find it in the desktop review queue. The school switcher demonstrates
configuration within one shared demo environment.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                 V2.0 / DEMO PROPOSAL • 05
03 / DATA AND API DESIGN



What the demo saves
Each operation uses the selected school and academic year. The same saved records drive lists, totals,
charts and exports.



  Area                      Proposed approach


  Create                    Add enquiries, follow-ups and applications. Generate identifiers on the server.
                            When converting an enquiry, keep the link so a repeat click reopens the same
                            application.

  Read                      Search records by name or reference. Combine class, school, year and status
                            filters. Use the same conditions for totals and detail lists.

  Update                    Edit drafts, verify documents, save scores and change status. Check required
                            fields and allowed transitions before saving. Explain why a blocked action
                            cannot proceed.

  Delete or archive         Delete an unlinked draft after confirmation. Archive linked enquiries. Cancel
                            confirmed admissions with a reason and reverse posted demo payments while
                            retaining the original receipt.

  Confirm                   Check approval, applicable fees and vacancy. Save one student link,
                            enrolment and admission number together. A retry returns the existing
                            confirmation.

  Prepare and restore       Enter fictional examples through the interface and save a baseline snapshot.
                            Keep changes through refresh and restart. Restore only after presenter
                            confirmation, including linked demo files.


  STARTING WITH AN EMPTY DATABASE

  Show zero counts and an action to create the first school or enquiry. Display a dash for ratios without a
  denominator. A saved snapshot is optional and can be refreshed from any prepared demo session.


Example API operations
POST /api/enquiries creates a record. PATCH /api/applications/{id} saves an edit. DELETE
/api/enquiries/{id} removes an eligible draft. GET /api/dashboard reads current totals. The same operations
serve desktop and phone views.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                 V2.0 / DEMO PROPOSAL • 06
04 / MODULE 01 • INITIAL BUILD



Dashboard
Show how a decision changes the admission queue, class vacancies and fee totals. Every active figure
opens its underlying records.


PRIMARY VIEWERS

School Admin, Principal, Accountant and Parent

  Submodule / capability                Planned demo screens and interactions


  School Admin                          Show new enquiries, pending applications, confirmed admissions and
                                        vacancies by class. Select a year or class to update all panels.

  Principal                             Open the approval queue, inspect missing requirements and record a
                                        decision. Show pending, approved, rejected and waitlisted counts.

  Accountant                            Summarise admission fees charged, recorded and outstanding. Open a
                                        receipt by reference, date or applicant. Exclude reversed amounts from net
                                        collections.

  Parent on mobile                      Select a linked child. Show current application status, remaining
                                        documents, fees due and available DEMO receipts.

  Charts and filters                    Group enquiries and confirmations by month. Calculate vacancies from
                                        seat limits and active confirmed enrolments. Keep the selected filters when
                                        opening a list.

  Later functions                       Show Teacher, Student, Staff and Super Admin as planned views. Leave
                                        attendance, marks and payroll figures unavailable until their modules have
                                        records.



  WORKFLOW PREVIEW
  Choose school and year > open pending applications > save a decision > return to refreshed totals


PRESENTATION SCENARIO / ACCEPTANCE EXAMPLE
Start with three pending applications. Approve one, refresh and open the pending list. It must contain two records.
The approved applicant stays outside the confirmed total until admission is complete.

DEMO LIMITATIONS
Role switching is a presentation aid. The four views cover admissions and linked records only. The full Parent and
Student Portal remains in Module 10.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                       V2.0 / DEMO PROPOSAL • 07
04 / MODULE 02 • INITIAL BUILD



Admission Management
Capture a new enquiry at the school desk or submit the application from a phone. Both routes lead to
the same review queue.


PRIMARY VIEWERS

Counsellor, applicant, school admin, principal and accountant

  Submodule / capability              Planned demo screens and interactions


  01 Admission enquiry                Capture fictional applicant and guardian details, class and source. Search,
                                      edit or delete an unlinked draft. Warn when a similar enquiry exists.

  02 Enquiry follow-up                Add a due date, owner and notes. Reschedule a call or record its outcome.
                                      Filter by owner and outstanding date.

  03 Online admission                 Open the school-specific form on a phone. Submit a fictional application
                                      and display its reference on both the phone and the desktop queue.

  04 Application form                 Enter applicant, guardian, address and prior school details. Save and reopen
                                      a draft. Validate the fields required by the selected school.

  05 Registration                     Convert a completed draft into a registered application. Generate a unique
                                      reference, retain the enquiry link and show available seats.

  06 Document verification            Upload synthetic files and save their review status and remarks. Replace a
                                      rejected document and mark it for review again.

  07 Entrance examination             When enabled, create and edit slots, assign applicants and save scores
                                      within the configured maximum.

  08 Interview management             When required, schedule or reschedule a slot and save the outcome. Skip
                                      this step when the application rules allow it.



   LIVE CORRECTION TEST

   Reject a fictional document for a missing page. Replace it, save the verification and reopen the
   application. The revised status must appear under the same registration number.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                    V2.0 / DEMO PROPOSAL • 08
04 / MODULE 02 • INITIAL BUILD



Selection and confirmation
Track the decision, payment and seat allocation on one application.



  Submodule / capability            Planned demo screens and interactions


  09 Merit list                     Sort eligible applicants by saved score when an exam applies. Use a manual
                                    selection when no exam applies. Display ties for review.

  10 Waiting list                   Move eligible applicants to the waiting list when seats are full. Review the
                                    next applicant when a vacancy opens.

  11 Admission approval             Review documents and assessments. Approve, reject or return for
                                    correction, with remarks. Resubmit a returned application after corrections.
                                    One approval step; multiple levels are a later addition.


  12 Admission fee collection       Read the saved fee, record an offline demo amount and generate a
                                    numbered DEMO receipt. Reject duplicate submissions and excess
                                    amounts.


  13 Confirmation                   Confirm an approved applicant once the fee requirement is met and a seat
                                    remains. Create the student summary and admission number. Cancel with a
                                    reason to free the seat and reverse demo payments, keeping the original
                                    receipts.



  WORKFLOW PREVIEW
  Register > verify > complete required assessments > approve > record fee if due > confirm


PRESENTATION SCENARIO / ACCEPTANCE EXAMPLE

Approve an applicant with an INR 5,000 fee. Record INR 3,000 and show the remaining INR 2,000. Record the
balance, confirm and refresh. One seat is taken and both receipts remain visible.


DEMO LIMITATIONS
No funds move and no messages leave the demo. The student summary supports admission confirmation. Full
student lifecycle management is a later module.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                   V2.0 / DEMO PROPOSAL • 09
04 / MODULE 03 • PLANNED DEMO EXTENSION



Student Management
Demonstrate a single student profile with linked guardians, documents and academic-year history.


PRIMARY VIEWERS

School admin, class teacher, office staff and principal

  Submodule / capability               Planned demo screens and interactions


  Student Profile                      Searchable student directory. Detail tabs for basic information, photo
                                       placeholder, contacts, class, admission status and configurable fields.

  Parent Information                   View/add sample guardian relationships, contact preferences, multiple
                                       guardians and sibling links. All contacts are fictional placeholders.

  Academic History & Class and         Show enrolments per academic year. Assign or reassign class/section in the
  Section Allocation                   demo and preserve earlier year records.

  Student Documents & Student          Preview synthetic document checklist and sample ID card. Print/download
  ID Card                              clearly watermarked templates.

  Student Promotion & Student          Preview class-wise promotion eligibility, promote a selected sample
  Transfer                             student to the next year, and record a transfer without overwriting history.

  Student Withdrawal & Leaving         Record fictional withdrawal reason/date. Preview and generate a
  Certificate                          watermarked leaving certificate. Status becomes withdrawn.

  Alumni Management                    Filter graduated or departed sample students by batch and year. View
                                       history and summary.



  WORKFLOW PREVIEW
  Search student > view guardian and enrolment > update allocation > promote / transfer / withdraw >
  preview certificate


PRESENTATION SCENARIO / ACCEPTANCE EXAMPLE
Open a fictional student admitted through Module 02, inspect guardian links, promote from Class 5 to Class 6,
then switch back to the previous academic year to verify history.

DEMO LIMITATIONS
Future demo phase. No live student registry, real identity documents, authoritative certificates or production student
lifecycle processing.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                      V2.0 / DEMO PROPOSAL • 10
04 / MODULE 04 • PLANNED DEMO EXTENSION



Attendance Management
Illustrate accurate attendance entry, review, correction and communication workflows.


PRIMARY VIEWERS

Teachers, principal, school admin, staff and parents

  Submodule / capability              Planned demo screens and interactions


  Daily Attendance                    Select date/class/section, mark Present, Absent, Late or Half Day. Offer
                                      bulk marking, summary counts and a submit action.

  Period-wise & Subject-wise          Choose timetable period, subject and allocated teacher. Mark attendance
  Attendance                          against a fictional roster. Calculate attendance percentages.

  Biometric & RFID Attendance         Show sample device event logs and mapped attendance. Simulated device
                                      status and exceptions only.

  Staff Attendance                    Review staff check-in/out examples, status, late arrivals and attendance
                                      summaries.

  Leave Application                   Submit sample leave date range and reason. Review pending requests and
                                      approve/reject in the principal view.

  Attendance Correction               Demonstrate locked attendance after submission. Raise correction with
                                      notes and show approval/rejection history.

  Attendance Reports                  Filter by student, class, date/month and staff. Show monthly
                                      totals/percentages and export a DEMO report. Preview parent absentee
                                      alert.



  WORKFLOW PREVIEW
  Select roster > mark > submit / lock > request correction > approve > view report and alert preview


PRESENTATION SCENARIO / ACCEPTANCE EXAMPLE
Teacher marks a sample class, submits to lock it, requests a correction for an absent record and switches to
principal to approve. The monthly summary changes using demo data.

DEMO LIMITATIONS
Future demo phase. No hardware or live biometric/RFID data. No automatic absentee SMS, email or WhatsApp. Rules
are sample configurations.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                   V2.0 / DEMO PROPOSAL • 11
04 / MODULE 05 • PLANNED DEMO EXTENSION



Academic Management
Show how the school organizes curriculum, teacher allocation, academic planning and learning tasks.


PRIMARY VIEWERS

School admin, academic coordinator, principal, teachers and students

  Submodule / capability               Planned demo screens and interactions


  Academic Year                        Select an illustrative annual calendar, active year, curriculum/board and
                                       term setup. Changes stay within the sandbox.

  Class Management & Section           List grades, sections and capacities. Create/edit examples and show class
  Management                           distribution.

  Subject Management & Subject         Create sample subjects, group by board and class, map teachers to
  Allocation                           class-subject combinations.

  Lesson Planning & Teacher            Create lesson plan with date, topic, objectives and resources. Submit for
  Diary                                example approval. Show teacher diary entries.

  Homework                             Draft and publish sample homework to a class with due date and
                                       instructions. Show corresponding student portal preview.

  Assignments                          Set sample assignments, review synthetic submissions and record
                                       evaluation/feedback. Track pending work.

  Academic Calendar & Syllabus         Monthly events/holidays, term milestones, chapter-wise syllabus progress,
  Tracking                             completion percentage and pending topics.



  WORKFLOW PREVIEW
  Configure classes and subjects > allocate teacher > plan lesson > publish homework > review progress


PRESENTATION SCENARIO / ACCEPTANCE EXAMPLE
Select Class 8 Science, assign a teacher, create a lesson plan, publish sample homework and view its appearance in
the student portal.

DEMO LIMITATIONS
Future demo phase. No real instructional content repository, live student uploads or automated curriculum sync.
Illustrative board and syllabus selections.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                     V2.0 / DEMO PROPOSAL • 12
04 / MODULE 06 • PLANNED DEMO EXTENSION



Timetable Management
Demonstrate schedule creation, resource allocation and conflict-aware updates.


PRIMARY VIEWERS

Academic coordinator, school admin, teachers and principal

  Submodule / capability               Planned demo screens and interactions


  Period Configuration &               Set demo period times, breaks, week pattern and holiday exceptions. Show
  Working Days                         schedule grid.

  Teacher Allocation                   Show teachers, allocated subjects, availability and weekly workload totals.

  Class Timetable & Teacher            View by class/section and by teacher. Add/edit sample period slots.
  Timetable                            Highlight overlapping teacher/class assignments.

  Room Allocation & Laboratory         Select rooms or labs, show availability and overlap warnings, view lab
  Timetable                            schedule separately.

  Substitution                         Choose an absent teacher, filter sample available substitutes, assign
                                       replacement and show substituted period.

  Timetable Publishing                 Preview draft, publish demo timetable, show sample revision history and
                                       generate watermarked PDF. Display in teacher/student portals.



  WORKFLOW PREVIEW
  Configure period > allocate teacher and room > check conflicts > publish > substitute as needed


PRESENTATION SCENARIO / ACCEPTANCE EXAMPLE
Create a period that overlaps with a teacher's existing sample class, display a conflict warning, resolve by moving
it, then preview the published timetable.

DEMO LIMITATIONS
Future demo phase. Simple deterministic conflict examples only. No production scheduling optimizer, live calendar
sync or external notifications.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                     V2.0 / DEMO PROPOSAL • 13
04 / MODULE 07 • PLANNED DEMO EXTENSION



Examination and Results
Show a controlled assessment workflow from exam configuration to approved and published results.


PRIMARY VIEWERS

Examination coordinator, teachers, principal, students and parents

  Submodule / capability               Planned demo screens and interactions


  Examination Configuration &          Define sample exam type, dates, classes, subjects, maximum/passing marks
  Examination Schedule                 and schedule. Show term/unit-test examples.

  Subject-wise Marks Entry             Select class and subject. Enter sample marks against roster, validate
                                       maximum and absent status. Submit for review.

  Internal, Practical, Oral &          Separate score components with illustrative weights. Enter marks and
  Project Assessment                   feedback, preview combined total.

  Grade Configuration                  Show editable sample grade ranges, pass criteria and
                                       scholastic/co-scholastic categories. Calculate using selected example rules.

  Result Processing                    Calculate demo totals, percentage and grades. Review incomplete entries,
                                       mark verification and approval before publishing.

  Progress Card                        Preview student progress card with subject scores, grades, attendance,
                                       remarks and sample template selection. Download watermarked PDF.

  Result Analysis                      Charts by class, subject, grade distribution and performance trend. Drill
                                       down to fictional students and export a demo report.



  WORKFLOW PREVIEW
  Configure exam > schedule > enter marks > verify > calculate > approve and publish > progress card


PRESENTATION SCENARIO / ACCEPTANCE EXAMPLE
Enter sample marks for a class, correct an out-of-range value, process results, approve as principal and open the
student portal progress card.

DEMO LIMITATIONS
Future demo phase. No official examination processing, authenticated publishing or board certification. Example
grading/weighting is configurable within the demonstration.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                     V2.0 / DEMO PROPOSAL • 14
04 / MODULE 08 • PLANNED DEMO EXTENSION



Fees and Finance
Demonstrate transparent fee setup, collection, outstanding balances and reporting.


PRIMARY VIEWERS

Accountant, school admin, principal and parents

  Submodule / capability               Planned demo screens and interactions


  Fee Structure & Fee Category         List tuition/admission/transport and other illustrative heads. Configure
                                       class-wise, year-wise and instalment-based plans.

  Student Fee Allocation               Assign sample fee structure or individual override. Show instalments, due
                                       dates, balance and late-fee rules.

  Fee Collection & Online              Select fictional student. Allocate demo cash/cheque/online payment to
  Payment                              dues. Simulate success, pending or failure without gateway calls.

  Payment Reconciliation               Compare synthetic payment reference against receipt list. Flag matched,
                                       unmatched and pending examples.

  Fee Concession, Scholarship &        Preview scholarship/concession amount, request approval, and show
  Late Fee                             illustrative late-fee calculation.

  Fee Refund & Fee Receipt             Create simulated refund/adjustment with approval and linked receipt.
                                       Print watermarked sample receipt. Show transaction history.

  Fee Defaulters & Financial           Filter overdue instalments, preview reminder, view daily/monthly
  Reports                              collection, dues, payment breakdown and exports.



  WORKFLOW PREVIEW
  Configure fee plan > allocate > record collection > receipt > reconcile > dues / refund report


PRESENTATION SCENARIO / ACCEPTANCE EXAMPLE
Open a sample student's ledger, allocate INR 10,000, record a demo payment of INR 6,000, show INR 4,000
outstanding, and download a DEMO receipt.

DEMO LIMITATIONS
Future demo phase. Admission-fee preview is in first release. Full finance comes later. No real money, gateway,
accounting ledger, settlement, tax or statutory reports.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                      V2.0 / DEMO PROPOSAL • 15
04 / MODULE 09 • PLANNED DEMO EXTENSION



Communication
Show centralized communication with targeted recipients, message previews and activity history.


PRIMARY VIEWERS

School admin, principal, teachers, staff and parents

  Submodule / capability              Planned demo screens and interactions


  Notice Board & Circular             Create sample notices, choose audience and date, preview publication and
  Management                          display them on selected portal dashboards.

  SMS                                 Compose an example short message. Choose class/individual groups,
                                      preview recipients and demo per-recipient delivery status.

  WhatsApp                            Preview a sample template with placeholder name/class variables and
                                      illustrative sent/delivered/failed statuses.

  Email                               Compose a fictional email subject/body with a synthetic attachment
                                      preview and demo delivery history.

  Parent, Student & Staff             Select audience by class, individual student/guardian, department or staff.
  Communication                       Filter recipient list. Preview bulk/individual messages.

  Notification Templates              Edit example admission confirmation, absence, fee reminder and result
                                      templates. Preview variable substitution and automatic notification
                                      triggers.

  Communication History               Filter sample log by channel, date, recipient and delivery status. Show
                                      queued, sent and failed demonstration states.



  WORKFLOW PREVIEW
  Create message > choose audience > preview > simulate send > review demo delivery history


PRESENTATION SCENARIO / ACCEPTANCE EXAMPLE
Publish an admission notice, preview the confirmation message to a fictional parent, and view the message in a
sample notification log.

DEMO LIMITATIONS
Future demo phase. No real SMS, WhatsApp or SMTP integration. No actual recipients, outbound messages or
delivery guarantees.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                    V2.0 / DEMO PROPOSAL • 16
04 / MODULE 10 • PLANNED DEMO EXTENSION



Parent and Student Portal
Present a convenient, child-focused self-service experience for families.


PRIMARY VIEWERS

Parents and students

  Submodule / capability               Planned demo screens and interactions


  Dashboard & Student Profile          Show own sample student overview, grade, section, profile and linked
                                       guardian. Parent can switch between fictional siblings.

  Attendance & Timetable               Monthly attendance view, attendance percentage, daily/weekly timetable
                                       and upcoming periods.

  Homework & Assignments               List upcoming and completed homework, assignment due dates, synthetic
                                       submission preview and teacher feedback.

  Examination Schedule &               View sample exam calendar, published result summaries, subject marks,
  Results                              grade trends and DEMO progress card.

  Fee Details & Online Payment         Show allocated fees, balance, instalment dates, payment history and
                                       simulated checkout with DEMO receipt.

  Leave Application                    Submit a demo leave request, view timeline and see school
                                       approval/rejection status.

  Circulars, Documents &               View notices, circulars and sample documents. Preview teacher/school
  Communication                        messages and example contact form.



  WORKFLOW PREVIEW
  Switch to parent > select child > review attendance/homework > fee details > results > leave request


PRESENTATION SCENARIO / ACCEPTANCE EXAMPLE
After a demo admission is confirmed, switch to a parent portal, open the linked child profile, view attendance and
sample fee dues, then submit a fictional leave request.

DEMO LIMITATIONS
Future demo phase. No real authentication, student or guardian access, payments or messaging. All identity switching
is a demo feature.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                    V2.0 / DEMO PROPOSAL • 17
04 / MODULE 11 • PLANNED DEMO EXTENSION



Staff and HRMS
Illustrate staff records, attendance, leave and payroll administration in a unified workspace.


PRIMARY VIEWERS

HR staff, school admin, principal and employees

  Submodule / capability               Planned demo screens and interactions


  Staff Information & Staff            Directory with teaching/non-teaching roles, departments, designation,
  Documents                            employment status and fictional document checklist.

  Staff Attendance                     Daily/weekly example check-in/out and attendance status, late marks and
                                       summary. View by department.

  Leave Management                     Sample leave balance, request dates and reason, multi-stage approval
                                       history and calendar overview.

  Salary Structure                     Show illustrative base pay, allowances and deductions. Preview sample
                                       employee salary composition.

  Payroll Management & Salary          Choose period, preview calculated sample gross/deductions/net amounts,
  Slips                                approve demo run and generate watermarked salary slip.

  Staff Recruitment                    Sample vacancies, candidate list, interview stage, offer status and
                                       onboarding checklist.

  Staff Appraisal & Staff Exit         View sample performance review and goals. Record simulated
                                       resignation/exit with clearance checklist, preserving history.



  WORKFLOW PREVIEW
  Staff profile > attendance / leave > salary setup > demo payroll > salary slip > appraisal / exit


PRESENTATION SCENARIO / ACCEPTANCE EXAMPLE
Open a fictional teacher, approve a leave request and preview a monthly salary slip using demo salary
components and attendance figures.

DEMO LIMITATIONS
Future demo phase. No bank payments, payroll tax filings, real employment records, identity documents or statutory
payroll calculations.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                      V2.0 / DEMO PROPOSAL • 18
04 / MODULE 12 • PLANNED DEMO EXTENSION



Library Management
Show the book lifecycle, circulation and student borrowing history.


PRIMARY VIEWERS

Librarian, school admin, teachers and students

  Submodule / capability               Planned demo screens and interactions


  Book Master & Book                   Search catalog by title, accession number, subject/category and availability.
  Categories                           Use illustrative covers and fictional inventory.

  Author & Publisher                   Maintain sample author/publisher reference lists. Link to catalog records.
  Management

  Book Accession                       Preview addition of book copies with accession IDs, edition, condition and
                                       availability.

  Book Issue                           Choose student and available copy. Record demo issue, due date,
                                       borrowing limits and current loans.

  Book Return & Book Renewal           Return demo copy, show condition and due-date status. Renew eligible
                                       loans using example rules.

  Book Reservation                     Reserve unavailable book for sample student. View queue and reservation
                                       status.

  Fine Management & Stock              Calculate illustrative overdue fine, preview settlement, show issue/return
  Reports                              trends, unavailable/damaged stock and exports.



  WORKFLOW PREVIEW
  Add catalog copy > issue > renew / reserve > return > illustrative fine > stock report


PRESENTATION SCENARIO / ACCEPTANCE EXAMPLE
Search a sample book, issue one available copy to a student, show it as unavailable, return it and update
availability. Preview overdue fine for a separate loan.

DEMO LIMITATIONS
Future demo phase. No barcode hardware, RFID, real catalog subscriptions, external catalogue integration or real fine
collection.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                     V2.0 / DEMO PROPOSAL • 19
04 / MODULE 13 • PLANNED DEMO EXTENSION



Transport Management
Demonstrate route planning, vehicle allocation, student mapping and tracking visibility.


PRIMARY VIEWERS

Transport manager, school admin, accountant and parents

  Submodule / capability                Planned demo screens and interactions


  Vehicle Management                    Sample fleet list, vehicle capacity, route, status and fictional
                                        document/expiry reminders.

  Driver & Attendant                    View synthetic duty assignments, contact placeholders and staff
  Management                            availability.

  Route & Stop Management               Show illustrative routes/stops, stop order, planned pickup/drop times and
                                        capacity summary.

  Student Allocation                    Assign fictional students to route and stop. Show seat occupancy, capacity
                                        warning and route roster.

  Transport Fees                        Preview route/stop-wise fees, assign example charge to student and show
                                        transport fee summary.

  GPS Tracking                          Static or simulated map/route with clearly labelled demo position and
                                        timestamp. Demonstrate parent tracking preview.

  Vehicle Maintenance &                 Log sample service due dates, repair/status history and route/staff/student
  Transport Reports                     occupancy reports.



  WORKFLOW PREVIEW
  Create route and stops > assign vehicle and staff > allocate students > tracking preview > report


PRESENTATION SCENARIO / ACCEPTANCE EXAMPLE
Select a sample bus route, assign a fictional student to a stop, show available seats and preview the route map and
transport fee.

DEMO LIMITATIONS
Future demo phase. No live GPS, real locations of children, tracking hardware, route optimizer or real transport fee
collection.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                         V2.0 / DEMO PROPOSAL • 20
04 / MODULE 14 • PLANNED DEMO EXTENSION



Inventory Management
Illustrate how purchase requests, stock and school assets can be monitored and controlled.


PRIMARY VIEWERS

Storekeeper, school admin, department heads and accountant

  Submodule / capability               Planned demo screens and interactions


  Item Master & Item Categories        Create sample catalog of stationery, lab equipment and supplies. Filter by
                                       category, quantity and reorder level.

  Vendor Management                    View fictional suppliers, placeholder contact details and sample order
                                       history.

  Purchase Requisition                 Raise sample request with item, quantity, department and reason.
                                       Demonstrate review and approval.

  Purchase Order & Goods               Create a demo order with quantities and prices. Record partial/full sample
  Receipt                              delivery and update demo stock.

  Stock Management, Stock Issue        Show available/on-order stock and movement history. Issue to department,
  & Stock Transfer                     transfer between locations and warn about insufficient quantities.

  Asset Register                       View sample fixed assets by tag, serial placeholder, location, custodian and
                                       condition.

  Asset Maintenance                    Log fictional service/maintenance due dates, status, repair notes and
                                       sample asset report.



  WORKFLOW PREVIEW
  Request > approve > demo purchase order > receive > issue / transfer > asset maintenance


PRESENTATION SCENARIO / ACCEPTANCE EXAMPLE
Raise a request for 20 stationery items, approve it, record a sample delivery, issue 5 to a department and verify
the demo balance.

DEMO LIMITATIONS
Future demo phase. No real procurement, vendor payments, asset valuation, external ERP/accounting integration or
stock audit.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                     V2.0 / DEMO PROPOSAL • 21
04 / MODULE 15 • PLANNED DEMO EXTENSION



Reports and Analytics
Provide decision-ready sample reports, filters and comparisons across all ERP functions.


PRIMARY VIEWERS

Super Admin, school leadership, accountant, administrators and authorized staff

  Submodule / capability              Planned demo screens and interactions


  Admission Reports                   Enquiry-to-confirmation funnel, class vacancies, follow-up status,
                                      applications, stage conversion and rejection/waiting examples.

  Student Reports                     Class/section strength, student demographics, enrolment/promotion
                                      status, transfer and withdrawal summary.

  Attendance & Academic               Class/student attendance percentages, staff attendance, syllabus progress,
  Reports                             homework and assignment completion.

  Examination Reports                 Subject/class performance, grade distribution, result trend, marks and
                                      missing-entry examples.

  Fee & Financial Reports             Collection, due/overdue balances, payment methods, concessions, demo
                                      refunds and year/month comparisons.

  Staff Reports                       Staff strength, attendance, leave and illustrative payroll summaries by
                                      department.

  Transport, Library & Inventory      Route occupancy, issued/overdue books, stock quantities/movements and
  Reports                             asset maintenance summaries.

  Custom Report Builder               Choose example module, columns, date/class/year filters, sort and preview.
                                      Download sample CSV/PDF from approved demo fields.



  WORKFLOW PREVIEW
  Select report > set filters > preview chart/table > drill into example records > export


PRESENTATION SCENARIO / ACCEPTANCE EXAMPLE
Choose admission conversion by class, filter to the academic year, show a corresponding data table and download
a DEMO report. Compare a fee collection summary.

DEMO LIMITATIONS
Future demo phase. Reports use synthetic records and bounded report templates. No production BI, cross-tenant data
access or official/statutory exports.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                    V2.0 / DEMO PROPOSAL • 22
05 / DELIVERY ROADMAP



Phased demo implementation
The first approval covers stages A through D. Management can choose later modules after hearing
from schools.



  Area                     Proposed approach


  A / Setup                Create the MySQL schema, presenter login, school settings and shared forms.
                           Configure two fictional schools through the interface and check that their
                           data stays separate.

  B / Dashboard            Build the four scoped dashboard views. Confirm empty states, school and year
                           filters, and matching totals and detail lists.

  C / Admissions           Deliver all 13 functions across pages 8 and 9. Connect mobile intake, review,
                           receipt printing and confirmation to the dashboard.

  D / Rehearsal            Run the acceptance checks on page 24. Deliver the source, setup guide,
                           presenter walkthrough, restore instructions and known limitations.

  E / Modules 03-08        Prioritise student records, attendance, academics, timetable, examinations
                           and fees according to school feedback.

  F / Modules 09-10        Extend communication and family access. External message delivery and
                           online payments remain simulated.

  G / Modules 11-15        Extend staff, library, transport, inventory and reporting. Apply the same
                           CRUD rules to editable records and calculate reports from saved data.


  SCHEDULE AND COST

  The earlier 5-8 working day estimate covered a different scope and is withdrawn. Estimate stages A-D
  after assigning staff and agreeing the screens, file handling and test coverage. No cost or date is
  committed here.


After the pitch
Record which live changes each school requested and where the demo fell short. Use those findings to
prioritise extensions. Production deployment requires a separate commercial decision and implementation
plan.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                              V2.0 / DEMO PROPOSAL • 23
06 / ACCEPTANCE AND SAFEGUARDS



Demo acceptance checks
Run the following checks twice, including once after restoring a prepared session. Record failures and
retest corrections before the school meeting.



  Area                     Proposed approach


  Empty start              Create a school, year and class from the interface. Verify zero admissions.
                           Create, reopen, edit and delete an unlinked draft, then refresh to check it is
                           gone.

  Customisation            Switch schools. Verify separate branding, fields, interview rules, fees and
                           records. Edit one fee and confirm that the other school and existing receipts
                           are unchanged.

  Mobile handoff           Submit a fictional application on a phone. Locate it on desktop, verify a
                           document and refresh the Parent dashboard on the phone. Check the same
                           status appears.

  Decision and seat        Block confirmation with a missing required document. Complete it and
                           confirm an eligible applicant. Repeat the request and verify one student link
                           and one seat used.

  Receipt and reversal     Record a demo fee, download a readable DEMO receipt, then reverse the
                           entry. Keep the original receipt and recalculate outstanding and collected
                           amounts.

  Persistence              Restart the API and reopen the record. Verify that filters, lists and dashboard
                           counts agree. Test a failed save and check that the form retains its input.

  Restore                  Save a baseline, add a test entry, cancel a restore and verify it remains.
                           Confirm the restore and check only the saved baseline and linked files remain.


  PRESENTATION SAFEGUARDS

  Use fictional identities and synthetic documents. Label previews, disable outbound services and mark
  exports DEMO. Keep receipts and admission numbers confined to the presentation environment.


Readiness decision
The presenter should complete the full walkthrough without editing source code or running database
commands. Resolve blocking defects before scheduling a client demonstration.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                               V2.0 / DEMO PROPOSAL • 24
07 / MANAGEMENT DECISION



Approval requested
Approve the initial PowerStudent sales demo and its presentation safeguards.



  Decision                        Scope for approval


  First build                     Dashboard and Admission Management with shared settings, two fictional
                                  schools, four dashboard views and mobile access for applicants and parents.

  Technical approach              React, Tailwind CSS, Node.js, Express, Prisma and MySQL. Save editable
                                  fictional records, apply simple workflow checks and calculate totals from
                                  current records.

  Demo boundary                   Basic presenter access and role switching. Simulated external services. No
                                  real school data, live collections or production deployment.

  Further work                    Modules 03-15 remain optional. Estimate time and cost separately before
                                  committing to delivery. Production requires a separate proposal and
                                  approval.


  SALES SUCCESS MEASURE

  Pitch the demo to 10 schools. Review the case for production planning if at least 3 schools request a
  commercial proposal.


MANAGEMENT DECISION

     Approved as proposed

     Approved with changes

     Defer / request revised proposal


Approver name and signature                                                                 Date




Comments / scope conditions




V2.0 updates the V1.1 sales proposal. The PowerStudent School ERP technical blueprint remains the reference for future
production planning.




FRUGAL SOLUTIONS / POWERSTUDENT ERP                                                          V2.0 / DEMO PROPOSAL • 25
