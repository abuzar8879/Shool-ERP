import { useEffect, useState } from "react";

const TODAY = new Date().toISOString().slice(0, 10);

function daysAgoIso(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

function makeDemoSvgPhoto(label, bg = "#E2E8F0", accent = "#2563EB") {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="280" viewBox="0 0 480 280"><rect width="480" height="280" fill="${bg}"/><rect x="24" y="24" width="432" height="232" rx="14" fill="#ffffff" stroke="${accent}" stroke-width="3" stroke-dasharray="10 6"/><circle cx="240" cy="116" r="28" fill="${accent}" opacity="0.16"/><path d="M226 116l10 10 20-20" stroke="${accent}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="240" y="176" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" font-weight="700" fill="#0F172A">${label}</text><text x="240" y="204" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" fill="#64748B">Demo Photo Preview</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function getTodayIso() {
  return TODAY;
}

export const HEALTH_CLASSES = ["Class 1", "Class 2", "Class 3", "Class 4", "Class 5", "Class 6", "Class 7", "Class 8"];
export const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"];
export const GENDERS = ["Male", "Female", "Other"];

export const SAFETY_TYPES = ["Fall", "Fire", "Fight", "Bus", "Other"];
export const SAFETY_SEVERITIES = ["Low", "Medium", "High", "Critical"];
export const SAFETY_STATUSES = ["Open", "Under Review", "Closed"];

export const NOTIFICATION_TARGET_TYPES = ["Student's Parent", "Class", "Staff"];
export const STAFF_GROUPS = ["All Staff", "Teaching Staff", "Bus Drivers & Attendants", "Security Team", "Office & Support Staff"];

export const NOTIFICATION_TEMPLATES = [
  {
    id: "tpl-medical",
    label: "Medical Check-in",
    subject: "Health Update from School Nurse",
    body: "Dear Recipient, {target} visited the school medical room today for a routine health check-in and is comfortable under staff supervision. Please contact the school office for details.",
  },
  {
    id: "tpl-injury",
    label: "Minor Incident Alert",
    subject: "Important: Minor Incident Reported",
    body: "Dear Recipient, a minor incident involving {target} was attended to promptly by our first-aid team. Basic first aid was given and the situation is stable. Please reach out if you would like to speak with the nurse.",
  },
  {
    id: "tpl-allergy",
    label: "Allergy Precaution",
    subject: "Allergy Safety Reminder",
    body: "Dear Recipient, this is a health safety reminder regarding allergy precautions for {target}. Please ensure medication instructions and dietary guidelines remain up to date with the school.",
  },
  {
    id: "tpl-safety",
    label: "Campus Safety Drill / Alert",
    subject: "Campus Safety Advisory",
    body: "Dear Recipient, an advisory has been logged for {target}. School safety staff are actively monitoring the area and all standard precautions are in place.",
  },
  {
    id: "tpl-pickup",
    label: "Early Pickup Request",
    subject: "Urgent: Early Pickup Request",
    body: "Dear Recipient, {target} is feeling unwell and resting in the school sick bay. Kindly arrange for an early pickup from the main reception when convenient.",
  },
];

export const DEMO_STUDENT_OPTIONS = [
  // 2026-2027 demo students
  { id: "demo-2627-1", academicYearName: "2026-2027", name: "Rohan Suresh Deshmukh", firstName: "Rohan", middleName: "Suresh", lastName: "Deshmukh", className: "Class 5", division: "A" },
  { id: "demo-2627-2", academicYearName: "2026-2027", name: "Meera Nair", firstName: "Meera", middleName: "", lastName: "Nair", className: "Class 4", division: "B" },
  { id: "demo-2627-3", academicYearName: "2026-2027", name: "Kabir Vikram Verma", firstName: "Kabir", middleName: "Vikram", lastName: "Verma", className: "Class 6", division: "A" },
  { id: "demo-2627-4", academicYearName: "2026-2027", name: "Anvi Nikhil Joshi", firstName: "Anvi", middleName: "Nikhil", lastName: "Joshi", className: "Class 3", division: "C" },
  { id: "demo-2627-5", academicYearName: "2026-2027", name: "Devansh Kulkarni", firstName: "Devansh", middleName: "", lastName: "Kulkarni", className: "Class 5", division: "B" },
  { id: "demo-2627-6", academicYearName: "2026-2027", name: "Tara Iyer", firstName: "Tara", middleName: "", lastName: "Iyer", className: "Class 2", division: "A" },
  { id: "demo-2627-7", academicYearName: "2026-2027", name: "Aarav Patil", firstName: "Aarav", middleName: "", lastName: "Patil", className: "Class 1", division: "B" },
  // 2025-2026 demo students
  { id: "demo-2526-1", academicYearName: "2025-2026", name: "Ishaan Rao", firstName: "Ishaan", middleName: "", lastName: "Rao", className: "Class 4", division: "A" },
  { id: "demo-2526-2", academicYearName: "2025-2026", name: "Diya Kulkarni", firstName: "Diya", middleName: "", lastName: "Kulkarni", className: "Class 3", division: "B" },
  { id: "demo-2526-3", academicYearName: "2025-2026", name: "Vihaan Shah", firstName: "Vihaan", middleName: "", lastName: "Shah", className: "Class 2", division: "A" },
  { id: "demo-2526-4", academicYearName: "2025-2026", name: "Saanvi Mehta", firstName: "Saanvi", middleName: "", lastName: "Mehta", className: "Class 1", division: "C" },
  // 2027-2028 demo students
  { id: "demo-2728-1", academicYearName: "2027-2028", name: "Nisha Verma", firstName: "Nisha", middleName: "", lastName: "Verma", className: "Class 6", division: "B" },
  { id: "demo-2728-2", academicYearName: "2027-2028", name: "Pranav Joshi", firstName: "Pranav", middleName: "", lastName: "Joshi", className: "Class 5", division: "A" },
  { id: "demo-2728-3", academicYearName: "2027-2028", name: "Aditi Nair", firstName: "Aditi", middleName: "", lastName: "Nair", className: "Class 4", division: "C" },
  // 2024-2025 demo students
  { id: "demo-2425-1", academicYearName: "2024-2025", name: "Reyansh Pawar", firstName: "Reyansh", middleName: "", lastName: "Pawar", className: "Class 3", division: "A" },
  { id: "demo-2425-2", academicYearName: "2024-2025", name: "Myra Deshpande", firstName: "Myra", middleName: "", lastName: "Deshpande", className: "Class 2", division: "B" },
  // 2023-2024 demo students
  { id: "demo-2324-1", academicYearName: "2023-2024", name: "Arjun More", firstName: "Arjun", middleName: "", lastName: "More", className: "Class 2", division: "A" },
  { id: "demo-2324-2", academicYearName: "2023-2024", name: "Kavya Gokhale", firstName: "Kavya", middleName: "", lastName: "Gokhale", className: "Class 1", division: "A" },
];

export function getDemoStudentsForYear(academicYearName = "") {
  const target = String(academicYearName || "").trim();
  if (!target) return [];
  const exact = DEMO_STUDENT_OPTIONS.filter((s) => s.academicYearName === target);
  if (exact.length > 0) return exact;
  // Fallback when a school defines a custom academic year name not in the demo catalog
  return DEMO_STUDENT_OPTIONS.filter((s) => s.academicYearName === "2026-2027");
}

export function formatStudentName(student) {
  if (!student) return "—";
  if (student.studentName) return String(student.studentName).trim();
  return [student.firstName, student.middleName, student.lastName]
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join(" ");
}

export const MEDICINE_SUGGESTIONS = [
  "Paracetamol",
  "Prescribed Antibiotic",
  "Cough Medicine",
  "Allergy Medicine",
  "Other Medicine",
];

export const DOSE_SUGGESTIONS = [
  "As prescribed by doctor",
  "5 ml",
  "10 ml",
  "1 tablet",
  "Custom amount",
];

export const WHEN_TO_GIVE_SUGGESTIONS = [
  "Morning",
  "Afternoon",
  "Evening",
  "Night",
  "As prescribed by doctor",
];

export const HEALTH_STAFF_SUGGESTIONS = [
  "Nurse Kavita Deshmukh",
  "Ms. Rekha Menon",
  "Dr. Sneha Patwardhan",
  "Mrs. Priya Nair",
  "Mr. Rajesh Kulkarni",
  "Admin Desk",
];

export const FIRST_AID_SUGGESTIONS = [
  "Cleaned with antiseptic and applied bandage",
  "Applied cold ice pack for 10 minutes",
  "Rested in nurse room under observation",
  "Provided drinking water in shade",
  "Moved to well-ventilated room",
  "Called parent / guardian for pickup",
];

export const INCIDENT_DESCRIPTION_SUGGESTIONS = [
  "Minor scrape / cut on playground",
  "Fall / bump near stairs or corridor",
  "Mild fever or headache",
  "Stomach discomfort after lunch",
  "Allergy symptom (sneezing / rash)",
  "Sports injury during PE period",
];

export const CHECKUP_REMARKS_SUGGESTIONS = [
  "Healthy growth; no concerns observed",
  "Balanced diet and hydration advised",
  "Dental follow-up recommended",
  "Vision re-check recommended",
  "Spectacle prescription up to date",
  "Allergy precautions reviewed",
];

export const PARENT_PERMISSION_OPTIONS = ["Yes", "No", "Not Yet Confirmed"];
export const MEDICATION_STATUSES = ["Not Given Yet", "Given", "Skipped", "Cancelled"];

export const MEDICATION_STATUS_STYLES = {
  "Not Given Yet": { tone: "amber", bg: "#FFFBEB", border: "#FDE68A", color: "#B45309" },
  Given: { tone: "success", bg: "#F0FDF4", border: "#BBF7D0", color: "#15803D" },
  Skipped: { tone: "red", bg: "#FEF2F2", border: "#FECACA", color: "#B91C1C" },
  Cancelled: { tone: "neutral", bg: "#F1F5F9", border: "#CBD5E1", color: "#475569" },
};

export function normalizePermission(med) {
  if (med?.parentPermission && PARENT_PERMISSION_OPTIONS.includes(med.parentPermission)) {
    return med.parentPermission;
  }
  return med?.parentConsent ? "Yes" : "Not Yet Confirmed";
}

export function normalizeMedStatus(status) {
  if (status === "Due") return "Not Given Yet";
  if (MEDICATION_STATUSES.includes(status)) return status;
  return "Not Given Yet";
}

export function hasAllergies(student) {
  const raw = String(student?.allergies || "").trim();
  if (!raw) return false;
  return raw.toLowerCase() !== "no known allergies";
}

export function calculateBmi(heightCm, weightKg) {
  const h = Number(heightCm);
  const w = Number(weightKg);
  if (!h || !w || h <= 0 || w <= 0) return { bmi: null, label: "—", tone: "neutral" };
  const meters = h / 100;
  const bmi = Number((w / (meters * meters)).toFixed(1));
  if (bmi < 14.5) return { bmi, label: "Underweight", tone: "amber" };
  if (bmi <= 21.5) return { bmi, label: "Normal", tone: "success" };
  if (bmi <= 24.9) return { bmi, label: "Overweight", tone: "amber" };
  return { bmi, label: "Obese", tone: "red" };
}

const INITIAL_STATE = {
  // 5 fictional demo students
  students: [
    {
      id: "hs-stu-1",
      academicYearId: "",
      academicYearName: "2026-2027",
      firstName: "Rohan",
      middleName: "Suresh",
      lastName: "Deshmukh",
      className: "Class 5",
      division: "A",
      dob: "2015-04-12",
      gender: "Male",
      bloodGroup: "B+",
      allergies: "Peanuts (Severe)",
      medicalHistory: "Mild childhood asthma; carries rescue inhaler during sports periods.",
      emergencyContactName: "Suresh Deshmukh",
      emergencyContactMobile: "9820112233",
    },
    {
      id: "hs-stu-2",
      academicYearId: "",
      academicYearName: "2026-2027",
      firstName: "Meera",
      middleName: "",
      lastName: "Nair",
      className: "Class 4",
      division: "B",
      dob: "2016-08-23",
      gender: "Female",
      bloodGroup: "O+",
      allergies: "",
      medicalHistory: "No chronic conditions. Annual vaccinations are up to date.",
      emergencyContactName: "Priya Nair",
      emergencyContactMobile: "9819223344",
    },
    {
      id: "hs-stu-3",
      academicYearId: "",
      academicYearName: "2026-2027",
      firstName: "Kabir",
      middleName: "Vikram",
      lastName: "Verma",
      className: "Class 6",
      division: "A",
      dob: "2014-01-30",
      gender: "Male",
      bloodGroup: "A+",
      allergies: "Dust & Pollen (Moderate)",
      medicalHistory: "Seasonal allergic rhinitis; uses mask during windy playground days.",
      emergencyContactName: "Vikram Verma",
      emergencyContactMobile: "9833445566",
    },
    {
      id: "hs-stu-4",
      academicYearId: "",
      academicYearName: "2026-2027",
      firstName: "Anvi",
      middleName: "Nikhil",
      lastName: "Joshi",
      className: "Class 3",
      division: "C",
      dob: "2017-06-15",
      gender: "Female",
      bloodGroup: "AB+",
      allergies: "Dairy / Milk (Moderate)",
      medicalHistory: "Lactose intolerance; follows a dairy-free lunchbox plan.",
      emergencyContactName: "Meenakshi Joshi",
      emergencyContactMobile: "9867556677",
    },
    {
      id: "hs-stu-5",
      academicYearId: "",
      academicYearName: "2026-2027",
      firstName: "Devansh",
      middleName: "",
      lastName: "Kulkarni",
      className: "Class 5",
      division: "B",
      dob: "2015-11-05",
      gender: "Male",
      bloodGroup: "B-",
      allergies: "Bee Stings (Mild)",
      medicalHistory: "Wears prescription spectacles; minor swelling after insect stings.",
      emergencyContactName: "Nitin Kulkarni",
      emergencyContactMobile: "9890778899",
    },
  ],

  // 5 demo check-up records
  checkups: [
    {
      id: "chk-1",
      studentId: "hs-stu-1",
      date: daysAgoIso(10),
      heightCm: 142,
      weightKg: 35.5,
      vision: "6/6",
      dental: "Good",
      remarks: "Healthy growth; asthma plan reviewed.",
    },
    {
      id: "chk-2",
      studentId: "hs-stu-2",
      date: daysAgoIso(8),
      heightCm: 134,
      weightKg: 30.2,
      vision: "6/6",
      dental: "Good",
      remarks: "Fit and active; no concerns.",
    },
    {
      id: "chk-3",
      studentId: "hs-stu-3",
      date: daysAgoIso(6),
      heightCm: 149,
      weightKg: 41.0,
      vision: "6/9",
      dental: "Minor Cavity",
      remarks: "Advised dental check-up soon.",
    },
    {
      id: "chk-4",
      studentId: "hs-stu-4",
      date: daysAgoIso(4),
      heightCm: 129,
      weightKg: 24.0,
      vision: "6/6",
      dental: "Good",
      remarks: "Slightly underweight; balanced diet advised.",
    },
    {
      id: "chk-5",
      studentId: "hs-stu-5",
      date: daysAgoIso(2),
      heightCm: 140,
      weightKg: 34.0,
      vision: "6/9 (with glasses)",
      dental: "Good",
      remarks: "Spectacle power checked and comfortable.",
    },
  ],

  // 5 demo medical incident records
  incidents: [
    {
      id: "inc-1",
      studentId: "hs-stu-1",
      date: TODAY,
      time: "10:25",
      whatHappened: "Scraped right knee on the football turf during PE class.",
      firstAid: "Cleaned with antiseptic solution and applied sterile bandage.",
      action: "Rested in nurse room for 20 minutes; returned to class.",
      parentInformed: true,
      status: "Resolved",
    },
    {
      id: "inc-2",
      studentId: "hs-stu-3",
      date: TODAY,
      time: "11:40",
      whatHappened: "Repeated sneezing and watery eyes near open classroom window.",
      firstAid: "Moved to nurse room and provided warm water.",
      action: "Kept under observation for 45 minutes.",
      parentInformed: true,
      status: "Monitoring",
    },
    {
      id: "inc-3",
      studentId: "hs-stu-4",
      date: daysAgoIso(2),
      time: "13:15",
      whatHappened: "Mild stomach cramps shortly after lunch break.",
      firstAid: "Given plain water and rest on sick bay cot.",
      action: "Checked lunchbox for dairy; discomfort settled.",
      parentInformed: true,
      status: "Resolved",
    },
    {
      id: "inc-4",
      studentId: "hs-stu-5",
      date: daysAgoIso(4),
      time: "09:50",
      whatHappened: "Tripped near corridor stairs and bumped left elbow.",
      firstAid: "Applied cold ice pack for 10 minutes.",
      action: "Full movement checked; no swelling noticed.",
      parentInformed: false,
      status: "Resolved",
    },
    {
      id: "inc-5",
      studentId: "hs-stu-2",
      date: daysAgoIso(6),
      time: "14:10",
      whatHappened: "Mild headache after afternoon assembly in the sun.",
      firstAid: "Cool compress and drinking water in shade.",
      action: "Rested 15 minutes; advised hydration.",
      parentInformed: false,
      status: "Open",
    },
  ],

  // 5 demo medication records (existing records preserved & enhanced with friendly labels)
  medications: [
    {
      id: "med-1",
      studentId: "hs-stu-1",
      medicine: "Salbutamol Inhaler",
      dose: "2 puffs (SOS)",
      time: "Morning (10:30)",
      parentConsent: true,
      parentPermission: "Yes",
      givenBy: "Nurse Kavita Deshmukh",
      actualDate: "",
      actualTime: "",
      status: "Not Given Yet",
      notes: "Use before heavy sports or if wheezing.",
    },
    {
      id: "med-2",
      studentId: "hs-stu-3",
      medicine: "Allergy Medicine (Cetirizine Syrup)",
      dose: "5 ml",
      time: "Afternoon (13:00)",
      parentConsent: true,
      parentPermission: "Yes",
      givenBy: "Nurse Kavita Deshmukh",
      actualDate: TODAY,
      actualTime: "13:05",
      status: "Given",
      notes: "Give after lunch for allergic rhinitis.",
    },
    {
      id: "med-3",
      studentId: "hs-stu-4",
      medicine: "Lactase Chewable Tablet",
      dose: "1 tablet",
      time: "Afternoon (12:15)",
      parentConsent: false,
      parentPermission: "Not Yet Confirmed",
      givenBy: "",
      actualDate: "",
      actualTime: "",
      status: "Not Given Yet",
      notes: "Waiting for parent confirmation.",
    },
    {
      id: "med-4",
      studentId: "hs-stu-5",
      medicine: "Other Medicine (Antihistamine Gel)",
      dose: "As prescribed by doctor",
      time: "As prescribed by doctor",
      parentConsent: false,
      parentPermission: "No",
      givenBy: "",
      actualDate: "",
      actualTime: "",
      status: "Not Given Yet",
      notes: "For insect bites only; permission not received.",
    },
    {
      id: "med-5",
      studentId: "hs-stu-2",
      medicine: "Vitamin D3 Drops",
      dose: "As prescribed by doctor",
      time: "Morning (09:30)",
      parentConsent: true,
      parentPermission: "Yes",
      givenBy: "Ms. Rekha Menon",
      actualDate: TODAY,
      actualTime: "09:35",
      status: "Given",
      notes: "Routine weekly supplement as advised.",
    },
  ],

  // 5 demo safety incidents (Phase 2)
  safetyIncidents: [
    {
      id: "saf-1",
      date: TODAY,
      time: "09:15",
      place: "West Wing Staircase — Floor 1",
      type: "Fall",
      peopleInvolved: "Ground floor cleaning staff, 2 Class 5 students",
      severity: "Medium",
      description: "Slippery patch left after morning mopping caused a near-slip near step 4.",
      actionTaken: "Placed wet-floor caution signs immediately and dried the steps thoroughly.",
      photoName: "staircase-caution.svg",
      photoDataUrl: makeDemoSvgPhoto("West Wing Staircase", "#EFF6FF", "#2563EB"),
      status: "Closed",
    },
    {
      id: "saf-2",
      date: daysAgoIso(1),
      time: "14:20",
      place: "Science Lab B — Storage Corner",
      type: "Fire",
      peopleInvolved: "Mr. Arun Sharma (Lab Asst.), Class 6-A",
      severity: "High",
      description: "Small spark observed from an overloaded power strip; breaker tripped automatically.",
      actionTaken: "Evacuated lab calmly, switched off main supply, and called electrician for inspection.",
      photoName: "lab-inspection.svg",
      photoDataUrl: makeDemoSvgPhoto("Science Lab Electrical Check", "#FEF2F2", "#DC2626"),
      status: "Under Review",
    },
    {
      id: "saf-3",
      date: daysAgoIso(3),
      time: "12:45",
      place: "Basketball Court",
      type: "Fight",
      peopleInvolved: "Two students from Class 6-A & Class 6-B",
      severity: "Medium",
      description: "Verbal argument during recess escalated into pushing over game rules.",
      actionTaken: "Separated by duty teacher, counselled both students, and logged meeting note.",
      photoName: "",
      photoDataUrl: "",
      status: "Closed",
    },
    {
      id: "saf-4",
      date: daysAgoIso(5),
      time: "07:55",
      place: "Main Gate — Bus Route #4 Drop Zone",
      type: "Bus",
      peopleInvolved: "Bus Driver Ramesh, Attendant Sunita",
      severity: "High",
      description: "Side indicator lamp stopped blinking during morning arrival rain.",
      actionTaken: "Bus pulled safely into side bay; spare vehicle arranged for afternoon route.",
      photoName: "bus-bay-check.svg",
      photoDataUrl: makeDemoSvgPhoto("Bus Route #4 Inspection", "#FFFBEB", "#D97706"),
      status: "Open",
    },
    {
      id: "saf-5",
      date: daysAgoIso(8),
      time: "15:10",
      place: "Playground East Fence",
      type: "Other",
      peopleInvolved: "Security Guard Mohan",
      severity: "Low",
      description: "Loose metal wire latch noticed on the service gate near sports storage.",
      actionTaken: "Cordoned off the gate temporarily and assigned maintenance repair work order.",
      photoName: "",
      photoDataUrl: "",
      status: "Open",
    },
  ],

  // 5 demo emergency notifications (Phase 2 — history is immutable)
  notifications: [
    {
      id: "ntf-1",
      date: TODAY,
      sentAt: `${TODAY} 10:40`,
      targetType: "Student's Parent",
      studentId: "hs-stu-1",
      targetLabel: "Rohan Suresh Deshmukh (Class 5 · Div A)",
      templateTitle: "Minor Incident Alert",
      subject: "Minor Incident Reported — First Aid Given",
      message: "Dear Guardian, Rohan Deshmukh scraped his right knee during PE. Our nurse cleaned and bandaged the scrape; he is comfortable and back in class.",
      sentBy: "Admin Desk",
      status: "Demo Logged",
    },
    {
      id: "ntf-2",
      date: TODAY,
      sentAt: `${TODAY} 11:55`,
      targetType: "Student's Parent",
      studentId: "hs-stu-3",
      targetLabel: "Kabir Vikram Verma (Class 6 · Div A)",
      templateTitle: "Medical Check-in",
      subject: "Health Room Observation Update",
      message: "Dear Guardian, Kabir Verma is resting in the nurse room due to dust allergy symptoms. He is stable and monitored closely.",
      sentBy: "Nurse Kavita",
      status: "Demo Logged",
    },
    {
      id: "ntf-3",
      date: daysAgoIso(1),
      sentAt: `${daysAgoIso(1)} 14:35`,
      targetType: "Staff",
      studentId: "",
      targetLabel: "Teaching Staff",
      templateTitle: "Campus Safety Drill / Alert",
      subject: "Science Lab B Closed for Maintenance",
      message: "Please note that Science Lab B is temporarily closed for electrical inspection. Move scheduled practical classes to Lab A until further notice.",
      sentBy: "Admin Desk",
      status: "Demo Logged",
    },
    {
      id: "ntf-4",
      date: daysAgoIso(3),
      sentAt: `${daysAgoIso(3)} 09:20`,
      targetType: "Class",
      studentId: "",
      targetLabel: "Class 5",
      templateTitle: "Allergy Precaution",
      subject: "Peanut-Free Classroom Reminder",
      message: "Friendly reminder for Class 5 families: please avoid sending peanut-based snacks for class activities to keep all students safe.",
      sentBy: "Class Coordinator",
      status: "Demo Logged",
    },
    {
      id: "ntf-5",
      date: daysAgoIso(5),
      sentAt: `${daysAgoIso(5)} 08:10`,
      targetType: "Staff",
      studentId: "",
      targetLabel: "Bus Drivers & Attendants",
      templateTitle: "Campus Safety Drill / Alert",
      subject: "Pre-Trip Vehicle Safety Check",
      message: "All drivers are requested to verify indicators, wipers, and first-aid kits before afternoon dispersal due to wet road conditions.",
      sentBy: "Transport Desk",
      status: "Demo Logged",
    },
  ],
};

let state = INITIAL_STATE;
const listeners = new Set();
let idCounter = 1;

function nextId(prefix) {
  return `${prefix}-${Date.now()}-${idCounter++}`;
}

function emit() {
  for (const listener of listeners) listener(state);
}

function updateState(updater) {
  state = updater(state);
  emit();
}

export const healthActions = {
  addStudent(data) {
    const fullName = String(data.studentName || [data.firstName, data.middleName, data.lastName].filter(Boolean).join(" ")).trim();
    const parts = fullName.split(/\s+/).filter(Boolean);
    const firstName = String(data.firstName || parts[0] || "").trim();
    const lastName = String(data.lastName || (parts.length > 1 ? parts[parts.length - 1] : "")).trim();
    const middleName = String(data.middleName ?? (parts.length > 2 ? parts.slice(1, -1).join(" ") : "")).trim();
    const student = {
      id: nextId("hs-stu"),
      academicYearId: String(data.academicYearId || "").trim(),
      academicYearName: String(data.academicYearName || "").trim(),
      studentName: fullName,
      firstName,
      middleName,
      lastName,
      className: String(data.className || "").trim(),
      division: String(data.division || "").trim(),
      dob: String(data.dob || "").trim(),
      gender: String(data.gender || "").trim(),
      bloodGroup: String(data.bloodGroup || "").trim(),
      allergies: String(data.allergies || "").trim(),
      medicalHistory: String(data.medicalHistory || "").trim(),
      emergencyContactName: String(data.emergencyContactName || "").trim(),
      emergencyContactMobile: String(data.emergencyContactMobile || "").trim(),
    };
    updateState((prev) => ({
      ...prev,
      students: [student, ...prev.students],
    }));
    return { ok: true, record: student };
  },

  updateStudent(studentId, patch) {
    let updated = null;
    updateState((prev) => ({
      ...prev,
      students: prev.students.map((s) => {
        if (s.id !== studentId) return s;
        const fullName = String(patch.studentName ?? ([patch.firstName ?? s.firstName, patch.middleName ?? s.middleName, patch.lastName ?? s.lastName].filter(Boolean).join(" "))).trim();
        const parts = fullName.split(/\s+/).filter(Boolean);
        updated = {
          ...s,
          academicYearId: String(patch.academicYearId ?? s.academicYearId ?? "").trim(),
          academicYearName: String(patch.academicYearName ?? s.academicYearName ?? "").trim(),
          studentName: fullName,
          firstName: String(patch.firstName ?? parts[0] ?? s.firstName).trim(),
          middleName: String(patch.middleName ?? (parts.length > 2 ? parts.slice(1, -1).join(" ") : "")).trim(),
          lastName: String(patch.lastName ?? (parts.length > 1 ? parts[parts.length - 1] : "")).trim(),
          className: String(patch.className ?? s.className).trim(),
          division: String(patch.division ?? s.division).trim(),
          dob: String(patch.dob ?? s.dob).trim(),
          gender: String(patch.gender ?? s.gender).trim(),
          bloodGroup: String(patch.bloodGroup ?? s.bloodGroup).trim(),
          allergies: String(patch.allergies ?? s.allergies).trim(),
          medicalHistory: String(patch.medicalHistory ?? s.medicalHistory).trim(),
          emergencyContactName: String(patch.emergencyContactName ?? s.emergencyContactName).trim(),
          emergencyContactMobile: String(patch.emergencyContactMobile ?? s.emergencyContactMobile).trim(),
        };
        return updated;
      }),
    }));
    return { ok: Boolean(updated), record: updated };
  },

  addCheckup(data) {
    const record = {
      id: nextId("chk"),
      studentId: data.studentId,
      date: data.date,
      heightCm: Number(data.heightCm),
      weightKg: Number(data.weightKg),
      vision: String(data.vision || "6/6").trim(),
      dental: String(data.dental || "Good").trim(),
      remarks: String(data.remarks || "").trim(),
    };
    updateState((prev) => ({
      ...prev,
      checkups: [record, ...prev.checkups],
    }));
    return { ok: true, record };
  },

  updateCheckup(checkupId, patch) {
    let updated = null;
    updateState((prev) => ({
      ...prev,
      checkups: prev.checkups.map((c) => {
        if (c.id !== checkupId) return c;
        updated = {
          ...c,
          studentId: patch.studentId ?? c.studentId,
          date: patch.date ?? c.date,
          heightCm: Number(patch.heightCm ?? c.heightCm),
          weightKg: Number(patch.weightKg ?? c.weightKg),
          vision: String(patch.vision ?? c.vision).trim(),
          dental: String(patch.dental ?? c.dental).trim(),
          remarks: String(patch.remarks ?? c.remarks).trim(),
        };
        return updated;
      }),
    }));
    return { ok: Boolean(updated), record: updated };
  },

  addIncident(data) {
    const record = {
      id: nextId("inc"),
      studentId: data.studentId,
      date: data.date,
      time: data.time,
      whatHappened: String(data.whatHappened || "").trim(),
      firstAid: String(data.firstAid || "").trim(),
      action: String(data.action || "").trim(),
      parentInformed: Boolean(data.parentInformed),
      status: data.status || "Open",
    };
    updateState((prev) => ({
      ...prev,
      incidents: [record, ...prev.incidents],
    }));
    return { ok: true, record };
  },

  updateIncident(incidentId, patch) {
    let updated = null;
    updateState((prev) => ({
      ...prev,
      incidents: prev.incidents.map((inc) => {
        if (inc.id !== incidentId) return inc;
        updated = {
          ...inc,
          studentId: patch.studentId ?? inc.studentId,
          date: patch.date ?? inc.date,
          time: patch.time ?? inc.time,
          whatHappened: String(patch.whatHappened ?? inc.whatHappened).trim(),
          firstAid: String(patch.firstAid ?? inc.firstAid).trim(),
          action: String(patch.action ?? inc.action).trim(),
          parentInformed: patch.parentInformed !== undefined ? Boolean(patch.parentInformed) : inc.parentInformed,
          status: patch.status ?? inc.status,
        };
        return updated;
      }),
    }));
    return { ok: Boolean(updated), record: updated };
  },

  addMedication(data) {
    const parentPermission = PARENT_PERMISSION_OPTIONS.includes(data.parentPermission)
      ? data.parentPermission
      : data.parentConsent
      ? "Yes"
      : "Not Yet Confirmed";
    const consent = parentPermission === "Yes";
    const requestedStatus = normalizeMedStatus(data.status || "Not Given Yet");
    if (requestedStatus === "Given" && !consent) {
      return {
        ok: false,
        error: "Parent permission must be Yes before setting status to Given.",
      };
    }
    const record = {
      id: nextId("med"),
      studentId: data.studentId,
      medicine: String(data.medicine || "").trim(),
      dose: String(data.dose || "").trim(),
      time: String(data.time || "").trim(),
      parentConsent: consent,
      parentPermission,
      givenBy: String(data.givenBy || "").trim(),
      actualDate: requestedStatus === "Given" ? String(data.actualDate || getTodayIso()) : "",
      actualTime: requestedStatus === "Given" ? String(data.actualTime || "") : "",
      status: requestedStatus,
      notes: String(data.notes || "").trim(),
    };
    updateState((prev) => ({
      ...prev,
      medications: [record, ...prev.medications],
    }));
    return { ok: true, record };
  },

  updateMedication(medId, patch) {
    const existing = state.medications.find((m) => m.id === medId);
    if (!existing) return { ok: false, error: "Medication record not found." };
    const parentPermission =
      patch.parentPermission !== undefined && PARENT_PERMISSION_OPTIONS.includes(patch.parentPermission)
        ? patch.parentPermission
        : patch.parentConsent !== undefined
        ? patch.parentConsent
          ? "Yes"
          : "No"
        : normalizePermission(existing);
    const consent = parentPermission === "Yes";
    const requestedStatus =
      patch.status !== undefined ? normalizeMedStatus(patch.status) : normalizeMedStatus(existing.status);
    if (requestedStatus === "Given" && !consent) {
      return {
        ok: false,
        error: "Parent permission must be Yes before setting status to Given.",
      };
    }
    let updated = null;
    updateState((prev) => ({
      ...prev,
      medications: prev.medications.map((m) => {
        if (m.id !== medId) return m;
        updated = {
          ...m,
          studentId: patch.studentId ?? m.studentId,
          medicine: String(patch.medicine ?? m.medicine).trim(),
          dose: String(patch.dose ?? m.dose).trim(),
          time: String(patch.time ?? m.time).trim(),
          parentConsent: consent,
          parentPermission,
          givenBy: String(patch.givenBy ?? m.givenBy).trim(),
          actualDate: requestedStatus === "Given" ? String(patch.actualDate ?? m.actualDate ?? getTodayIso()) : "",
          actualTime: requestedStatus === "Given" ? String(patch.actualTime ?? m.actualTime ?? "") : "",
          status: requestedStatus,
          notes: String(patch.notes ?? m.notes).trim(),
        };
        return updated;
      }),
    }));
    return { ok: Boolean(updated), record: updated };
  },

  markMedicationGiven(medId, givenBy = "Nurse Kavita Deshmukh") {
    const existing = state.medications.find((m) => m.id === medId);
    if (!existing) return { ok: false, error: "Medication record not found." };
    if (normalizePermission(existing) !== "Yes") {
      return {
        ok: false,
        error: "Cannot mark as Given unless parent permission is Yes.",
      };
    }
    return healthActions.updateMedication(medId, {
      status: "Given",
      givenBy: givenBy || existing.givenBy || "Nurse Kavita Deshmukh",
      actualDate: getTodayIso(),
    });
  },

  // Phase 2: Safety Incidents CRUD
  addSafetyIncident(data) {
    const record = {
      id: nextId("saf"),
      date: String(data.date || getTodayIso()),
      time: String(data.time || "").trim(),
      place: String(data.place || "").trim(),
      type: SAFETY_TYPES.includes(data.type) ? data.type : "Other",
      peopleInvolved: String(data.peopleInvolved || "").trim(),
      severity: SAFETY_SEVERITIES.includes(data.severity) ? data.severity : "Medium",
      description: String(data.description || "").trim(),
      actionTaken: String(data.actionTaken || "").trim(),
      photoName: String(data.photoName || "").trim(),
      photoDataUrl: String(data.photoDataUrl || ""),
      status: SAFETY_STATUSES.includes(data.status) ? data.status : "Open",
    };
    updateState((prev) => ({
      ...prev,
      safetyIncidents: [record, ...prev.safetyIncidents],
    }));
    return { ok: true, record };
  },

  updateSafetyIncident(id, patch) {
    let updated = null;
    updateState((prev) => ({
      ...prev,
      safetyIncidents: prev.safetyIncidents.map((item) => {
        if (item.id !== id) return item;
        updated = {
          ...item,
          date: String(patch.date ?? item.date),
          time: String(patch.time ?? item.time).trim(),
          place: String(patch.place ?? item.place).trim(),
          type: SAFETY_TYPES.includes(patch.type) ? patch.type : item.type,
          peopleInvolved: String(patch.peopleInvolved ?? item.peopleInvolved).trim(),
          severity: SAFETY_SEVERITIES.includes(patch.severity) ? patch.severity : item.severity,
          description: String(patch.description ?? item.description).trim(),
          actionTaken: String(patch.actionTaken ?? item.actionTaken).trim(),
          photoName: patch.photoName !== undefined ? String(patch.photoName).trim() : item.photoName,
          photoDataUrl: patch.photoDataUrl !== undefined ? String(patch.photoDataUrl) : item.photoDataUrl,
          status: SAFETY_STATUSES.includes(patch.status) ? patch.status : item.status,
        };
        return updated;
      }),
    }));
    return { ok: Boolean(updated), record: updated };
  },

  // Phase 2: Emergency Notifications (append-only; sent history cannot be edited)
  addNotification(data) {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10);
    const timeStr = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const record = {
      id: nextId("ntf"),
      date: dateStr,
      sentAt: `${dateStr} ${timeStr}`,
      targetType: NOTIFICATION_TARGET_TYPES.includes(data.targetType) ? data.targetType : "Staff",
      studentId: String(data.studentId || ""),
      targetLabel: String(data.targetLabel || "").trim(),
      templateTitle: String(data.templateTitle || "Custom Alert").trim(),
      subject: String(data.subject || "").trim(),
      message: String(data.message || "").trim(),
      sentBy: String(data.sentBy || "Admin Desk").trim(),
      status: "Demo Logged",
    };
    updateState((prev) => ({
      ...prev,
      notifications: [record, ...prev.notifications],
    }));
    return { ok: true, record };
  },
};

export function useHealthSafetyStore() {
  const [snapshot, setSnapshot] = useState(state);
  useEffect(() => {
    const listener = (next) => setSnapshot(next);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return snapshot;
}
