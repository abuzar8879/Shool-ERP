/**
 * Shared academic teacher identities for the frontend demo.
 * Academic IDs stay stable; linked personal and employment fields are read from HRMS mock records.
 */

import { MOCK_STAFF } from "./hrmsMockData.js";
import { TEACHER_EMPLOYEE_LINKS } from "./teacherEmployeeLinks.js";

const STORAGE_KEY = "ps_demo_teachers_v1";
const listeners = new Set();

const DEMO_TEACHERS = [
  { id: "tch-001", employeeId: "EMP-001", name: "Priya Shah", department: "Languages", email: "priya.shah@example.com", mobile: "9820011001", branchId: "main-campus", status: "Active", photoUrl: "" },
  { id: "tch-002", employeeId: "EMP-002", name: "Rakesh Kulkarni", department: "Mathematics", email: "rakesh.kulkarni@example.com", mobile: "9820011002", branchId: "main-campus", status: "Active", photoUrl: "" },
  { id: "tch-003", employeeId: "EMP-003", name: "Meena Deshmukh", department: "Science", email: "meena.deshmukh@example.com", mobile: "9820011003", branchId: "main-campus", status: "Active", photoUrl: "" },
  { id: "tch-004", employeeId: "EMP-004", name: "Sunita Joshi", department: "Languages", email: "sunita.joshi@example.com", mobile: "9820011004", branchId: "main-campus", status: "Active", photoUrl: "" },
  { id: "tch-005", employeeId: "EMP-005", name: "Anjali Patil", department: "Primary", email: "anjali.patil@example.com", mobile: "9820011005", branchId: "main-campus", status: "Active", photoUrl: "" },
  { id: "tch-006", employeeId: "EMP-006", name: "Vikram Nair", department: "Computer Science", email: "vikram.nair@example.com", mobile: "9820011006", branchId: "main-campus", status: "Active", photoUrl: "" },
  { id: "tch-007", employeeId: "EMP-007", name: "Deepa Menon", department: "Social Studies", email: "deepa.menon@example.com", mobile: "9820011007", branchId: "main-campus", status: "Active", photoUrl: "" },
  { id: "tch-008", employeeId: "EMP-008", name: "Amit Verma", department: "Mathematics", email: "amit.verma@example.com", mobile: "9820011008", branchId: "main-campus", status: "Inactive", photoUrl: "" },
];

const PALETTE = [
  { bg: "#DBEAFE", color: "#1D4ED8" },
  { bg: "#E0E7FF", color: "#4338CA" },
  { bg: "#DCFCE7", color: "#15803D" },
  { bg: "#FEF3C7", color: "#B45309" },
  { bg: "#FCE7F3", color: "#BE185D" },
];

function initials(name) {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEMO_TEACHERS.map((t) => ({ ...t }));
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length ? parsed : DEMO_TEACHERS.map((t) => ({ ...t }));
  } catch {
    return DEMO_TEACHERS.map((t) => ({ ...t }));
  }
}

const teachers = readStorage();

export function subscribeTeacherStore(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getAllTeachers({ branchId = "", activeOnly = false } = {}) {
  return teachers
    .filter((t) => (!branchId || !t.branchId || t.branchId === branchId))
    .map((t, idx) => {
      const link = TEACHER_EMPLOYEE_LINKS[String(t.id)];
      const employee = link
        ? MOCK_STAFF.find((staff) => String(staff.id) === String(link.employeeRecordId) && staff.staffType === "Teaching")
        : null;
      const profile = employee
        ? {
            employeeRecordId: employee.id,
            employeeId: employee.employeeId,
            name: employee.name,
            email: employee.email,
            mobile: employee.mobile,
            department: employee.department,
            designation: employee.designation,
            status: employee.status,
            photoUrl: employee.photoUrl || t.photoUrl || "",
          }
        : {};
      const record = { ...t, ...profile };
      return {
        ...record,
        initials: initials(record.name),
        avatarBg: PALETTE[idx % PALETTE.length].bg,
        avatarColor: PALETTE[idx % PALETTE.length].color,
        isDemo: true,
      };
    })
    .filter((t) => (!activeOnly ? true : t.status === "Active"));
}

export function getTeacherById(id) {
  const key = String(id || "");
  const stored = getAllTeachers().find((t) => String(t.id) === key);
  if (stored) return stored;

  // A legacy ps_demo_teachers_v1 list can predate the stable tch-* IDs.
  // Resolve only an explicitly mapped canonical demo identity; do not add it
  // to or rewrite the user's saved teacher list.
  const canonical = DEMO_TEACHERS.find((teacher) => String(teacher.id) === key);
  const link = TEACHER_EMPLOYEE_LINKS[key];
  if (!canonical || !link) return null;
  const employee = MOCK_STAFF.find((staff) => String(staff.id) === String(link.employeeRecordId) && staff.staffType === "Teaching");
  if (!employee) return null;
  const profile = {
    employeeRecordId: employee.id,
    employeeId: employee.employeeId,
    name: employee.name,
    email: employee.email,
    mobile: employee.mobile,
    department: employee.department,
    designation: employee.designation,
    status: employee.status,
    photoUrl: employee.photoUrl || canonical.photoUrl || "",
  };
  const idx = DEMO_TEACHERS.findIndex((teacher) => String(teacher.id) === key);
  return {
    ...canonical,
    ...profile,
    initials: initials(profile.name),
    avatarBg: PALETTE[Math.max(0, idx) % PALETTE.length].bg,
    avatarColor: PALETTE[Math.max(0, idx) % PALETTE.length].color,
    isDemo: true,
  };
}
