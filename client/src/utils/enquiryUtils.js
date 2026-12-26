import * as XLSX from "xlsx";

export const ENQUIRY_STATUS_META = {
  NEW: { label: "New", tone: "blue" },
  FOLLOW_UP_PENDING: { label: "Follow-up pending", tone: "amber" },
  INTERESTED: { label: "Interested", tone: "indigo" },
  NOT_INTERESTED: { label: "Not interested", tone: "red" },
  LINKED: { label: "Converted", tone: "success" },
};

export const INQUIRY_SOURCE_OPTIONS = [
  "Ex-student",
  "Family/Friend",
  "Social Media",
  "Banner",
  "Word of Mouth",
];

export const BOARD_OPTIONS = ["Playgroup", "SSC", "CBSE", "ICSE", "IGCSE"];

export const ENQUIRY_SOURCES = [
  ...INQUIRY_SOURCE_OPTIONS,
  "Walk-in",
  "Phone",
  "Website",
  "Referral",
];

export function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getWeekRange(todayIso = getTodayIso()) {
  const [y, m, d] = todayIso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0 = Sun, 1 = Mon
  const diffToMon = day === 0 ? -6 : 1 - day;
  const start = new Date(dt);
  start.setDate(dt.getDate() + diffToMon);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  const fmt = (date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return { from: fmt(start), to: fmt(end) };
}

export function getMonthRange(todayIso = getTodayIso()) {
  const [y, m] = todayIso.split("-").map(Number);
  const start = `${y}-${String(m).padStart(2, "0")}-01`;
  const lastDay = new Date(y, m, 0).getDate();
  const end = `${y}-${String(m).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;
  return { from: start, to: end };
}

export function getEnquiryNumber(item, fallbackIndex = 0) {
  if (item?.enquiryNo) return String(item.enquiryNo);
  const rawId = String(item?.id || "");
  if (/^enq-\d{4}-\d+$/i.test(rawId)) {
    return rawId.toUpperCase();
  }
  const suffix = String(fallbackIndex + 1).padStart(3, "0");
  return rawId ? `ENQ-${rawId.replace(/^enq-/i, "").slice(-6).toUpperCase()}` : `ENQ-${suffix}`;
}

export function isEnquiryConverted(item) {
  return Boolean(item?.applicationId);
}

export function isFollowUpToday(item, todayIso = getTodayIso()) {
  if (!item?.followUpDate) return false;
  if (isEnquiryConverted(item) || item.status === "NOT_INTERESTED") return false;
  return item.followUpDate === todayIso;
}

export function isFollowUpOverdue(item, todayIso = getTodayIso()) {
  if (!item?.followUpDate) return false;
  if (isEnquiryConverted(item) || item.status === "NOT_INTERESTED") return false;
  return item.followUpDate < todayIso;
}

export function getEnquiryStatusLabel(item) {
  if (isEnquiryConverted(item)) return ENQUIRY_STATUS_META.LINKED.label;
  return (ENQUIRY_STATUS_META[item?.status] || ENQUIRY_STATUS_META.NEW).label;
}

export function getEnquiryStatusMeta(item) {
  if (isEnquiryConverted(item)) return ENQUIRY_STATUS_META.LINKED;
  return ENQUIRY_STATUS_META[item?.status] || ENQUIRY_STATUS_META.NEW;
}

export function getLastFollowUpDate(item) {
  if (item?.lastFollowUpDate) return item.lastFollowUpDate;
  if (Array.isArray(item?.history) && item.history.length > 0) {
    const followEntry = item.history.find((h) => /follow-up/i.test(h.action || ""));
    if (followEntry?.date) return followEntry.date;
  }
  return "";
}

/**
 * Prevent spreadsheet formula injection (CWE-1236).
 * Prefixes strings starting with =, +, -, @, tab, or CR with a leading apostrophe.
 */
export function sanitizeExcelText(value) {
  const str = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

function makeTextCell(value) {
  return { t: "s", v: sanitizeExcelText(value) };
}

export function exportEnquiriesToExcel({
  rows = [],
  schoolName = "Greenwood Public School",
  fromDate = "",
  toDate = "",
  branchLabel = "All Branches",
  academicYearLabel = "All Academic Years",
  branchMap = {},
  yearMap = {},
}) {
  if (!rows.length) return null;

  const periodLabel =
    fromDate && toDate
      ? `${fromDate} to ${toDate}`
      : fromDate
      ? `From ${fromDate}`
      : toDate
      ? `Up to ${toDate}`
      : "All Dates";

  const headers = [
    "Enquiry Number",
    "Enquiry Date",
    "Student Name",
    "Parent / Guardian Name",
    "Mobile Number",
    "Email",
    "Class",
    "Branch",
    "Academic Year",
    "Enquiry Source",
    "Current Status",
    "Last Follow-up Date",
    "Next Follow-up Date",
    "Remarks",
  ];

  const aoa = [
    [makeTextCell(`${schoolName} — Enquiry Report`)],
    [makeTextCell(`Report Period: ${periodLabel}`), makeTextCell(`Branch: ${branchLabel}`), makeTextCell(`Academic Year: ${academicYearLabel}`), makeTextCell(`Total Records: ${rows.length}`)],
    [],
    headers.map((h) => makeTextCell(h)),
  ];

  rows.forEach((item, idx) => {
    const enquiryNo = getEnquiryNumber(item, idx);
    const branchName = branchMap[item.branchId] || item.branchName || item.branchId || "—";
    const yearName = yearMap[item.academicYearId] || item.academicYearName || item.academicYearId || "—";
    aoa.push([
      makeTextCell(enquiryNo),
      makeTextCell(item.createdAt || ""),
      makeTextCell(item.applicantName || ""),
      makeTextCell(item.guardianName || ""),
      makeTextCell(item.phone || ""),
      makeTextCell(item.email || ""),
      makeTextCell(item.className || ""),
      makeTextCell(branchName),
      makeTextCell(yearName),
      makeTextCell(item.source || ""),
      makeTextCell(getEnquiryStatusLabel(item)),
      makeTextCell(getLastFollowUpDate(item) || "—"),
      makeTextCell(item.followUpDate || "—"),
      makeTextCell(item.notes || ""),
    ]);
  });

  const ws = XLSX.utils.aoa_to_sheet(aoa);
  ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } }];
  ws["!cols"] = [
    { wch: 16 }, // Enquiry Number
    { wch: 13 }, // Enquiry Date
    { wch: 22 }, // Student Name
    { wch: 22 }, // Parent / Guardian Name
    { wch: 16 }, // Mobile Number
    { wch: 26 }, // Email
    { wch: 12 }, // Class
    { wch: 18 }, // Branch
    { wch: 15 }, // Academic Year
    { wch: 15 }, // Enquiry Source
    { wch: 18 }, // Current Status
    { wch: 18 }, // Last Follow-up Date
    { wch: 18 }, // Next Follow-up Date
    { wch: 36 }, // Remarks
  ];

  // Ensure mobile and enquiry numbers stay explicitly typed as text
  for (let r = 4; r < aoa.length; r += 1) {
    const enqAddr = XLSX.utils.encode_cell({ r, c: 0 });
    const mobAddr = XLSX.utils.encode_cell({ r, c: 4 });
    if (ws[enqAddr]) ws[enqAddr].t = "s";
    if (ws[mobAddr]) ws[mobAddr].t = "s";
  }

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Enquiry Report");

  const fileFrom = fromDate || getMonthRange().from;
  const fileTo = toDate || getTodayIso();
  const filename = `Enquiry_Report_${fileFrom}_to_${fileTo}.xlsx`;
  XLSX.writeFile(wb, filename);
  return { filename, count: rows.length };
}
