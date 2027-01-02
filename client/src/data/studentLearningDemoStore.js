/**
 * Shared Demo Store for Student Login:
 *  - Study Materials
 *  - Learning Progress
 *  - Assignments
 *  - Quizzes
 *
 * FRONTEND UI ONLY. Uses the exact Phase 6 subjects & teachers.
 * Persists demo actions (viewed materials, submitted assignments, quiz attempts)
 * in localStorage so Learning Progress counts & charts always match!
 */

import { PHASE6_SUBJECTS, SUBJECT_BY_ID } from "./studentPhase6DemoStore.js";

const STORAGE_KEY = "ps_student_learning_demo_v2";
const CHANGE_EVENT = "ps:student-learning-demo-change";

export const LEARNING_DEFAULT_STUDENT = Object.freeze({
  studentName: "Rahul Sharma",
  admissionNo: "ADM-2026-001",
  academicYear: "2026–27",
  className: "5",
  section: "A",
  rollNo: "12",
});

export function resolveLearningStudent(selectedApp = null, studentSession = null) {
  return {
    ...LEARNING_DEFAULT_STUDENT,
    studentName: selectedApp?.applicantName || studentSession?.fullName || LEARNING_DEFAULT_STUDENT.studentName,
    admissionNo: selectedApp?.applicationNo || selectedApp?.admissionNo || LEARNING_DEFAULT_STUDENT.admissionNo,
    academicYear: selectedApp?.academicYear || LEARNING_DEFAULT_STUDENT.academicYear,
    className: selectedApp?.className || LEARNING_DEFAULT_STUDENT.className,
    section: selectedApp?.section || LEARNING_DEFAULT_STUDENT.section,
  };
}

export const LEARNING_SUBJECTS = PHASE6_SUBJECTS;

const SEED_MATERIALS = [
  {
    id: "mat-1",
    title: "Fractions & Decimals — Concept Notes",
    subjectId: "math",
    type: "PDF Notes",
    date: "2026-12-18",
    description: "Step-by-step guide covering equivalent fractions, conversion to decimals, and solved word problems.",
    duration: "12 pages",
    sampleContent: "UNIT 5: FRACTIONS & DECIMALS\n\n1. Equivalent Fractions: Multiply or divide numerator and denominator by the same non-zero number.\n2. Converting to Decimals: 1/2 = 0.5, 1/4 = 0.25, 3/4 = 0.75.\n3. Practice: Solve Exercise 5.2 (Q1 to Q10).",
    viewed: true,
    viewedAt: "2026-12-19",
  },
  {
    id: "mat-2",
    title: "Human Digestive System — Visual Explanation",
    subjectId: "sci",
    type: "Video Lesson",
    date: "2026-12-20",
    description: "Animated walkthrough of digestion stages from mouth to intestine with labeled diagram summary.",
    duration: "14 mins",
    sampleContent: "VIDEO LESSON SUMMARY: HUMAN DIGESTIVE SYSTEM\n\nKey organs: Mouth -> Food Pipe -> Stomach -> Small Intestine -> Large Intestine.\nRemember: Digestion starts in the mouth with saliva.",
    viewed: true,
    viewedAt: "2026-12-21",
  },
  {
    id: "mat-3",
    title: "Active & Passive Voice — Practice Worksheet",
    subjectId: "eng",
    type: "Worksheet",
    date: "2026-12-22",
    description: "20 grammar transformation exercises with answer key hints for Unit Test 2 preparation.",
    duration: "4 pages",
    sampleContent: "WORKSHEET: ACTIVE & PASSIVE VOICE\n\nChange into passive voice:\n1. Rahul reads a storybook.\n2. The teacher praised the students.\n3. She completed the homework.",
    viewed: true,
    viewedAt: "2026-12-23",
  },
  {
    id: "mat-4",
    title: "Indian Freedom Movement — Timeline Slides",
    subjectId: "sst",
    type: "Presentation",
    date: "2026-12-24",
    description: "Key historical milestones from 1857 to 1947 organized chronologically for quick revision.",
    duration: "18 slides",
    sampleContent: "SLIDE DECK: INDIAN FREEDOM MOVEMENT\n\n1857: First War of Independence\n1919: Jallianwala Bagh\n1930: Dandi March\n1942: Quit India Movement\n1947: Independence Day",
    viewed: false,
    viewedAt: "",
  },
  {
    id: "mat-5",
    title: "हिंदी व्याकरण — समास एवं मुहावरे",
    subjectId: "hin",
    type: "PDF Notes",
    date: "2026-12-26",
    description: "महत्वपूर्ण समास के प्रकार, उदाहरण और परीक्षा में पूछे जाने वाले प्रमुख मुहावरों की सूची।",
    duration: "8 pages",
    sampleContent: "हिंदी व्याकरण नोट्स (कक्षा 5)\n\nसमास के मुख्य भेद और उनके सरल उदाहरण।",
    viewed: true,
    viewedAt: "2026-12-27",
  },
  {
    id: "mat-6",
    title: "Introduction to Flowcharts & Logic",
    subjectId: "cs",
    type: "Presentation",
    date: "2026-12-28",
    description: "Standard flowchart symbols (Start/Stop, Process, Decision, Input/Output) with 3 lab examples.",
    duration: "10 slides",
    sampleContent: "FLOWCHART SYMBOLS\n\nOval: Start / Stop\nParallelogram: Input / Output\nRectangle: Process\nDiamond: Decision (Yes/No)",
    viewed: false,
    viewedAt: "",
  },
];

const SEED_ASSIGNMENTS = [
  {
    id: "asg-1",
    title: "Fraction Word Problems Set B",
    subjectId: "math",
    assignedDate: "2026-12-10",
    dueDate: "2026-12-18",
    maxMarks: 20,
    marksObtained: 18,
    status: "Evaluated",
    description: "Solve all 10 word problems neatly showing step-by-step working.",
    submissionText: "Completed Q1–Q10 with LCM and simplification steps.",
    submissionFile: "rahul_math_set_b.pdf",
    submittedAt: "2026-12-17",
    remarks: "Neat presentation and accurate steps. Minor rounding slip in Q9.",
  },
  {
    id: "asg-2",
    title: "States of Matter Lab Chart",
    subjectId: "sci",
    assignedDate: "2026-12-14",
    dueDate: "2026-12-22",
    maxMarks: 20,
    marksObtained: 19,
    status: "Evaluated",
    description: "Prepare a comparison chart of solids, liquids, and gases with particle diagrams.",
    submissionText: "Submitted A4 chart photo with real-life examples.",
    submissionFile: "states_of_matter_chart.png",
    submittedAt: "2026-12-20",
    remarks: "Excellent diagrams and very clear labeling.",
  },
  {
    id: "asg-3",
    title: "Essay: My Favourite Festival",
    subjectId: "eng",
    assignedDate: "2026-12-19",
    dueDate: "2026-12-29",
    maxMarks: 15,
    marksObtained: null,
    status: "Submitted",
    description: "Write a 200-word essay describing how your family celebrates your favourite festival.",
    submissionText: "Uploaded essay on Diwali celebrations with family traditions.",
    submissionFile: "my_favourite_festival.pdf",
    submittedAt: "2026-12-28",
    remarks: "Received. Awaiting teacher evaluation.",
  },
  {
    id: "asg-4",
    title: "Map Work: Major Rivers of India",
    subjectId: "sst",
    assignedDate: "2026-12-23",
    dueDate: "2027-01-08",
    maxMarks: 15,
    marksObtained: null,
    status: "Pending",
    description: "Mark Ganga, Yamuna, Brahmaputra, Godavari, Krishna, and Narmada on an outline map of India.",
    submissionText: "",
    submissionFile: "",
    submittedAt: "",
    remarks: "",
  },
  {
    id: "asg-5",
    title: "पत्र लेखन — मित्र को जन्मदिन का निमंत्रण",
    subjectId: "hin",
    assignedDate: "2026-12-26",
    dueDate: "2027-01-10",
    maxMarks: 10,
    marksObtained: null,
    status: "Pending",
    description: "अपने मित्र को जन्मदिन समारोह के लिए एक औपचारिक या अनौपचारिक पत्र लिखें।",
    submissionText: "",
    submissionFile: "",
    submittedAt: "",
    remarks: "",
  },
  {
    id: "asg-6",
    title: "Design a Simple Even-Odd Flowchart",
    subjectId: "cs",
    assignedDate: "2026-12-27",
    dueDate: "2027-01-12",
    maxMarks: 15,
    marksObtained: null,
    status: "Pending",
    description: "Draw a flowchart that accepts a number and prints whether it is Even or Odd.",
    submissionText: "",
    submissionFile: "",
    submittedAt: "",
    remarks: "",
  },
];

const SEED_QUIZZES = [
  {
    id: "qz-1",
    title: "Fractions Quick Check",
    subjectId: "math",
    date: "2026-12-15",
    durationMinutes: 5,
    totalMarks: 5,
    status: "Completed",
    score: 4,
    completedAt: "2026-12-15",
    description: "Practice MCQ quiz on basic fraction operations and comparisons.",
    questions: [
      { id: "q1", text: "What is 1/2 + 1/4?", options: ["1/6", "3/4", "2/4", "1"], answer: 1 },
      { id: "q2", text: "Which fraction is equivalent to 2/3?", options: ["4/6", "3/6", "2/6", "5/6"], answer: 0 },
      { id: "q3", text: "Convert 3/4 to decimal.", options: ["0.25", "0.50", "0.75", "1.25"], answer: 2 },
      { id: "q4", text: "Which is greater?", options: ["1/5", "1/2", "1/8", "1/10"], answer: 1 },
      { id: "q5", text: "What is 5/5 equal to?", options: ["0", "5", "1", "10"], answer: 2 },
    ],
    answers: [1, 0, 2, 1, 0],
  },
  {
    id: "qz-2",
    title: "Digestive System Revision Quiz",
    subjectId: "sci",
    date: "2026-12-21",
    durationMinutes: 5,
    totalMarks: 5,
    status: "Completed",
    score: 5,
    completedAt: "2026-12-21",
    description: "Check your understanding of digestive organs and healthy eating.",
    questions: [
      { id: "q1", text: "Where does digestion begin?", options: ["Stomach", "Mouth", "Heart", "Lungs"], answer: 1 },
      { id: "q2", text: "Which liquid in the mouth softens food?", options: ["Water", "Saliva", "Blood", "Oil"], answer: 1 },
      { id: "q3", text: "Most nutrients are absorbed in the:", options: ["Small intestine", "Food pipe", "Teeth", "Nose"], answer: 0 },
      { id: "q4", text: "Which organ pumps blood?", options: ["Brain", "Stomach", "Heart", "Kidney"], answer: 2 },
      { id: "q5", text: "Drinking clean water helps digestion.", options: ["True", "False", "Sometimes", "Never"], answer: 0 },
    ],
    answers: [1, 1, 0, 2, 0],
  },
  {
    id: "qz-3",
    title: "English Grammar: Parts of Speech",
    subjectId: "eng",
    date: "2027-01-02",
    durationMinutes: 5,
    totalMarks: 5,
    status: "Available",
    score: null,
    completedAt: "",
    description: "Timed 5-question practice quiz covering nouns, verbs, adjectives, and tenses.",
    questions: [
      { id: "q1", text: "Identify the verb: 'The birds sing sweetly.'", options: ["birds", "sing", "sweetly", "The"], answer: 1 },
      { id: "q2", text: "Choose the adjective: 'She wore a blue dress.'", options: ["She", "wore", "blue", "dress"], answer: 2 },
      { id: "q3", text: "Plural form of 'child' is:", options: ["childs", "children", "childes", "childer"], answer: 1 },
      { id: "q4", text: "Past tense of 'go' is:", options: ["goed", "goes", "went", "going"], answer: 2 },
      { id: "q5", text: "Opposite of 'ancient' is:", options: ["old", "modern", "past", "early"], answer: 1 },
    ],
    answers: [],
  },
  {
    id: "qz-4",
    title: "Indian Geography: Rivers & Mountains",
    subjectId: "sst",
    date: "2027-01-03",
    durationMinutes: 5,
    totalMarks: 4,
    status: "Available",
    score: null,
    completedAt: "",
    description: "Short practice test on major rivers and mountain ranges of India.",
    questions: [
      { id: "q1", text: "Which is the longest river flowing through India?", options: ["Yamuna", "Ganga", "Kaveri", "Tapi"], answer: 1 },
      { id: "q2", text: "The highest mountain range in the north is:", options: ["Aravalli", "Himalayas", "Nilgiri", "Satpura"], answer: 1 },
      { id: "q3", text: "The capital of India is:", options: ["Mumbai", "Kolkata", "New Delhi", "Chennai"], answer: 2 },
      { id: "q4", text: "Which ocean lies to the south of India?", options: ["Pacific", "Atlantic", "Indian Ocean", "Arctic"], answer: 2 },
    ],
    answers: [],
  },
  {
    id: "qz-5",
    title: "Computer Basics & Flowcharts",
    subjectId: "cs",
    date: "2027-01-04",
    durationMinutes: 4,
    totalMarks: 4,
    status: "Available",
    score: null,
    completedAt: "",
    description: "Quick MCQ revision on input/output devices and flowchart symbols.",
    questions: [
      { id: "q1", text: "Which shape shows Start/Stop in a flowchart?", options: ["Square", "Oval", "Diamond", "Triangle"], answer: 1 },
      { id: "q2", text: "Which symbol is used for a Decision?", options: ["Oval", "Rectangle", "Diamond", "Arrow"], answer: 2 },
      { id: "q3", text: "Which of these is an input device?", options: ["Monitor", "Printer", "Keyboard", "Speaker"], answer: 2 },
      { id: "q4", text: "CPU stands for:", options: ["Central Processing Unit", "Computer Power Unit", "Control Program Utility", "Central Print Unit"], answer: 0 },
    ],
    answers: [],
  },
];

function hydrate(item) {
  const sub = SUBJECT_BY_ID[item.subjectId];
  return {
    ...item,
    subjectName: sub?.name || item.subjectId,
    teacher: sub?.teacher || "",
    subjectColor: sub?.color || "#2563eb",
    subjectBg: sub?.bg || "#eff6ff",
  };
}

function getInitialState() {
  return {
    materials: SEED_MATERIALS.map(hydrate),
    assignments: SEED_ASSIGNMENTS.map(hydrate),
    quizzes: SEED_QUIZZES.map(hydrate),
  };
}

export function loadLearningDemoState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.materials) && Array.isArray(parsed.assignments) && Array.isArray(parsed.quizzes)) {
        return parsed;
      }
    }
  } catch {
    // ignore storage read error
  }
  return getInitialState();
}

function saveState(next) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore storage write error
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function subscribeLearningDemoState(listener) {
  const onEvt = () => listener(loadLearningDemoState());
  const onStorage = (e) => {
    if (e.key === STORAGE_KEY) onEvt();
  };
  window.addEventListener(CHANGE_EVENT, onEvt);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onEvt);
    window.removeEventListener("storage", onStorage);
  };
}

export function markMaterialViewed(materialId) {
  const current = loadLearningDemoState();
  const today = "2027-01-02";
  const next = {
    ...current,
    materials: current.materials.map((m) =>
      m.id === materialId && !m.viewed ? { ...m, viewed: true, viewedAt: today } : m
    ),
  };
  saveState(next);
  return next;
}

export function submitDemoAssignment(assignmentId, { text, fileName }) {
  const current = loadLearningDemoState();
  const today = "2027-01-02";
  const next = {
    ...current,
    assignments: current.assignments.map((a) =>
      a.id === assignmentId
        ? {
            ...a,
            status: "Submitted",
            submissionText: text || "Demo submission uploaded.",
            submissionFile: fileName || "demo_assignment_submission.pdf",
            submittedAt: today,
            remarks: "Submitted (Demo) — awaiting teacher evaluation.",
          }
        : a
    ),
  };
  saveState(next);
  return next;
}

export function submitDemoQuiz(quizId, answers) {
  const current = loadLearningDemoState();
  const today = "2027-01-02";
  let score = 0;
  const next = {
    ...current,
    quizzes: current.quizzes.map((q) => {
      if (q.id !== quizId) return q;
      score = q.questions.reduce((acc, item, idx) => acc + (answers[idx] === item.answer ? 1 : 0), 0);
      return {
        ...q,
        status: "Completed",
        answers,
        score,
        completedAt: today,
      };
    }),
  };
  saveState(next);
  return { state: next, score };
}

export function computeLearningProgress(state) {
  const matTotal = state.materials.length;
  const matDone = state.materials.filter((m) => m.viewed).length;
  const asgTotal = state.assignments.length;
  const asgDone = state.assignments.filter((a) => a.status !== "Pending").length;
  const qzTotal = state.quizzes.length;
  const qzDone = state.quizzes.filter((q) => q.status === "Completed").length;

  const totalWork = matTotal + asgTotal + qzTotal;
  const completedWork = matDone + asgDone + qzDone;
  const pendingWork = Math.max(0, totalWork - completedWork);
  const overallPct = totalWork > 0 ? Math.round((completedWork / totalWork) * 100) : 0;

  const subjectStats = LEARNING_SUBJECTS.map((sub) => {
    const m = state.materials.filter((x) => x.subjectId === sub.id);
    const a = state.assignments.filter((x) => x.subjectId === sub.id);
    const q = state.quizzes.filter((x) => x.subjectId === sub.id);
    const total = m.length + a.length + q.length;
    const done =
      m.filter((x) => x.viewed).length +
      a.filter((x) => x.status !== "Pending").length +
      q.filter((x) => x.status === "Completed").length;
    return {
      subjectId: sub.id,
      subject: sub.name,
      completed: done,
      pending: Math.max(0, total - done),
      total,
      percentage: total > 0 ? Math.round((done / total) * 100) : 0,
      color: sub.color,
    };
  });

  // Consistent weekly trend leading up to current completedWork count
  const weeklyTrend = [
    { week: "Week 1", completed: Math.max(1, Math.round(completedWork * 0.25)) },
    { week: "Week 2", completed: Math.max(2, Math.round(completedWork * 0.5)) },
    { week: "Week 3", completed: Math.max(3, Math.round(completedWork * 0.78)) },
    { week: "This Week", completed: completedWork },
  ];

  const recentActivity = [
    ...state.materials
      .filter((m) => m.viewed && m.viewedAt)
      .map((m) => ({ id: `act-${m.id}`, kind: "Study Material", title: `Viewed: ${m.title}`, subject: m.subjectName, date: m.viewedAt })),
    ...state.assignments
      .filter((a) => a.submittedAt)
      .map((a) => ({ id: `act-${a.id}`, kind: "Assignment", title: `${a.status}: ${a.title}`, subject: a.subjectName, date: a.submittedAt })),
    ...state.quizzes
      .filter((q) => q.status === "Completed" && q.completedAt)
      .map((q) => ({ id: `act-${q.id}`, kind: "Quiz", title: `Completed: ${q.title} (${q.score}/${q.totalMarks})`, subject: q.subjectName, date: q.completedAt })),
  ]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);

  return {
    matTotal,
    matDone,
    asgTotal,
    asgDone,
    qzTotal,
    qzDone,
    totalWork,
    completedWork,
    pendingWork,
    overallPct,
    subjectStats,
    weeklyTrend,
    recentActivity,
  };
}

export function formatLearningDate(iso) {
  if (!iso) return "—";
  try {
    return new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  } catch {
    return String(iso);
  }
}
