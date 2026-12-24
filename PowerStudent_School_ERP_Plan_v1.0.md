# POWERSTUDENT SCHOOL ERP
## Technical Architecture & Developer Implementation Blueprint

**Prepared for:** Frugal Solutions  
**Product:** PowerStudent School Management ERP  
**Architecture:** Multi-Tenant Configurable Architecture  
**Platform:** Web-Based Application  
**Version:** 1.0

---

## 1. PROJECT OBJECTIVE

Develop a comprehensive, configurable, multi-school ERP platform that enables multiple educational institutions to operate independently through a common application.

The application must support:

1. Multiple schools and branches.
2. Multiple academic years.
3. Different education boards and grading systems.
4. Customised modules and workflows for individual schools.
5. Role-based access and approval permissions.
6. Centralised application management.
7. Independent school data isolation.
8. Configurable reports and dashboards.
9. Integration with third-party services.
10. Scalability for future schools, modules and users.

### 1.1 Core Product Philosophy

PowerStudent will follow three principles:

- Simple to Use.
- Customization to Need.
- Service Unparalleled.

The software should be configurable without requiring changes to the core source code for routine school-specific requirements.

## 2. SYSTEM ARCHITECTURE

### 2.1 Recommended architecture

Use a multi-tenant application with a common application codebase and an independent database for each school.

Recommended architecture:

**Layer 1 – Central Management / Control Plane**
- School registration.
- Tenant creation.
- Subscription management.
- Module activation.
- School configuration.
- Database connection registry.
- Central system administration.
- Application version management.

**Layer 2 – Common Application**
- Admissions.
- Student Management.
- Academics.
- Attendance.
- Examination.
- Fees.
- HRMS.
- Communication.
- Reports.
- Other ERP modules.

**Layer 3 – School-Specific Data**
- Independent school database.
- School-specific configurations.
- Student records.
- Staff records.
- Fee structures.
- Academic records.
- Examination data.
- School documents.

**Layer 4 – Integration Services**
- SMS gateway.
- WhatsApp API.
- Email service.
- Payment gateway.
- Biometric integration.
- RFID integration.
- GPS integration.
- External applications.

**Layer 5 – User Interfaces**
- Super Admin Portal.
- School Admin Portal.
- Principal Dashboard.
- Teacher Portal.
- Accountant Portal.
- Parent Portal.
- Student Portal.
- Other authorised staff portals.

### 2.2 Architecture diagram

```mermaid
flowchart TD
    P[Web portals] --> A[Shared ERP application]
    A --> C[Central management]
    C --> D[(School registry and settings)]
    A --> T[Verify school membership and permissions]
    T --> S[Connect to the authorised school database]
    S --> X[(School A)]
    S --> Y[(School B)]
    S --> Z[(School C)]
    A --> R[Reporting engine]
    A --> I[Messaging, payment and device integrations]
```

### 2.3 Multi-tenant implementation

Recommended model: Shared application + separate database per school.

Example:

- `central_powerstudent_db`
- `school_001_db`
- `school_002_db`
- `school_003_db`

The central database must store the school registration information and the corresponding database connection reference.

When a user logs in:

1. Identify the school using its subdomain, school code or configured login URL.
2. Authenticate the user.
3. Identify the tenant.
4. Retrieve the corresponding database connection.
5. Load the school's configuration.
6. Load the user's role and permissions.
7. Open the appropriate dashboard.

Example:

- schoola.powerstudent.in
- schoolb.powerstudent.in
- schoolc.powerstudent.in

The application code remains common. School-specific settings and data remain independent.

Important: Never accept a tenant ID supplied by the browser as sufficient authorisation to select a database. Tenant identification must be validated against the authenticated user's authorised school membership.

## 3. TECHNOLOGY STACK

The following is the recommended reference stack. Existing PowerStudent technologies can be retained if they satisfy the architectural requirements.

| Component | Recommended technology |
|---|---|
| Frontend | HTML5, CSS3, JavaScript |
| UI framework | Bootstrap 5 |
| Backend | PHP 8.3+ / Laravel |
| Database | MySQL 8 |
| Database access | Laravel Eloquent / Query Builder |
| API | REST API |
| Authentication | Laravel Sanctum or equivalent |
| Web server | Nginx |
| Operating system | Linux |
| Cache | Redis |
| Background jobs | Redis Queue |
| File storage | S3-compatible object storage |
| Reports | PDF / Excel export engine |
| Version control | Git |
| Deployment | CI/CD pipeline |
| Monitoring | Application and server monitoring |

Architecture should use a modular monolith initially rather than microservices.

A modular monolith is easier for a small development team to develop, deploy, test and maintain. Individual services can be separated later if the scale justifies it.

## 4. MODULE HIERARCHY

### MODULE 01 – DASHBOARD

Submodules:
- Super Admin Dashboard.
- School Admin Dashboard.
- Principal Dashboard.
- Teacher Dashboard.
- Accountant Dashboard.
- Student Dashboard.
- Parent Dashboard.
- Staff Dashboard.

Functionalities:
- Total Student Count.
- Total Staff Count.
- Today's Attendance.
- Admission Statistics.
- Fee Collection Summary.
- Fee Outstanding.
- Upcoming Examinations.
- Upcoming Events.
- Pending Approvals.
- Important Notifications.
- Academic Performance Overview.

### MODULE 02 – ADMISSION MANAGEMENT

Submodules:
- Admission Enquiry.
- Online Admission.
- Application Form.
- Registration.
- Document Verification.
- Entrance Examination.
- Interview Management.
- Merit List.
- Admission Approval.
- Admission Confirmation.
- Waiting List.
- Admission Fee Collection.
- Enquiry Follow-up.

Functionalities:
- Configurable admission forms.
- Custom document requirements.
- Admission number generation.
- Class-wise vacancy management.
- Multiple admission approval levels.
- Application tracking.
- Student record creation after approval.
- Bulk student import.

### MODULE 03 – STUDENT MANAGEMENT

Submodules:
- Student Profile.
- Parent Information.
- Academic History.
- Class and Section Allocation.
- Student Documents.
- Student ID Card.
- Student Promotion.
- Student Transfer.
- Student Withdrawal.
- Leaving Certificate.
- Alumni Management.

Functionalities:
- Unique student identification.
- Sibling linking.
- Multiple guardian details.
- Student status management.
- Academic year history.
- Document repository.
- Custom student fields.
- Student search and filtering.

### MODULE 04 – ATTENDANCE MANAGEMENT

Submodules:
- Daily Attendance.
- Period-wise Attendance.
- Subject-wise Attendance.
- Biometric Attendance.
- RFID Attendance.
- Staff Attendance.
- Leave Application.
- Attendance Correction.
- Attendance Reports.

Functionalities:
- Present, Absent, Late, Half Day.
- Attendance locking after submission.
- Correction approval.
- Parent absentee notification.
- Monthly attendance calculation.
- Attendance percentage.
- Custom attendance rules.

### MODULE 05 – ACADEMIC MANAGEMENT

Submodules:
- Academic Year.
- Class Management.
- Section Management.
- Subject Management.
- Subject Allocation.
- Lesson Planning.
- Homework.
- Assignments.
- Academic Calendar.
- Teacher Diary.
- Syllabus Tracking.

Functionalities:
- Multiple boards and curricula.
- Class-wise subject configuration.
- Subject-wise teacher allocation.
- Chapter-wise syllabus tracking.
- Lesson plan approval.
- Homework publishing.
- Assignment submission and evaluation.

### MODULE 06 – TIMETABLE MANAGEMENT

Submodules:
- Period Configuration.
- Working Days.
- Teacher Allocation.
- Class Timetable.
- Teacher Timetable.
- Room Allocation.
- Laboratory Timetable.
- Substitution.
- Timetable Publishing.

Functionalities:
- Conflict detection.
- Teacher workload calculation.
- Room availability.
- Substitute teacher allocation.
- Timetable PDF export.
- Timetable revision history.

### MODULE 07 – EXAMINATION AND RESULTS

Submodules:
- Examination Configuration.
- Examination Schedule.
- Subject-wise Marks Entry.
- Internal Assessment.
- Practical Examination.
- Oral Examination.
- Project Assessment.
- Grade Configuration.
- Result Processing.
- Progress Card.
- Result Analysis.

Functionalities:
- Multiple examination patterns.
- Subject-wise maximum and passing marks.
- Weighted assessment.
- Custom grading systems.
- Marks verification.
- Result approval.
- Result publishing.
- Custom report card templates.
- Scholastic and co-scholastic assessment.
- Student performance analysis.

### MODULE 08 – FEES AND FINANCE

Submodules:
- Fee Structure.
- Fee Category.
- Student Fee Allocation.
- Fee Collection.
- Online Payment.
- Payment Reconciliation.
- Fee Concession.
- Scholarship.
- Late Fee.
- Fee Refund.
- Fee Receipt.
- Fee Defaulters.
- Financial Reports.

Functionalities:
- Class-wise fee structure.
- Student-wise fee structure.
- Instalment configuration.
- Academic year-based fee allocation.
- Multiple payment methods.
- Receipt numbering.
- Payment gateway integration.
- Outstanding balance calculation.
- Fee reminders.
- Refund approval.
- Fee collection reports.

### MODULE 09 – COMMUNICATION

Submodules:
- Notice Board.
- Circular Management.
- SMS.
- WhatsApp.
- Email.
- Parent Communication.
- Student Communication.
- Staff Communication.
- Notification Templates.

Functionalities:
- Class-wise communication.
- Individual communication.
- Bulk communication.
- Automated notifications.
- Delivery status.
- Communication history.

### MODULE 10 – PARENT AND STUDENT PORTAL

Submodules:
- Dashboard.
- Student Profile.
- Attendance.
- Timetable.
- Homework.
- Assignments.
- Examination Schedule.
- Results.
- Fee Details.
- Online Payment.
- Leave Application.
- Circulars.
- Documents.
- Communication.

### MODULE 11 – STAFF AND HRMS

Submodules:
- Staff Information.
- Staff Documents.
- Staff Attendance.
- Leave Management.
- Payroll Management.
- Salary Structure.
- Salary Slips.
- Staff Recruitment.
- Staff Appraisal.
- Staff Exit.

### MODULE 12 – LIBRARY MANAGEMENT

Submodules:
- Book Master.
- Book Categories.
- Author Management.
- Publisher Management.
- Book Accession.
- Book Issue.
- Book Return.
- Book Renewal.
- Book Reservation.
- Fine Management.
- Stock Reports.

### MODULE 13 – TRANSPORT MANAGEMENT

Submodules:
- Vehicle Management.
- Driver Management.
- Attendant Management.
- Route Management.
- Stop Management.
- Student Allocation.
- Transport Fees.
- GPS Tracking.
- Vehicle Maintenance.
- Transport Reports.

### MODULE 14 – INVENTORY MANAGEMENT

Submodules:
- Item Master.
- Item Categories.
- Vendor Management.
- Purchase Requisition.
- Purchase Order.
- Goods Receipt.
- Stock Management.
- Stock Issue.
- Stock Transfer.
- Asset Register.
- Asset Maintenance.

### MODULE 15 – REPORTS AND ANALYTICS

Submodules:
- Admission Reports.
- Student Reports.
- Attendance Reports.
- Academic Reports.
- Examination Reports.
- Fee Reports.
- Financial Reports.
- Staff Reports.
- Transport Reports.
- Library Reports.
- Inventory Reports.
- Custom Report Builder.

## 5. DATABASE DESIGN

### 5.1 Database design principles

Every school database should follow a consistent schema.

Recommended standards:

- Primary keys: BIGINT or UUID.
- Foreign keys: Consistent references.
- Dates: DATE for dates and DATETIME/TIMESTAMP for events.
- Monetary values: DECIMAL, never FLOAT.
- Status fields: Controlled values.
- Created and updated timestamps on transactional tables.
- Soft deletion for records where appropriate.
- Audit history for sensitive transactions.
- Indexes on frequently searched fields.

Use a unique internal ID for every record. Student admission numbers, employee codes and receipt numbers should be business identifiers, not database primary keys.

### 5.2 Central database tables

| Table | Purpose |
|---|---|
| tenants | School registration |
| tenant_domains | School login domains |
| tenant_databases | Database connection references |
| subscriptions | Subscription details |
| tenant_modules | Module activation |
| tenant_settings | School configuration |
| application_versions | Version control |
| system_users | Central administration |
| deployment_logs | Deployment history |

The central database should not store ordinary student academic or financial transactions.

### 5.3 School database – Common tables

| Table | Main fields |
|---|---|
| schools | id, school_name, school_code |
| branches | id, branch_name, branch_code |
| academic_years | id, year_name, start_date, end_date |
| classes | id, class_name, class_order |
| sections | id, class_id, section_name |
| subjects | id, subject_name, subject_code |
| departments | id, department_name |
| designations | id, designation_name |
| users | id, name, email, mobile, password |
| roles | id, role_name |
| permissions | id, permission_code |
| user_roles | user_id, role_id |
| role_permissions | role_id, permission_id |
| user_branches | user_id, branch_id |
| audit_logs | user_id, action, record_id, timestamp |

### 5.4 Student database tables

| Table | Main fields |
|---|---|
| students | id, admission_no, student_name, dob, gender |
| student_parents | id, student_id, parent_id, relationship |
| parents | id, name, mobile, email |
| student_addresses | id, student_id, address_type, address |
| student_documents | id, student_id, document_type, file_path |
| student_enquiries | id, enquiry_no, student_name, status |
| admission_applications | id, application_no, class_id, status |
| admission_approvals | id, application_id, approved_by, status |
| student_enrolments | id, student_id, academic_year_id, class_id, section_id |
| student_promotions | id, student_id, from_class, to_class |
| student_transfers | id, student_id, transfer_date, reason |
| student_certificates | id, student_id, certificate_type, certificate_no |

Important: Separate the permanent student profile from yearly enrolment. A student should have one permanent student record and multiple academic-year enrolment records.

### 5.5 Academic database tables

| Table | Main fields |
|---|---|
| academic_subjects | id, subject_id, class_id, academic_year_id |
| teacher_subjects | id, teacher_id, subject_id, class_id |
| lesson_plans | id, teacher_id, subject_id, topic, date |
| syllabus_topics | id, subject_id, chapter, topic |
| syllabus_progress | id, topic_id, teacher_id, status |
| homework | id, class_id, subject_id, title, due_date |
| homework_submissions | id, homework_id, student_id, file_path |
| assignments | id, subject_id, title, submission_date |
| academic_calendar | id, event_name, event_date |

### 5.6 Attendance database tables

| Table | Main fields |
|---|---|
| student_attendance | id, student_id, date, status |
| period_attendance | id, student_id, timetable_id, date, status |
| staff_attendance | id, staff_id, date, status |
| leave_types | id, leave_name |
| leave_applications | id, user_id, from_date, to_date, status |
| attendance_corrections | id, attendance_id, requested_by, approved_by |

Add a unique constraint to prevent duplicate daily attendance for the same student, academic year and date.

### 5.7 Examination database tables

| Table | Main fields |
|---|---|
| examinations | id, exam_name, academic_year_id |
| exam_types | id, exam_type |
| exam_schedules | id, exam_id, subject_id, exam_date |
| exam_subjects | id, exam_id, subject_id, max_marks, passing_marks |
| marks_entries | id, exam_id, student_id, subject_id, marks |
| marks_approvals | id, exam_id, subject_id, approved_by |
| grading_systems | id, grading_name |
| grade_ranges | id, grading_id, min_percentage, max_percentage |
| results | id, exam_id, student_id, total_marks, percentage, grade |
| report_cards | id, student_id, exam_id, file_path |

Store raw assessment marks separately from calculated results. Result calculations should be reproducible using a versioned assessment rule configuration.

### 5.8 Fees and finance database tables

| Table | Main fields |
|---|---|
| fee_categories | id, category_name |
| fee_structures | id, class_id, academic_year_id |
| fee_structure_details | id, fee_structure_id, fee_head_id, amount |
| fee_heads | id, fee_head_name |
| student_fee_allocations | id, student_id, total_amount |
| student_fee_installments | id, allocation_id, due_date, amount |
| fee_payments | id, student_id, receipt_no, paid_amount |
| payment_transactions | id, payment_id, gateway_reference, status |
| payment_allocations | id, payment_id, installment_id, amount |
| fee_concessions | id, student_id, concession_amount |
| fee_refunds | id, payment_id, refund_amount |
| fee_ledger | id, student_id, debit, credit, transaction_date |

Financial transactions should be immutable after posting. Corrections should use reversals or adjustment entries rather than deleting payment records.

### 5.9 Staff and HRMS database tables

| Table | Main fields |
|---|---|
| staff | id, employee_code, name, designation_id |
| staff_documents | id, staff_id, document_type, file_path |
| staff_attendance | id, staff_id, date, status |
| staff_leave | id, staff_id, leave_type, status |
| salary_structures | id, staff_id, basic_salary |
| salary_components | id, salary_structure_id, component_name, amount |
| payroll_runs | id, month, year, status |
| payroll_details | id, payroll_run_id, staff_id, net_salary |
| salary_payments | id, payroll_detail_id, payment_date |
| staff_appraisals | id, staff_id, appraisal_date |

## 6. RELATIONSHIP AND DATA FLOW

Important relationships:

1. Student → Parent: One student can have multiple parent/guardian relationships.
2. Student → Enrolment: One student can have multiple academic-year enrolments.
3. Class → Section: One class can have multiple sections.
4. Class → Subject: One class can have multiple subjects.
5. Teacher → Subject: A teacher can teach multiple subjects.
6. Student → Attendance: One student has multiple attendance records.
7. Student → Examination: One student has multiple examination records.
8. Student → Fee Allocation: One student can have multiple fee allocations.
9. Fee Allocation → Installments: One allocation can have multiple instalments.
10. User → Role: A user can have multiple authorised roles.

## 7. USER ACCESS AND PERMISSION ENGINE

The permission engine must be dynamic.

Each permission should contain:

- Module.
- Submodule.
- Action.
- Scope.
- Approval authority.

Example:

| User | Module | Permission |
|---|---|---|
| Teacher | Attendance | Add / Edit own class |
| Teacher | Marks | Enter allocated subject marks |
| Principal | Attendance | View / Approve corrections |
| Accountant | Fees | Add / Edit / Collect |
| Parent | Student Profile | View own child only |
| Student | Results | View own results only |

Recommended permission actions:

- View
- Add
- Edit
- Delete
- Approve
- Reject
- Publish
- Export
- Print

Permission checks must be enforced on the backend, not only by hiding frontend menu items.

## 8. CONFIGURATION ENGINE

This is one of the most important components of PowerStudent.

Avoid hardcoding school-specific rules.

Create a configurable engine for:

1. School profile.
2. Academic years.
3. Boards and curricula.
4. Class and section structures.
5. Admission forms.
6. Student custom fields.
7. Fee structures.
8. Fee instalments.
9. Grading systems.
10. Examination patterns.
11. Progress card formats.
12. Attendance rules.
13. Leave policies.
14. Approval workflows.
15. Notifications.
16. Report templates.
17. User permissions.
18. Module activation.

Recommended configuration tables:

- module_registry
- school_module_settings
- school_custom_fields
- school_custom_field_values
- workflow_definitions
- workflow_steps
- notification_templates
- report_templates
- school_settings

## 9. API AND INTEGRATION ARCHITECTURE

Develop a REST API for frontend and third-party integration.

Example endpoint structure:

Authentication:
- POST /api/v1/auth/login
- POST /api/v1/auth/logout
- POST /api/v1/auth/refresh

Admissions:
- GET /api/v1/admissions
- POST /api/v1/admissions
- GET /api/v1/admissions/{id}
- PUT /api/v1/admissions/{id}
- POST /api/v1/admissions/{id}/approve

Students:
- GET /api/v1/students
- POST /api/v1/students
- GET /api/v1/students/{id}
- PUT /api/v1/students/{id}

Attendance:
- GET /api/v1/attendance
- POST /api/v1/attendance
- POST /api/v1/attendance/submit

Fees:
- GET /api/v1/fees
- POST /api/v1/fees/collect
- GET /api/v1/fees/receipts

Examination:
- GET /api/v1/examinations
- POST /api/v1/examinations
- POST /api/v1/examinations/marks
- POST /api/v1/examinations/results/publish

All APIs must implement authentication, authorisation, validation, tenant isolation, pagination, rate limiting and consistent error responses.

## 10. SECURITY AND DATA PROTECTION

Mandatory security requirements:

1. HTTPS throughout.
2. Password hashing using Argon2id or an equivalent secure algorithm.
3. Two-factor authentication for privileged accounts.
4. Role-based and object-level authorisation.
5. Tenant isolation.
6. SQL injection protection.
7. Cross-site scripting protection.
8. CSRF protection.
9. Secure session management.
10. Login attempt throttling.
11. Audit logs for sensitive operations.
12. Encrypted database backups.
13. Secure file access.
14. Regular vulnerability testing.
15. Disaster recovery planning.

Student data, parent contact details, medical information and financial records must be accessible only to authorised users.

Do not store payment card credentials or CVV information in PowerStudent.

Define a documented retention, deletion, consent and breach-response policy in accordance with applicable Indian data protection requirements.

## 11. BACKUP AND DISASTER RECOVERY

Recommended initial operational targets:

- Automated database backup every day.
- Transaction log backups where supported.
- Encrypted backup storage.
- Separate backup location.
- Periodic restoration testing.
- Backup retention policy.
- Documented recovery procedure.

Suggested initial targets:

- Recovery Point Objective (RPO): 1 hour.
- Recovery Time Objective (RTO): 4 hours.

These targets must be validated against infrastructure capacity and actual recovery testing.

## 12. DEVELOPMENT STANDARDS

Development team must follow:

- Common coding standards.
- Reusable components.
- Modular folder structure.
- Database migrations.
- Centralised error handling.
- Input validation.
- API documentation.
- Git version control.
- Code review.
- Unit testing.
- Integration testing.
- Automated deployment.
- Separate development, staging and production environments.

Recommended folder structure:

```text
powerstudent/
|
|-- app/
|   |-- Core/
|   |-- Modules/
|       |-- Admission/
|       |-- Student/
|       |-- Attendance/
|       |-- Academics/
|       |-- Timetable/
|       |-- Examination/
|       |-- Fees/
|       |-- Communication/
|       |-- HRMS/
|       |-- Library/
|       |-- Transport/
|       |-- Inventory/
|       |-- Reports/
|
|-- config/
|-- database/
|   |-- migrations/
|   |-- seeders/
|
|-- resources/
|   |-- views/
|   |-- js/
|   |-- css/
|
|-- routes/
|-- tests/
|-- storage/
|-- documentation/
```

## 13. TESTING AND QUALITY ASSURANCE

Every module must pass:

1. Functional testing.
2. Permission testing.
3. Tenant isolation testing.
4. Validation testing.
5. Integration testing.
6. Performance testing.
7. Security testing.
8. Browser compatibility testing.
9. Backup and recovery testing.
10. User acceptance testing.

Special scenarios:

- A parent must not access another student's records.
- A teacher must not edit marks for an unauthorised subject.
- A school must not access another school's database.
- Duplicate fee receipts must not be generated.
- Payment gateway callbacks must not cause duplicate payments.
- Result publishing must not occur before approval.
- A student promotion must preserve previous academic records.

## 14. DEVELOPMENT ROADMAP

### Phase 1 – Foundation

- Architecture setup.
- Tenant management.
- School database provisioning.
- Authentication.
- User and role management.
- School configuration.
- Dashboard framework.

### Phase 2 – Core ERP

- Admission.
- Student management.
- Attendance.
- Academics.
- Timetable.
- Examination.
- Results.
- Fee management.

### Phase 3 – Portals and Communication

- Parent portal.
- Student portal.
- Teacher portal.
- SMS.
- Email.
- WhatsApp integration.
- Notifications.

### Phase 4 – Administration

- HRMS.
- Payroll.
- Library.
- Transport.
- Inventory.
- Front office.
- Certificates.

### Phase 5 – Advanced Features

- Analytics.
- Online assessments.
- Custom report builder.
- GPS integration.
- Advanced automation.
- Additional integrations.

## 15. PROJECT DELIVERABLES

The development team must provide:

1. System architecture document.
2. Database ER diagram.
3. Database schema and migration files.
4. Module-wise functional specifications.
5. API documentation.
6. UI/UX designs.
7. Source code repository.
8. Test cases.
9. Deployment documentation.
10. Backup and recovery documentation.
11. Administrator manual.
12. User manuals.
13. Technical handover documentation.

## 16. DEFINITION OF DONE

A module will be considered completed only when:

- All approved functionalities are implemented.
- Database relationships are verified.
- Role-based access is working.
- Tenant isolation is verified.
- Validations are implemented.
- Error handling is implemented.
- Reports are working.
- Testing is completed.
- UAT is approved.
- Technical documentation is updated.

**Final Development Principle**

PowerStudent must be developed as a common, scalable and configurable School ERP product. Client-specific requirements should primarily be handled through configuration, reusable components and controlled extensions, without disturbing the common application or existing school operations.
