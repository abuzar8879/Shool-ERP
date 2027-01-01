import React, { useEffect, useMemo, useRef, useState } from "react";
import { Activity, AlertTriangle, ArrowLeft, ArrowRight, ArrowRightLeft, Building2, Bell, BellRing, CalendarDays, Check, CheckCircle2, CircleHelp, Clock, Clock3, Crown, Download, Eye, FileSpreadsheet, FileText, Filter, LifeBuoy, MessageSquare, Pencil, Plus, Printer, RefreshCw, RotateCcw, Save, Search, Send, ShieldAlert, Siren, TicketCheck, TicketPlus, Trash2, UserCheck, UserRound, UserRoundPlus, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import * as XLSX from "xlsx";

const DEPARTMENTS = ["Administration", "Accounts", "Examination", "Admission", "IT Support", "Transport", "Library", "Infrastructure", "Other"];
const CATEGORIES = ["IT Support", "Fee Related", "Infrastructure", "Admission", "Transport", "Examination", "Library", "Other"];
const STATUSES = ["Open", "Assigned", "In Progress", "Waiting for Response", "Escalated", "Resolved", "Closed", "Reopened", "Cancelled"];
const PRIORITIES = ["Low", "Medium", "High", "Critical"];
const REPORT_TYPES = ["Daily", "Monthly", "Department-wise", "Priority-wise", "Status-wise", "Resolved vs Pending", "Escalated Tickets", "Ticket Assignment"];
const ESCALATION_RULES_HOURS = Object.freeze({ Critical: 4, High: 24, Medium: 72, Low: 168 });
const ageHours = (hours) => new Date(Date.now() - hours * 3600000).toISOString();
const STAFF_BY_DEPARTMENT = {
  Administration: ["Neha Kulkarni", "Rohan Desai"], Accounts: ["Anita Deshmukh", "Vikram Shah"], Examination: ["Pooja Joshi", "Sanjay More"],
  Admission: ["Meenal Patil", "Karan Shah"], "IT Support": ["Arjun Nair", "Sana Khan", "Dev Mehta"], Transport: ["Mahesh Pawar", "Ritu Singh"],
  Library: ["Ravi Kulkarni", "Asha Rao"], Infrastructure: ["Nitin Verma", "Farah Ali"], Other: ["Office Team", "Helpdesk Coordinator"],
};
const today = () => { const date = new Date(); return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`; };
const addDays = (date, count) => { const next = new Date(`${date}T12:00:00`); next.setDate(next.getDate() + count); return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}-${String(next.getDate()).padStart(2, "0")}`; };
const initialTickets = [
  { id: "ticket-1", number: "HD-2026-0001", date: "2026-12-29", category: "IT Support", subject: "Computer Lab Internet Not Working", description: "Internet is unavailable on the computers in the main lab. This is affecting today's practical class.", requester: "Rahul Sharma", requesterType: "Student", contact: "9876543210", email: "rahul@example.invalid", department: "IT Support", assignedTo: "Unassigned", priority: "High", status: "Open", createdDate: "2026-12-29", createdAt: ageHours(4), dueDate: "2027-01-02", escalated: false, attachments: [], timeline: [{ title: "Ticket Created", date: "2026-12-29", detail: "Ticket registered through the admin desk." }, { title: "Department Selected", date: "2026-12-29", detail: "IT Support" }, { title: "Priority Set", date: "2026-12-29", detail: "High" }] },
  { id: "ticket-2", number: "HD-2026-0002", date: "2026-12-28", category: "Fee Related", subject: "Fee Receipt Correction", description: "The receipt name needs a correction to match the student record.", requester: "Priya Patil", requesterType: "Parent", contact: "9876543211", email: "priya@example.invalid", department: "Accounts", assignedTo: "Anita Deshmukh", priority: "Medium", status: "In Progress", createdDate: "2026-12-28", createdAt: ageHours(168), dueDate: "2027-01-03", escalated: true, escalationLevel: 2, lastNotifiedLevel: 2, escalationHistory: [{ level: 1, date: "2026-12-29", detail: "Assigned to Department Head (demo)." }, { level: 2, date: "2026-12-30", detail: "Escalated to Principal (demo)." }], attachments: [], responses: [{ id: "demo-response-2-1", number: 1, sender: "Anita Deshmukh", senderType: "Staff", type: "Public Response", message: "We are reviewing the receipt details and will update you shortly.", date: "28/12/2026, 11:20 am", attachments: [] }, { id: "demo-response-2-2", number: 2, sender: "Priya Patil", senderType: "Requester", type: "Public Response", message: "Thank you. Please let me know when the corrected receipt is ready.", date: "28/12/2026, 12:05 pm", attachments: [] }], assignmentHistory: [{ previousDepartment: "Accounts", department: "Accounts", previousStaff: "Unassigned", staff: "Anita Deshmukh", date: "2026-12-28", remarks: "Initial demo assignment" }], timeline: [{ title: "Ticket Created", date: "2026-12-28", detail: "Ticket registered through the admin desk." }, { title: "Department Selected", date: "2026-12-28", detail: "Accounts" }, { title: "Priority Set", date: "2026-12-28", detail: "Medium" }, { title: "Ticket Status Changed", date: "2026-12-29", detail: "In Progress" }] },
  { id: "ticket-3", number: "HD-2026-0003", date: "2026-12-27", category: "Infrastructure", subject: "Classroom Fan Not Working", description: "The ceiling fan in classroom 8B is not working and needs inspection.", requester: "Amit Verma", requesterType: "Staff", contact: "9876543212", email: "amit@example.invalid", department: "Infrastructure", assignedTo: "Unassigned", priority: "Critical", status: "Assigned", createdDate: "2026-12-27", createdAt: ageHours(6), dueDate: "2026-12-29", escalated: true, escalationLevel: 1, lastNotifiedLevel: 1, escalationHistory: [{ level: 1, date: "2026-12-30", detail: "Assigned to Department Head (demo)." }], attachments: [], timeline: [{ title: "Ticket Created", date: "2026-12-27", detail: "Ticket registered through the admin desk." }, { title: "Department Selected", date: "2026-12-27", detail: "Infrastructure" }, { title: "Priority Set", date: "2026-12-27", detail: "Critical" }, { title: "Ticket Status Changed", date: "2026-12-28", detail: "Assigned" }] },
  { id: "ticket-4", number: "HD-2026-0004", date: "2026-12-24", category: "Transport", subject: "Bus Route Timing Query", description: "Please confirm the revised pickup time for the north route.", requester: "Kavita Joshi", requesterType: "Parent", contact: "9876543213", email: "", department: "Transport", assignedTo: "Unassigned", priority: "Low", status: "Waiting for Response", createdDate: "2026-12-24", createdAt: ageHours(132), dueDate: "2026-12-31", escalated: false, attachments: [], timeline: [{ title: "Ticket Created", date: "2026-12-24", detail: "Ticket registered through the admin desk." }, { title: "Department Selected", date: "2026-12-24", detail: "Transport" }, { title: "Priority Set", date: "2026-12-24", detail: "Low" }] },
  { id: "ticket-5", number: "HD-2026-0005", date: "2026-12-20", category: "Library", subject: "Library Book Renewal", description: "Request to renew the current library book for one week.", requester: "Meera Shah", requesterType: "Student", contact: "", email: "meera@example.invalid", department: "Library", assignedTo: "Ravi Kulkarni", priority: "Medium", status: "Resolved", createdDate: "2026-12-20", dueDate: "2026-12-26", escalated: false, attachments: [], resolution: { summary: "Book renewal completed", description: "The library record was updated and the renewal was confirmed.", category: "Library", resolvedBy: "Ravi Kulkarni", date: "2026-12-22", remarks: "One week extension" }, resolutionHistory: [{ summary: "Book renewal completed", description: "The library record was updated and the renewal was confirmed.", category: "Library", resolvedBy: "Ravi Kulkarni", date: "2026-12-22", remarks: "One week extension" }], timeline: [{ title: "Ticket Created", date: "2026-12-20", detail: "Ticket registered through the admin desk." }, { title: "Department Selected", date: "2026-12-20", detail: "Library" }, { title: "Priority Set", date: "2026-12-20", detail: "Medium" }, { title: "Ticket Status Changed", date: "2026-12-22", detail: "Resolved" }] },
  { id: "ticket-6", number: "HD-2026-0006", date: "2026-12-18", category: "Examination", subject: "Exam Schedule Clarification", description: "Need clarification about the examination room allocation.", requester: "Sanjay More", requesterType: "Other", contact: "", email: "", department: "Examination", assignedTo: "Unassigned", priority: "High", status: "Closed", createdDate: "2026-12-18", dueDate: "2026-12-23", escalated: true, attachments: [], closureHistory: [{ date: "2026-12-23", by: "School Admin", remarks: "Schedule clarified and ticket completed." }], timeline: [{ title: "Ticket Created", date: "2026-12-18", detail: "Ticket registered through the admin desk." }, { title: "Department Selected", date: "2026-12-18", detail: "Examination" }, { title: "Priority Set", date: "2026-12-18", detail: "High" }, { title: "Ticket Status Changed", date: "2026-12-23", detail: "Closed" }] },
];
const seededTickets = initialTickets.map((ticket) => {
  if (ticket.id === "ticket-1") return { ...ticket, assignedTo: "Dev Mehta", status: "In Progress", workflowStep: "Staff", assignmentHistory: [{ previousDepartment: ticket.department, department: ticket.department, previousStaff: "Unassigned", staff: "Dev Mehta", date: ticket.createdDate, remarks: "Assigned for initial review." }] };
  if (ticket.id === "ticket-2") return { ...ticket, createdAt: ageHours(90), status: "Escalated", escalationLevel: 1, lastNotifiedLevel: 1, workflowStep: "Department Head", responsibilityHistory: [{ fromStep: "Staff", toStep: "Department Head", actor: "Anita Deshmukh", at: ageHours(5), remarks: "The account correction requires a department review." }], timeline: [...ticket.timeline, { title: "Staff Response Added", date: formatDateTime(ageHours(6)), at: ageHours(6), detail: "Anita Deshmukh · The account correction needs department review." }, { title: "Forwarded to Department Head", date: formatDateTime(ageHours(5)), at: ageHours(5), detail: "Anita Deshmukh · The account correction requires a department review." }] };
  if (ticket.id === "ticket-3") return { ...ticket, assignedTo: "Farah Ali", createdAt: ageHours(10), status: "Escalated", escalationLevel: 2, lastNotifiedLevel: 2, workflowStep: "Principal", timeline: [...ticket.timeline, { title: "Staff Assigned", date: formatDateTime(ageHours(9)), at: ageHours(9), detail: "Infrastructure · Farah Ali" }, { title: "Staff Response Added", date: formatDateTime(ageHours(8)), at: ageHours(8), detail: "Farah Ali · The fan motor needs replacement parts." }, { title: "Forwarded to Department Head", date: formatDateTime(ageHours(8)), at: ageHours(8), detail: "Farah Ali · Replacement parts require review." }, { title: "Department Head Response Added", date: formatDateTime(ageHours(2)), at: ageHours(2), detail: "Replacement reviewed for final approval." }, { title: "Forwarded to Principal", date: formatDateTime(ageHours(2)), at: ageHours(2), detail: "Department Head forwarded for final approval." }], responsibilityHistory: [{ fromStep: "Staff", toStep: "Department Head", actor: "Farah Ali", at: ageHours(8), remarks: "The repair needs approval for replacement parts." }, { fromStep: "Department Head", toStep: "Principal", actor: "Department Head · Infrastructure", at: ageHours(2), remarks: "Replacement approval is needed before work can continue." }], assignmentHistory: [{ previousDepartment: "Infrastructure", department: "Infrastructure", previousStaff: "Unassigned", staff: "Farah Ali", date: ticket.createdDate, remarks: "Assigned for fan inspection." }], responses: [{ id: "demo-response-3-staff", number: 1, sender: "Farah Ali", senderType: "Staff", type: "Public Response", message: "The fan motor has failed and replacement parts are needed.", date: formatDateTime(ageHours(8)), createdAt: ageHours(8), attachments: [] }, { id: "demo-response-3-head", number: 2, sender: "Department Head · Infrastructure", senderType: "Department Head", type: "Public Response", message: "Replacement has been reviewed; forwarding for final approval.", date: formatDateTime(ageHours(2)), createdAt: ageHours(2), attachments: [] }] };
  return { ...ticket, workflowStep: ["Resolved", "Closed"].includes(ticket.status) ? "Completed" : "Staff" };
});
let ticketDemoStore;
let helpdeskNotificationStore = [];
const blankForm = (number) => ({ number, date: today(), category: "", subject: "", description: "", requester: "", requesterType: "Student", contact: "", email: "", department: "", priority: "Medium", attachments: [] });
const statusColor = { Open: "#2563EB", Assigned: "#7C3AED", "In Progress": "#D97706", "Waiting for Response": "#0891B2", Escalated: "#C2410C", Resolved: "#16A34A", Closed: "#64748B", Reopened: "#7C3AED", Cancelled: "#DC2626" };
const priorityColor = { Low: "#64748B", Medium: "#2563EB", High: "#D97706", Critical: "#DC2626" };
const ESCALATION_STEPS = ["Staff", "Department Head", "Principal"];
const WORKFLOW_STEP_INDEX = Object.freeze({ Staff: 0, "Department Head": 1, Principal: 2 });
const isTerminalTicket = (ticket) => ["Resolved", "Closed", "Cancelled"].includes(ticket.status);
const workflowStepFor = (ticket) => isTerminalTicket(ticket) ? "Completed" : (ticket.workflowStep || "Staff");
const TICKET_FLOW_STEPS = ["New", "Assigned", "In Progress", "Resolved", "Closed"];
const ticketFlowIndex = (ticket) => {
  if (!ticket) return 0;
  if (ticket.status === "Closed") return 4;
  if (ticket.status === "Resolved") return 3;
  if (["In Progress", "Waiting for Response", "Escalated"].includes(ticket.status)) return 2;
  if (ticket.status === "Assigned" || (ticket.assignedTo && ticket.assignedTo !== "Unassigned")) return 1;
  return 0;
};
const formatRuleHours = (hours) => {
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"}`;
  const days = hours / 24;
  return Number.isInteger(days) ? `${days} day${days === 1 ? "" : "s"}` : `${hours} hours`;
};
const isUnassigned = (ticket) => !ticket?.assignedTo || ticket.assignedTo === "Unassigned";
const responsiblePersonFor = (ticket) => {
  const step = workflowStepFor(ticket);
  if (step === "Completed") return "Completed";
  if (step === "Staff") return !isUnassigned(ticket) ? ticket.assignedTo : "Needs assignment";
  if (step === "Department Head") return `Department Head · ${ticket.department}`;
  return "Principal";
};
const nextStepFor = (ticket, nowMs = Date.now()) => {
  if (isTerminalTicket(ticket)) return "Completed";
  const step = workflowStepFor(ticket);
  if (isUnassigned(ticket) && step === "Staff") return "Assign staff";
  if (step === "Staff") return dueState(ticket, nowMs).level >= 1 ? "Moves to Department Head" : "Department Head if overdue";
  if (step === "Department Head") return dueState(ticket, nowMs).level >= 2 ? "Moves to Principal" : "Principal if overdue";
  return "Resolve with Principal";
};
function formatDateTime(value) { return value ? new Date(value).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—"; }
const dueState = (ticket, nowMs = Date.now()) => {
  const thresholdHours = ESCALATION_RULES_HOURS[ticket.priority] || 24;
  const createdMs = ticket.createdAt ? Date.parse(ticket.createdAt) : new Date(`${ticket.createdDate || today()}T09:00:00`).getTime();
  const dueMs = createdMs + thresholdHours * 3600000;
  const elapsedHours = Math.max(0, (nowMs - createdMs) / 3600000);
  const terminal = ["Resolved", "Closed", "Cancelled"].includes(ticket.status);
  const level = terminal ? 0 : elapsedHours >= thresholdHours * 2 ? 2 : elapsedHours >= thresholdHours ? 1 : 0;
  const label = terminal ? "On Time" : elapsedHours >= thresholdHours ? "Overdue" : elapsedHours >= thresholdHours * 0.75 ? "Due Soon" : "On Time";
  const remainingHours = Math.max(0, (dueMs - nowMs) / 3600000);
  const overdueHours = Math.max(0, (nowMs - dueMs) / 3600000);
  const friendlyDuration = (hours) => {
    if (hours >= 24) {
      const days = Math.floor(hours / 24);
      const rem = Math.floor(hours % 24);
      return `${days} day${days === 1 ? "" : "s"}${rem >= 1 ? ` ${rem} hour${rem === 1 ? "" : "s"}` : ""}`;
    }
    const whole = Math.max(1, Math.ceil(hours));
    return `${whole} hour${whole === 1 ? "" : "s"}`;
  };
  const timeText = terminal ? "Completed" : label === "Overdue" ? `Overdue by ${friendlyDuration(overdueHours)}` : `Time left: ${friendlyDuration(remainingHours)}`;
  return { label, color: label === "Overdue" ? "#DC2626" : label === "Due Soon" ? "#D97706" : "#16A34A", days: Math.ceil(overdueHours / 24), level, nowWith: ESCALATION_STEPS[level], dueAt: new Date(dueMs), timeText, thresholdHours, elapsedHours };
};
const styles = `
.hd-page{color:#172B4D}.hd-head{display:flex;justify-content:space-between;align-items:flex-start;gap:16px;flex-wrap:wrap;margin-bottom:18px}.hd-head h1{font-size:28px;font-weight:750;line-height:1.2;margin:0 0 5px;color:#15365A}.hd-head p{margin:0;color:#64748B}.hd-actions{display:flex;gap:8px;flex-wrap:wrap}.hd-btn{border:1px solid #CBD5E1;border-radius:9px;background:#fff;color:#173452;padding:9px 13px;font-size:13px;font-weight:650;cursor:pointer;display:inline-flex;align-items:center;gap:7px}.hd-btn:hover{background:#F1F5F9}.hd-btn.primary{background:#2563EB;border-color:#2563EB;color:#fff}.hd-btn.primary:hover{background:#1D4ED8}.hd-btn.danger{color:#B91C1C;border-color:#FECACA}.hd-btn:disabled{opacity:.55;cursor:not-allowed}.hd-card{background:#fff;border:1px solid #DCE5EF;border-radius:14px;padding:16px;box-shadow:0 3px 12px rgba(20,45,80,.045);margin-bottom:14px}.hd-card-title{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:0 0 13px;font-size:16px;color:#163252}.hd-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:12px}.hd-stat{display:flex;align-items:center;gap:12px;padding:15px;background:white;border:1px solid #DCE5EF;border-radius:13px;box-shadow:0 3px 12px rgba(20,45,80,.045)}.hd-stat-icon{width:40px;height:40px;border-radius:11px;display:grid;place-items:center;flex:none}.hd-stat-label{color:#64748B;font-size:12px}.hd-stat-value{font-size:23px;font-weight:750;color:#173452;margin-top:2px}.hd-field{display:grid;gap:5px;min-width:0}.hd-field label{font-size:12px;font-weight:650;color:#344B66}.hd-field input,.hd-field select,.hd-field textarea{width:100%;box-sizing:border-box;border:1px solid #CBD5E1;border-radius:8px;background:#fff;color:#1E293B;padding:9px 10px;font:inherit;font-size:13px;outline:none}.hd-field textarea{min-height:105px;resize:vertical}.hd-field input:focus,.hd-field select:focus,.hd-field textarea:focus{border-color:#2563EB;box-shadow:0 0 0 3px #2563EB20}.hd-filters{display:flex;align-items:end;gap:10px;flex-wrap:wrap}.hd-filters .hd-field{width:170px}.hd-filters .hd-search{width:235px}.hd-table-wrap{overflow:auto;border:1px solid #E2E8F0;border-radius:10px}.hd-table{border-collapse:collapse;width:100%;min-width:1060px;font-size:12px}.hd-table th{background:#F1F5F9;color:#52657C;text-transform:uppercase;font-size:10px;letter-spacing:.04em;text-align:left;white-space:nowrap;padding:11px 10px}.hd-table td{padding:11px 10px;border-top:1px solid #EDF1F5;vertical-align:middle}.hd-table tbody tr:hover{background:#F8FAFC}.hd-badge{display:inline-flex;align-items:center;padding:4px 8px;border-radius:999px;font-size:11px;font-weight:700;white-space:nowrap}.hd-row-actions{display:flex;gap:5px}.hd-icon-btn{border:1px solid #DCE5EF;background:#fff;border-radius:7px;padding:6px;display:inline-flex;cursor:pointer;color:#38516B}.hd-icon-btn:hover{background:#EFF6FF;color:#2563EB}.hd-empty{text-align:center;color:#64748B;padding:30px}.hd-pages{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:12px;color:#64748B;font-size:12px}.hd-form{display:grid;gap:14px}.hd-form-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.hd-span-2{grid-column:span 2}.hd-span-3{grid-column:1/-1}.hd-form-footer{display:flex;justify-content:flex-end;gap:8px;padding-top:12px;border-top:1px solid #E2E8F0}.hd-alert{padding:10px 12px;background:#FEF2F2;border:1px solid #FECACA;border-radius:8px;color:#B91C1C;font-size:12px}.hd-attach{display:flex;align-items:center;justify-content:space-between;gap:10px;border:1px solid #E2E8F0;padding:9px;border-radius:8px}.hd-preview{width:58px;height:50px;object-fit:cover;border-radius:6px;border:1px solid #E2E8F0}.hd-detail-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.hd-detail-label{font-size:11px;color:#64748B;margin-bottom:4px}.hd-detail-value{font-size:13px;color:#172B4D;overflow-wrap:anywhere}.hd-description{white-space:pre-wrap;line-height:1.6;color:#334155}.hd-timeline{border-left:2px solid #DBEAFE;margin:4px 0 0 8px;padding-left:18px;display:grid;gap:16px}.hd-time-dot{width:10px;height:10px;background:#2563EB;border:2px solid white;outline:1px solid #2563EB;border-radius:50%;position:absolute;left:-24px;top:3px}.hd-time-item{position:relative}.hd-toast{position:fixed;right:22px;bottom:22px;z-index:1200;background:#0F766E;color:white;padding:12px 17px;border-radius:10px;box-shadow:0 12px 35px #0f172a30;font-size:13px}.hd-link{border:0;background:none;color:#2563EB;font-weight:700;cursor:pointer;padding:4px}.hd-muted{font-size:11px;color:#64748B}.hd-chart{height:255px}
.hd-flow-steps{display:flex;align-items:center;gap:10px;flex-wrap:wrap}.hd-flow-step{flex:1;min-width:160px;display:flex;align-items:center;gap:10px;padding:12px 14px;border-radius:12px;border:1px solid #DCE5EF;background:#F8FAFC}.hd-flow-step-icon{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;flex:none}.hd-priority-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.hd-priority-card{border:1px solid #DCE5EF;border-top:4px solid #CBD5E1;border-radius:12px;background:#fff;padding:14px;display:grid;gap:6px}.hd-priority-card div{font-size:13px;color:#334155}.hd-example-box{display:flex;align-items:flex-start;gap:10px;margin-top:12px;padding:12px 14px;border-radius:10px;background:#FFFBEB;border:1px solid #FDE68A;color:#92400E;font-size:13px;line-height:1.5}.hd-filter-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:14px}.hd-filter-card{display:flex;align-items:center;gap:12px;padding:14px 16px;background:#fff;border:2px solid #DCE5EF;border-radius:13px;cursor:pointer;text-align:left;transition:border-color .15s,box-shadow .15s,background .15s}.hd-filter-card:hover{background:#F8FAFC}.hd-filter-card.active{box-shadow:0 4px 14px rgba(20,45,80,.08)}.hd-stepbar{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}.hd-stepbar-item{display:flex;flex-direction:column;align-items:center;text-align:center;gap:6px;padding:10px 6px;border-radius:10px;border:1px solid #E2E8F0;background:#F8FAFC;color:#64748B;font-size:12px;font-weight:650}.hd-stepbar-item.done{background:#F0FDF4;border-color:#86EFAC;color:#166534}.hd-stepbar-item.active{background:#EFF6FF;border-color:#2563EB;color:#1D4ED8}.hd-stepbar-dot{width:26px;height:26px;border-radius:999px;display:grid;place-items:center;font-size:12px;font-weight:750;background:#E2E8F0;color:#475569}.hd-stepbar-item.done .hd-stepbar-dot{background:#16A34A;color:#fff}.hd-stepbar-item.active .hd-stepbar-dot{background:#2563EB;color:#fff}.hd-note{font-size:12px;color:#64748B}.hd-status-pill{display:inline-flex;align-items:center;gap:5px;padding:4px 9px;border-radius:999px;font-size:11px;font-weight:700;background:#FEF2F2;color:#DC2626;border:1px solid #FECACA}
@media(max-width:960px){.hd-priority-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:800px){.hd-form-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hd-detail-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.hd-stepbar{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media(max-width:560px){.hd-head h1{font-size:23px}.hd-filters .hd-field,.hd-filters .hd-search{width:100%}.hd-form-grid,.hd-detail-grid,.hd-priority-grid,.hd-filter-cards{grid-template-columns:1fr}.hd-stepbar{grid-template-columns:repeat(2,minmax(0,1fr))}.hd-flow-arrow{display:none}.hd-span-2,.hd-span-3{grid-column:auto}.hd-card{padding:13px}.hd-chart{height:230px}}
`;

function Badge({ children, color }) { return <span className="hd-badge" style={{ color, background: `${color}14`, border: `1px solid ${color}35` }}>{children}</span>; }
function Button({ children, icon: Icon, variant = "", ...props }) { return <button className={`hd-btn ${variant}`} {...props}>{Icon && <Icon size={15} />}{children}</button>; }
function Field({ label, children, className = "" }) { return <div className={`hd-field ${className}`}><label>{label}</label>{children}</div>; }
function Panel({ title, children, action }) { return <section className="hd-card"><div className="hd-card-title"><span>{title}</span>{action}</div>{children}</section>; }
function dateFormat(value) { if (!value) return "—"; return new Date(`${value}T12:00:00`).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }); }
function TicketTable({ rows, onView, onEdit, onStatus, onAssign, onPriorityChange, priorityDrafts = {}, onSavePriority, sort, sortBy }) {
  const columns = [["number", "Ticket Number"], ["subject", "Subject"], ["category", "Category"], ["requester", "Requester Name"], ["department", "Department"], ["assignedTo", "Assigned To"], ["priority", "Priority"], ["status", "Status"], ["createdDate", "Created Date"], ["dueDate", "Due Date"], ["actions", "Actions"]];
  return <div className="hd-table-wrap"><table className="hd-table"><thead><tr>{columns.map(([key, label]) => <th key={key} onClick={() => key !== "actions" && sortBy(key)} style={{ cursor: key === "actions" ? "default" : "pointer" }}>{label}{sort.key === key ? (sort.direction === "asc" ? " ↑" : " ↓") : ""}</th>)}</tr></thead><tbody>{rows.length ? rows.map((ticket) => <tr key={ticket.id}><td><button className="hd-link" onClick={() => onView(ticket)}>{ticket.number}</button></td><td style={{ minWidth: 180, fontWeight: 650 }}>{ticket.subject}</td><td>{ticket.category}</td><td>{ticket.requester}</td><td>{ticket.department}</td><td>{isUnassigned(ticket) ? <span className="hd-status-pill">Needs assignment</span> : ticket.assignedTo}</td><td>{onPriorityChange ? <div className="hd-row-actions"><select aria-label={`Priority for ${ticket.number}`} style={{ border: "1px solid #CBD5E1", borderRadius: 7, padding: 5, color: priorityColor[ticket.priority], fontWeight: 700 }} value={priorityDrafts[ticket.id] ?? ticket.priority} onChange={(event) => onPriorityChange(ticket.id, event.target.value)}>{PRIORITIES.map((priority) => <option key={priority}>{priority}</option>)}</select>{priorityDrafts[ticket.id] && priorityDrafts[ticket.id] !== ticket.priority && <button className="hd-icon-btn" title="Save priority" onClick={() => onSavePriority(ticket)}><Save size={13} /></button>}</div> : <Badge color={priorityColor[ticket.priority]}>{ticket.priority}</Badge>}</td><td><Badge color={statusColor[ticket.status]}>{ticket.status}</Badge></td><td>{dateFormat(ticket.createdDate)}</td><td>{dateFormat(ticket.dueDate)}</td><td><div className="hd-row-actions"><button className="hd-icon-btn" title="View ticket" onClick={() => onView(ticket)}><Eye size={14} /></button><button className="hd-icon-btn" title="Edit ticket" onClick={() => onEdit(ticket)}><Pencil size={14} /></button>{onAssign && <button className="hd-icon-btn" title={isUnassigned(ticket) ? "Assign ticket" : "Reassign ticket"} onClick={() => onAssign(ticket)}><UserRoundPlus size={14} /></button>}{ticket.status === "Closed" ? <button className="hd-icon-btn" title="Reopen ticket" onClick={() => onStatus(ticket, "Reopened")}><RotateCcw size={14} /></button> : ticket.status === "Resolved" ? <button className="hd-icon-btn" title="Close ticket" onClick={() => onStatus(ticket, "Closed")}><Check size={14} /></button> : null}</div></td></tr>) : <tr><td colSpan="11" className="hd-empty">No tickets found</td></tr>}</tbody></table></div>;
}

export default function HelpdeskPage({ view = "helpdesk-dashboard", ticketId = "", onNavigate = () => {} }) {
  const [tickets, setTickets] = useState(() => ticketDemoStore || seededTickets);
  const [form, setForm] = useState(() => blankForm("HD-2026-0007"));
  const [editId, setEditId] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [returnView, setReturnView] = useState("helpdesk-tickets");
  const [errors, setErrors] = useState({});
  const [toast, setToast] = useState("");
  const [confirm, setConfirm] = useState(null);
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState({ status: "All", priority: "All", department: "All", category: "All", from: "", to: "" });
  const [sort, setSort] = useState({ key: "createdDate", direction: "desc" });
  const [page, setPage] = useState(1);
  const [assignmentTicket, setAssignmentTicket] = useState(null);
  const [assignmentForm, setAssignmentForm] = useState({ department: "", staff: "", date: today(), remarks: "" });
  const [transferTicket, setTransferTicket] = useState(null);
  const [transferForm, setTransferForm] = useState({ to: "", reason: "" });
  const [allocationFilterDept, setAllocationFilterDept] = useState("All");
  const [assignmentQuery, setAssignmentQuery] = useState("");
  const [assignmentFilters, setAssignmentFilters] = useState({ department: "All", priority: "All", status: "All" });
  const [assignmentSort, setAssignmentSort] = useState({ key: "createdDate", direction: "desc" });
  const [assignmentPage, setAssignmentPage] = useState(1);
  const [notifications, setNotifications] = useState(() => helpdeskNotificationStore);
  const [showNotifications, setShowNotifications] = useState(false);
  const [escalationStateFilter, setEscalationStateFilter] = useState("All");
  const [clockNow, setClockNow] = useState(() => Date.now());
  const [priorityDrafts, setPriorityDrafts] = useState({});
  const [dueDateDraft, setDueDateDraft] = useState("");
  const [statusDraft, setStatusDraft] = useState("");
  const [responseForm, setResponseForm] = useState({ message: "", type: "Public Response" });
  const [responseAttachments, setResponseAttachments] = useState([]);
  const [responseSearch, setResponseSearch] = useState("");
  const [responseFilter, setResponseFilter] = useState("All");
  const [resolutionForm, setResolutionForm] = useState({ summary: "", description: "", category: "", resolvedBy: "School Admin", date: today(), remarks: "" });
  const [lifecycleReason, setLifecycleReason] = useState("");
  const [forwardTarget, setForwardTarget] = useState("");
  const [forwardRemarks, setForwardRemarks] = useState("");
  const [forwardAsEscalation, setForwardAsEscalation] = useState(false);
  const [reportFilters, setReportFilters] = useState({ report: "Daily", from: "", to: "", department: "All", priority: "All", status: "All", staff: "All" });
  const [appliedReportFilters, setAppliedReportFilters] = useState(null);
  const fileInput = useRef(null);
  const responseInput = useRef(null);
  const updateTickets = (updater) => setTickets((current) => {
    const next = typeof updater === "function" ? updater(current) : updater;
    ticketDemoStore = next;
    return next;
  });
  const updateNotifications = (updater) => setNotifications((current) => {
    const next = typeof updater === "function" ? updater(current) : updater;
    helpdeskNotificationStore = next;
    return next;
  });
  const pageSize = 8;
  useEffect(() => { const timer = window.setInterval(() => setClockNow(Date.now()), 60000); return () => window.clearInterval(timer); }, []);
  const selected = tickets.find((row) => row.id === (selectedId || ticketId)) || null;
  useEffect(() => { if (ticketId) setSelectedId(ticketId); }, [ticketId]);
  const isTicketEscalated = (ticket) => dueState(ticket, clockNow).level > 0;
  useEffect(() => {
    responseAttachments.forEach((file) => { if (file.url) URL.revokeObjectURL(file.url); });
    setResolutionForm(selected?.resolution ? { summary: selected.resolution.summary || "", description: selected.resolution.description || "", category: selected.resolution.category || "", resolvedBy: selected.resolution.resolvedBy || "School Admin", date: selected.resolution.date || today(), remarks: selected.resolution.remarks || "" } : { summary: "", description: "", category: "", resolvedBy: "School Admin", date: today(), remarks: "" });
    setResponseForm({ message: "", type: "Public Response" }); setResponseAttachments([]); setResponseSearch(""); setResponseFilter("All"); setDueDateDraft(""); setStatusDraft("");
  }, [selected?.id]);
  const nextNumber = useMemo(() => {
    const numbers = tickets.map((row) => Number(row.number.match(/-(\d+)$/)?.[1] || 0));
    return `HD-${new Date().getFullYear()}-${String(Math.max(0, ...numbers) + 1).padStart(4, "0")}`;
  }, [tickets]);
  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const rows = tickets.filter((ticket) => (!needle || [ticket.number, ticket.subject, ticket.requester].some((value) => value.toLowerCase().includes(needle))) && (filters.status === "All" || ticket.status === filters.status) && (filters.priority === "All" || ticket.priority === filters.priority) && (filters.department === "All" || ticket.department === filters.department) && (filters.category === "All" || ticket.category === filters.category) && (!filters.from || ticket.createdDate >= filters.from) && (!filters.to || ticket.createdDate <= filters.to));
    return rows.sort((a, b) => { const av = a[sort.key] || ""; const bv = b[sort.key] || ""; const comparison = av < bv ? -1 : av > bv ? 1 : 0; return comparison * (sort.direction === "asc" ? 1 : -1); });
  }, [tickets, query, filters, sort]);
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visibleRows = filtered.slice((page - 1) * pageSize, page * pageSize);
  const metrics = useMemo(() => ({ total: tickets.length, open: tickets.filter((x) => x.status === "Open").length, assigned: tickets.filter((x) => x.status === "Assigned").length, progress: tickets.filter((x) => x.status === "In Progress").length, waiting: tickets.filter((x) => x.status === "Waiting for Response").length, resolved: tickets.filter((x) => x.status === "Resolved").length, closed: tickets.filter((x) => x.status === "Closed").length, critical: tickets.filter((x) => x.priority === "Critical").length, escalated: tickets.filter(isTicketEscalated).length }), [tickets, clockNow]);
  const statusData = useMemo(() => STATUSES.filter((status) => status === "Escalated" ? tickets.some(isTicketEscalated) : tickets.some((ticket) => ticket.status === status)).map((status) => ({ name: status, count: status === "Escalated" ? tickets.filter(isTicketEscalated).length : tickets.filter((ticket) => ticket.status === status).length, color: statusColor[status] })), [tickets, clockNow]);
  const priorityData = useMemo(() => PRIORITIES.map((priority) => ({ name: priority, count: tickets.filter((ticket) => ticket.priority === priority).length, color: priorityColor[priority] })), [tickets]);
  const departmentData = useMemo(() => [...new Set(tickets.map((ticket) => ticket.department))].map((department) => ({ department, count: tickets.filter((ticket) => ticket.department === department).length })), [tickets]);
  const trendData = useMemo(() => { const map = new Map(); for (const ticket of tickets) { const key = ticket.createdDate.slice(0, 7); map.set(key, (map.get(key) || 0) + 1); } return [...map].sort(([a], [b]) => a.localeCompare(b)).map(([month, count]) => ({ month, count })); }, [tickets]);
  const reportSourceRows = useMemo(() => {
    if (!appliedReportFilters) return [];
    return tickets.filter((ticket) => (!appliedReportFilters.from || ticket.createdDate >= appliedReportFilters.from) && (!appliedReportFilters.to || ticket.createdDate <= appliedReportFilters.to) && (appliedReportFilters.department === "All" || ticket.department === appliedReportFilters.department) && (appliedReportFilters.priority === "All" || ticket.priority === appliedReportFilters.priority) && (appliedReportFilters.status === "All" || ticket.status === appliedReportFilters.status) && (appliedReportFilters.staff === "All" || ticket.assignedTo === appliedReportFilters.staff));
  }, [tickets, appliedReportFilters]);
  const reportOutput = useMemo(() => {
    if (!appliedReportFilters) return { columns: [], rows: [], total: [] };
    const resolved = (ticket) => ["Resolved", "Closed"].includes(ticket.status);
    let columns = []; let rows = []; let total = [];
    const group = (keyFor, keyLabel, extra = () => ({})) => {
      const groups = new Map();
      for (const ticket of reportSourceRows) {
        const key = keyFor(ticket); const row = groups.get(key) || { [keyLabel]: key, Tickets: 0, Resolved: 0, Pending: 0, Escalated: 0, ...extra(ticket) };
        row.Tickets += 1; row.Resolved += resolved(ticket) ? 1 : 0; row.Pending += resolved(ticket) || ticket.status === "Cancelled" ? 0 : 1; row.Escalated += isTicketEscalated(ticket) ? 1 : 0;
        if (appliedReportFilters.report === "Department-wise") { row.Unassigned = (row.Unassigned || 0) + (ticket.assignedTo === "Unassigned" ? 1 : 0); row.Assigned = (row.Assigned || 0) + (ticket.status === "Assigned" ? 1 : 0); row["In Progress"] = (row["In Progress"] || 0) + (ticket.status === "In Progress" ? 1 : 0); }
        if (appliedReportFilters.report === "Priority-wise") { row.Open = (row.Open || 0) + (["Open", "Reopened"].includes(ticket.status) ? 1 : 0); row["In Progress"] = (row["In Progress"] || 0) + (ticket.status === "In Progress" ? 1 : 0); }
        groups.set(key, row);
      }
      return [...groups.values()].sort((a, b) => String(a[keyLabel]).localeCompare(String(b[keyLabel])));
    };
    switch (appliedReportFilters.report) {
      case "Daily": case "Monthly": {
        const isMonthly = appliedReportFilters.report === "Monthly"; const keyLabel = isMonthly ? "Month" : "Date";
        rows = group((ticket) => isMonthly ? ticket.createdDate.slice(0, 7) : ticket.createdDate, keyLabel);
        columns = [keyLabel, "Tickets", "Resolved", "Pending", "Escalated"]; total = ["Total", reportSourceRows.length, reportSourceRows.filter(resolved).length, reportSourceRows.filter((ticket) => !resolved(ticket) && ticket.status !== "Cancelled").length, reportSourceRows.filter(isTicketEscalated).length]; break;
      }
      case "Department-wise": {
        rows = group((ticket) => ticket.department, "Department"); columns = ["Department", "Tickets", "Unassigned", "Assigned", "In Progress", "Resolved", "Escalated"]; total = ["Total", reportSourceRows.length, reportSourceRows.filter((ticket) => ticket.assignedTo === "Unassigned").length, reportSourceRows.filter((ticket) => ticket.status === "Assigned").length, reportSourceRows.filter((ticket) => ticket.status === "In Progress").length, reportSourceRows.filter(resolved).length, reportSourceRows.filter(isTicketEscalated).length]; break;
      }
      case "Priority-wise": {
        rows = group((ticket) => ticket.priority, "Priority"); columns = ["Priority", "Tickets", "Open", "In Progress", "Resolved", "Escalated"]; total = ["Total", reportSourceRows.length, reportSourceRows.filter((ticket) => ["Open", "Reopened"].includes(ticket.status)).length, reportSourceRows.filter((ticket) => ticket.status === "In Progress").length, reportSourceRows.filter(resolved).length, reportSourceRows.filter(isTicketEscalated).length]; break;
      }
      case "Status-wise": {
        rows = group((ticket) => ticket.status, "Status"); columns = ["Status", "Tickets"]; total = ["Total", reportSourceRows.length]; break;
      }
      case "Resolved vs Pending": {
        rows = ["Resolved / Closed", "Pending", "Cancelled"].map((label) => ({ Category: label, Tickets: reportSourceRows.filter((ticket) => label === "Resolved / Closed" ? resolved(ticket) : label === "Cancelled" ? ticket.status === "Cancelled" : !resolved(ticket) && ticket.status !== "Cancelled").length })); columns = ["Category", "Tickets"]; total = ["Total", reportSourceRows.length]; break;
      }
      case "Escalated Tickets": {
        const escalated = reportSourceRows.filter(isTicketEscalated); columns = ["Ticket Number", "Subject", "Department", "Assigned Staff", "Priority", "Status", "Created Date", "Due Date", "Escalation Level"];
        rows = escalated.map((ticket) => { const state = dueState(ticket, clockNow); return { "Ticket Number": ticket.number, Subject: ticket.subject, Department: ticket.department, "Assigned Staff": ticket.assignedTo, Priority: ticket.priority, Status: ticket.status, "Created Date": ticket.createdDate, "Due Date": state.dueAt.toLocaleString("en-IN"), "Escalation Level": `Level ${state.level} · ${state.nowWith}` }; }); total = ["Total", escalated.length, "", "", "", "", "", "", ""]; break;
      }
      default: {
        columns = ["Ticket Number", "Subject", "Requester", "Department", "Assigned Staff", "Status", "Priority", "Created Date", "Assignment Count"];
        rows = reportSourceRows.map((ticket) => ({ "Ticket Number": ticket.number, Subject: ticket.subject, Requester: ticket.requester, Department: ticket.department, "Assigned Staff": ticket.assignedTo, Status: ticket.status, Priority: ticket.priority, "Created Date": ticket.createdDate, "Assignment Count": ticket.assignmentHistory?.length || 0 })); total = ["Total", reportSourceRows.length, "", "", "", "", "", "", reportSourceRows.reduce((sum, ticket) => sum + (ticket.assignmentHistory?.length || 0), 0)];
      }
    }
    return { columns, rows: rows.map((row) => columns.map((column) => row[column] ?? "")), total };
  }, [appliedReportFilters, reportSourceRows, clockNow]);
  const reportChartData = useMemo(() => {
    const monthly = new Map(); const departments = new Map(); const priorities = new Map(); const statuses = new Map(); const resolutions = new Map();
    for (const ticket of reportSourceRows) {
      const month = ticket.createdDate.slice(0, 7); monthly.set(month, (monthly.get(month) || 0) + 1);
      departments.set(ticket.department, (departments.get(ticket.department) || 0) + 1); priorities.set(ticket.priority, (priorities.get(ticket.priority) || 0) + 1); statuses.set(ticket.status, (statuses.get(ticket.status) || 0) + 1);
      const key = ticket.resolution ? "Resolved" : ["Closed", "Cancelled"].includes(ticket.status) ? ticket.status : "Pending"; resolutions.set(key, (resolutions.get(key) || 0) + 1);
    }
    const toRows = (map, nameKey) => [...map].sort(([a], [b]) => a.localeCompare(b)).map(([name, count]) => ({ [nameKey]: name, count }));
    return { monthly: toRows(monthly, "month"), departments: toRows(departments, "name"), priorities: PRIORITIES.map((name) => ({ name, count: priorities.get(name) || 0 })), statuses: toRows(statuses, "name"), resolutions: toRows(resolutions, "name") };
  }, [reportSourceRows]);
  const assignmentRows = useMemo(() => {
    const needle = assignmentQuery.trim().toLowerCase();
    return tickets.filter((ticket) => !isTerminalTicket(ticket) && (!needle || ticket.number.toLowerCase().includes(needle) || ticket.subject.toLowerCase().includes(needle)) && (assignmentFilters.department === "All" || ticket.department === assignmentFilters.department) && (assignmentFilters.priority === "All" || ticket.priority === assignmentFilters.priority) && (assignmentFilters.status === "All" || (assignmentFilters.status === "Needs assignment" ? isUnassigned(ticket) : ticket.status === assignmentFilters.status))).sort((a, b) => { const av = a[assignmentSort.key] || ""; const bv = b[assignmentSort.key] || ""; return (av < bv ? -1 : av > bv ? 1 : 0) * (assignmentSort.direction === "asc" ? 1 : -1); });
  }, [tickets, assignmentQuery, assignmentFilters, assignmentSort]);
  const allocationTickets = useMemo(() => tickets.filter((ticket) => !isTerminalTicket(ticket) && (allocationFilterDept === "All" || ticket.department === allocationFilterDept)), [tickets, allocationFilterDept]);
  const allocationRows = useMemo(() => DEPARTMENTS.map((department) => { const rows = tickets.filter((ticket) => ticket.department === department); return { department, total: rows.length, unassigned: rows.filter((ticket) => isUnassigned(ticket) && !isTerminalTicket(ticket)).length, assigned: rows.filter((ticket) => ticket.status === "Assigned").length, inProgress: rows.filter((ticket) => ticket.status === "In Progress").length, resolved: rows.filter((ticket) => ticket.status === "Resolved" || ticket.status === "Closed").length, critical: rows.filter((ticket) => ticket.priority === "Critical").length }; }), [tickets]);
  const deptSummary = useMemo(() => ({ departments: DEPARTMENTS.length, total: tickets.length, unassigned: tickets.filter((ticket) => isUnassigned(ticket) && !isTerminalTicket(ticket)).length, transfers: tickets.reduce((sum, ticket) => sum + (ticket.transferHistory?.length || 0), 0) }), [tickets]);
  const activeEscalationTickets = useMemo(() => tickets.filter((ticket) => !isTerminalTicket(ticket)), [tickets]);
  const dueMetrics = useMemo(() => ({
    onTime: activeEscalationTickets.filter((ticket) => dueState(ticket, clockNow).label === "On Time").length,
    soon: activeEscalationTickets.filter((ticket) => dueState(ticket, clockNow).label === "Due Soon").length,
    overdue: activeEscalationTickets.filter((ticket) => dueState(ticket, clockNow).label === "Overdue").length,
  }), [activeEscalationTickets, clockNow]);
  const escalationRows = useMemo(() => activeEscalationTickets.filter((ticket) => {
    const due = dueState(ticket, clockNow);
    return escalationStateFilter === "All" || due.label === escalationStateFilter;
  }).sort((a, b) => dueState(a, clockNow).dueAt - dueState(b, clockNow).dueAt), [activeEscalationTickets, escalationStateFilter, clockNow]);
  const unreadCount = notifications.filter((item) => !item.read).length;
  useEffect(() => {
    const alerts = tickets.filter((ticket) => ["Due Soon", "Overdue"].includes(dueState(ticket, clockNow).label) && !notifications.some((item) => item.ticketId === ticket.id && item.title === `Ticket ${dueState(ticket, clockNow).label.toLowerCase()}`));
    if (!alerts.length) return;
    updateNotifications((current) => [...alerts.map((ticket) => ({ id: `${Date.now()}-${ticket.id}`, ticketId: ticket.id, number: ticket.number, title: `Ticket ${dueState(ticket, clockNow).label.toLowerCase()}`, detail: ticket.subject, date: new Date().toLocaleString("en-IN"), read: false })), ...current]);
  }, [tickets, clockNow]);
  const notify = (message) => { setToast(message); window.setTimeout(() => setToast(""), 3000); };
  const addNotification = (ticket, title, detail = "") => updateNotifications((current) => [{ id: `${Date.now()}-${Math.random()}`, ticketId: ticket.id, number: ticket.number, title, detail, date: new Date().toLocaleString("en-IN"), read: false }, ...current].slice(0, 30));
  const reportTitle = appliedReportFilters ? `${appliedReportFilters.report} Helpdesk Report` : "Helpdesk Query Report";
  const reportFilterSummary = appliedReportFilters ? `Date: ${appliedReportFilters.from || "Any"} to ${appliedReportFilters.to || "Any"} · Department: ${appliedReportFilters.department} · Priority: ${appliedReportFilters.priority} · Status: ${appliedReportFilters.status} · Staff: ${appliedReportFilters.staff}` : "No filters applied";
  const downloadReportExcel = () => {
    if (!appliedReportFilters) return;
    const generated = new Date().toLocaleString("en-IN");
    const sheet = XLSX.utils.aoa_to_sheet([[reportTitle], [reportFilterSummary], [`Generated: ${generated}`], [], reportOutput.columns, ...reportOutput.rows, reportOutput.total]);
    sheet["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: Math.max(0, reportOutput.columns.length - 1) } }];
    sheet["!cols"] = reportOutput.columns.map((column) => ({ wch: Math.min(34, Math.max(14, column.length + 4)) }));
    const book = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(book, sheet, "Query Report");
    const safeReportName = appliedReportFilters.report.replace(/[^a-z0-9]+/gi, "_");
    XLSX.writeFile(book, `helpdesk_${safeReportName}_${today()}.xlsx`);
  };
  const printQueryReport = () => {
    if (!appliedReportFilters) return;
    const escape = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character]);
    const popup = window.open("", "_blank", "width=1100,height=800");
    if (!popup) { notify("Allow pop-ups to print or save this report as PDF."); return; }
    const header = reportOutput.columns.map((column) => `<th>${escape(column)}</th>`).join("");
    const body = reportOutput.rows.map((row) => `<tr>${row.map((value) => `<td>${escape(value)}</td>`).join("")}</tr>`).join("");
    const footer = reportOutput.total.map((value) => `<td><strong>${escape(value)}</strong></td>`).join("");
    popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${escape(reportTitle)}</title><style>body{font:13px Arial,sans-serif;color:#172b4d;margin:24px}h1{text-align:center;font-size:21px;margin:0 0 10px}.meta{text-align:center;color:#475569;margin:5px 0}table{width:100%;border-collapse:collapse;margin-top:18px}th,td{border:1px solid #cbd5e1;padding:8px;text-align:left}th{background:#eef2f7}tfoot{background:#e8f0fb}@page{size:A4 landscape;margin:12mm}@media print{tr{page-break-inside:avoid}thead{display:table-header-group}}</style></head><body><h1>${escape(reportTitle)}</h1><p class="meta">${escape(reportFilterSummary)}</p><p class="meta">Generated: ${escape(new Date().toLocaleString("en-IN"))}</p><table><thead><tr>${header}</tr></thead><tbody>${body}</tbody><tfoot><tr>${footer}</tr></tfoot></table><script>window.onload=function(){window.print();};</script></body></html>`);
    popup.document.close();
  };
  const updateReportFilter = (key, value) => { setReportFilters((current) => ({ ...current, [key]: value })); setAppliedReportFilters(null); };
  const runReportSearch = () => {
    if (reportFilters.from && reportFilters.to && reportFilters.from > reportFilters.to) { notify("From date cannot be after To date."); return; }
    setAppliedReportFilters({ ...reportFilters });
  };
  const goView = (ticket) => { if (view !== "helpdesk-ticket") setReturnView(view); setSelectedId(ticket.id); onNavigate("helpdesk-ticket", ticket.id); };
  const resetForm = () => { setForm(blankForm(nextNumber)); setEditId(""); setErrors({}); };
  const startCreate = () => { setReturnView(view === "helpdesk-ticket" ? "helpdesk-tickets" : view); resetForm(); onNavigate("helpdesk-create"); };
  const startEdit = (ticket) => { setEditId(ticket.id); setForm({ number: ticket.number, date: ticket.date, category: ticket.category, subject: ticket.subject, description: ticket.description, requester: ticket.requester, requesterType: ticket.requesterType, contact: ticket.contact, email: ticket.email, department: ticket.department, priority: ticket.priority, attachments: [...ticket.attachments] }); setErrors({}); onNavigate("helpdesk-create"); };
  const setValue = (key, value) => { setForm((current) => ({ ...current, [key]: value })); setErrors((current) => ({ ...current, [key]: "" })); };
  const selectFiles = (event) => { const additions = [...event.target.files].map((file) => ({ id: `${file.name}-${file.size}-${file.lastModified}`, file, name: file.name, size: file.size, url: file.type.startsWith("image/") ? URL.createObjectURL(file) : "", type: file.type })); setValue("attachments", [...form.attachments, ...additions]); event.target.value = ""; };
  const removeFile = (fileId) => setValue("attachments", form.attachments.filter((file) => { if (file.id === fileId && file.url) URL.revokeObjectURL(file.url); return file.id !== fileId; }));
  const submitForm = (event) => {
    event.preventDefault(); const nextErrors = {};
    for (const key of ["category", "subject", "description", "requester", "department"]) if (!String(form[key] || "").trim()) nextErrors[key] = "This field is required.";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) nextErrors.email = "Enter a valid email address.";
    if (form.contact && !/^[+\d ()-]{7,20}$/.test(form.contact)) nextErrors.contact = "Enter a valid contact number.";
    setErrors(nextErrors); if (Object.values(nextErrors).some(Boolean)) return;
    if (editId) {
      updateTickets((current) => current.map((ticket) => ticket.id === editId ? { ...ticket, ...form, requester: form.requester.trim(), subject: form.subject.trim(), description: form.description.trim(), department: form.department, timeline: [...ticket.timeline, { title: "Ticket Details Updated", date: today(), detail: "Ticket information was edited." }] } : ticket));
      const updated = tickets.find((ticket) => ticket.id === editId); setSelectedId(editId); onNavigate("helpdesk-ticket", editId); notify("Ticket updated successfully.");
    } else {
      const ticket = { ...form, id: `ticket-${Date.now()}`, number: nextNumber, requester: form.requester.trim(), subject: form.subject.trim(), description: form.description.trim(), assignedTo: "Unassigned", status: "Open", createdDate: form.date, createdAt: new Date().toISOString(), dueDate: addDays(form.date, 5), firstResponseDate: "", workflowStep: "Staff", escalated: false, timeline: [{ title: "Ticket Created", date: form.date, detail: "Ticket registered through the admin desk." }, { title: "Department Selected", date: form.date, detail: form.department }, { title: "Priority Set", date: form.date, detail: form.priority }] };
      updateTickets((current) => [ticket, ...current]); setReturnView("helpdesk-tickets"); setSelectedId(ticket.id); onNavigate("helpdesk-ticket", ticket.id); addNotification(ticket, "New ticket created", ticket.subject); notify("Ticket created successfully.");
    }
    resetForm();
  };
  const changeStatus = (ticket, status) => { setLifecycleReason(""); setConfirm({ type: "status", ticket, status }); };
  const openForward = (targetStep, asEscalation = false) => { setForwardTarget(targetStep); setForwardRemarks(""); setForwardAsEscalation(asEscalation); };
  const submitForward = () => {
    if (!selected || !forwardRemarks.trim()) { notify("Forwarding remarks are required."); return; }
    if (isTerminalTicket(selected)) { notify("Resolved or closed tickets cannot be forwarded."); return; }
    const fromStep = workflowStepFor(selected);
    const nextStep = ESCALATION_STEPS[WORKFLOW_STEP_INDEX[fromStep] + 1];
    if (!nextStep || nextStep !== forwardTarget) { notify("This ticket cannot be forwarded to that step."); return; }
    if (fromStep === "Staff" && (!selected.assignedTo || selected.assignedTo === "Unassigned")) { notify("Assign a staff member before forwarding this ticket."); return; }
    const at = new Date().toISOString();
    const actor = forwardAsEscalation ? "School Admin" : responsiblePersonFor(selected);
    const entry = { fromStep, toStep: forwardTarget, actor, at, remarks: forwardRemarks.trim(), escalation: forwardAsEscalation };
    const updated = { ...selected, status: "Escalated", workflowStep: forwardTarget, escalationLevel: WORKFLOW_STEP_INDEX[forwardTarget], lastNotifiedLevel: Math.max(selected.lastNotifiedLevel || 0, WORKFLOW_STEP_INDEX[forwardTarget]), escalated: true, assignedTo: selected.assignedTo };
    updateTickets((current) => current.map((ticket) => ticket.id !== selected.id ? ticket : { ...ticket, ...updated, assignedTo: ticket.assignedTo, responsibilityHistory: [...(ticket.responsibilityHistory || []), entry], escalationHistory: [...(ticket.escalationHistory || []), { level: WORKFLOW_STEP_INDEX[forwardTarget], date: today(), at, detail: `${forwardAsEscalation ? "Admin escalated" : `${actor} forwarded`} to ${forwardTarget}. ${forwardRemarks.trim()}` }], timeline: [...ticket.timeline, { title: `${forwardAsEscalation ? "Escalated" : "Forwarded"} to ${forwardTarget}`, date: today(), at, detail: `${actor} · ${forwardRemarks.trim()}` }] }));
    addNotification(updated, forwardAsEscalation ? "Ticket escalated" : "Ticket forwarded", `${updated.number} is now with ${responsiblePersonFor(updated)}.`);
    notify(`Ticket forwarded to ${forwardTarget}.`); setForwardTarget(""); setForwardRemarks(""); setForwardAsEscalation(false);
  };
  const doConfirm = () => {
    if (!confirm) return;
    if (confirm.type === "status" && confirm.status === "Reopened" && !lifecycleReason.trim()) { notify("Enter a reason before reopening this ticket."); return; }
    if (confirm.type === "priority") {
      const at = new Date().toISOString();
      const updated = { ...confirm.ticket, priority: confirm.priority };
      updateTickets((current) => current.map((ticket) => ticket.id === confirm.ticket.id ? { ...ticket, priority: confirm.priority, timeline: [...ticket.timeline, { title: "Priority Changed", date: today(), at, detail: confirm.priority }] } : ticket));
      addNotification(updated, "Priority changed", confirm.priority); notify(`Priority changed to ${confirm.priority}.`); setPriorityDrafts((current) => ({ ...current, [confirm.ticket.id]: "" })); setConfirm(null); return;
    }
    const status = confirm.type === "cancel" ? "Cancelled" : confirm.status;
    const at = new Date().toISOString();
    const lifecycleEntry = { date: today(), at, by: "School Admin", remarks: lifecycleReason.trim() };
    const updated = { ...confirm.ticket, status };
    updateTickets((current) => current.map((ticket) => {
      if (ticket.id !== confirm.ticket.id) return ticket;
      const reopenedEntry = { fromStep: "Completed", toStep: "Staff", actor: "School Admin", at, remarks: lifecycleReason.trim() };
      return { ...ticket, status, workflowStep: status === "Reopened" ? "Staff" : status === "Closed" || status === "Cancelled" ? "Completed" : ticket.workflowStep, workflowEndedAtStep: status === "Cancelled" ? workflowStepFor(ticket) : ticket.workflowEndedAtStep, escalated: status === "Reopened" ? false : ticket.escalated, escalationLevel: status === "Reopened" ? 0 : ticket.escalationLevel, closureHistory: status === "Closed" ? [...(ticket.closureHistory || []), lifecycleEntry] : ticket.closureHistory, reopenHistory: status === "Reopened" ? [...(ticket.reopenHistory || []), lifecycleEntry] : ticket.reopenHistory, responsibilityHistory: status === "Reopened" ? [...(ticket.responsibilityHistory || []), reopenedEntry] : ticket.responsibilityHistory, timeline: [...ticket.timeline, { title: status === "Reopened" ? "Ticket Reopened" : status === "Closed" ? "Ticket Closed" : "Ticket Cancelled", date: today(), at, detail: lifecycleReason.trim() || status }] };
    }));
    if (["Reopened", "Closed", "Cancelled"].includes(status)) addNotification(updated, `Ticket ${status.toLowerCase()}`, updated.subject);
    notify(confirm.type === "cancel" ? "Ticket cancelled." : `Ticket ${status.toLowerCase()}.`); setConfirm(null); setLifecycleReason("");
  };  const allowedStatuses = (ticket) => (ticket.status === "Closed" ? ["Reopened"] : ticket.status === "Cancelled" ? [] : ticket.status === "Resolved" ? ["Closed"] : ["Assigned", "In Progress", "Waiting for Response"]).filter((status) => status !== ticket.status);
  const savePriority = (ticket) => { const priority = priorityDrafts[ticket.id]; if (priority && priority !== ticket.priority) setConfirm({ type: "priority", ticket, priority }); };
  const saveDueDate = (ticket) => {
    if (!dueDateDraft || dueDateDraft === ticket.dueDate) return;
    updateTickets((current) => current.map((row) => row.id === ticket.id ? { ...row, dueDate: dueDateDraft, timeline: [...row.timeline, { title: "Due Date Updated", date: today(), detail: dateFormat(dueDateDraft) }] } : row)); notify("Due date updated.");
  };
  const escalateTicket = (ticket) => {
    if (!ticket || isTerminalTicket(ticket)) { notify("Resolved and closed tickets do not escalate."); return; }
    const currentStep = workflowStepFor(ticket);
    const stepIndex = WORKFLOW_STEP_INDEX[currentStep];
    const policyLevel = dueState(ticket, clockNow).level;
    const nextStep = ESCALATION_STEPS[stepIndex + 1];
    if (!nextStep || policyLevel <= stepIndex) { notify("This ticket is not overdue enough for the next escalation step."); return; }
    if (ticket.id !== selected?.id) { setSelectedId(ticket.id); setReturnView(view); onNavigate("helpdesk-ticket", ticket.id); }
    openForward(nextStep, true);
  };
  const refreshEscalationStatus = () => {
    const now = Date.now();
    setClockNow(now);
    const at = new Date(now).toISOString();
    let updatedCount = 0;
    updateTickets((current) => current.map((ticket) => {
      if (isTerminalTicket(ticket)) return ticket;
      const due = dueState(ticket, now);
      const currentIdx = WORKFLOW_STEP_INDEX[workflowStepFor(ticket)] ?? 0;
      if (due.level <= currentIdx) return ticket;
      updatedCount += 1;
      const nextStep = ESCALATION_STEPS[due.level];
      // Escalation never clears assignedTo — preserve the staff name.
      return {
        ...ticket,
        assignedTo: ticket.assignedTo,
        status: "Escalated",
        workflowStep: nextStep,
        escalated: true,
        escalationLevel: due.level,
        lastNotifiedLevel: Math.max(ticket.lastNotifiedLevel || 0, due.level),
        escalationHistory: [...(ticket.escalationHistory || []), { level: due.level, date: today(), at, detail: `Moved to ${nextStep} (overdue). Staff kept: ${isUnassigned(ticket) ? "Needs assignment" : ticket.assignedTo}.` }],
        responsibilityHistory: [...(ticket.responsibilityHistory || []), { fromStep: workflowStepFor(ticket), toStep: nextStep, actor: "Escalation Status Check", at, remarks: "Automatic overdue step update (Demo only - no one is contacted).", escalation: true }],
        timeline: [...ticket.timeline, { title: `Escalated to ${nextStep}`, date: today(), at, detail: `Overdue deadline reached · Assigned staff kept: ${isUnassigned(ticket) ? "Needs assignment" : ticket.assignedTo} · Demo only - no one is contacted` }],
      };
    }));
    notify(updatedCount ? `${updatedCount} overdue ticket${updatedCount === 1 ? "" : "s"} updated (Demo only - no one is contacted).` : "Escalation status refreshed. All tickets are up to date (Demo only - no one is contacted).");
  };  const selectResponseFiles = (event) => { const files = [...event.target.files].map((file) => ({ id: `${file.name}-${file.size}-${file.lastModified}`, name: file.name, size: file.size, type: file.type, url: file.type.startsWith("image/") ? URL.createObjectURL(file) : "" })); setResponseAttachments((current) => [...current, ...files]); event.target.value = ""; };
  const removeResponseFile = (id) => setResponseAttachments((current) => current.filter((file) => { if (file.id === id && file.url) URL.revokeObjectURL(file.url); return file.id !== id; }));
  const submitResponse = (event) => {
    event.preventDefault();
    if (!selected || isTerminalTicket(selected)) { notify("Reopen this ticket before adding a response."); return; }
    if (workflowStepFor(selected) === "Staff" && (!selected.assignedTo || selected.assignedTo === "Unassigned")) { notify("Assign a staff member before adding a staff response."); return; }
    if (!responseForm.message.trim()) { notify("Enter a response message first."); return; }
    const at = new Date().toISOString();
    const internal = responseForm.type === "Internal Note";
    const response = { id: `response-${Date.now()}`, number: (selected.responses?.length || 0) + 1, sender: internal ? "School Admin" : responsiblePersonFor(selected), senderType: internal ? "Admin" : workflowStepFor(selected), type: responseForm.type, message: responseForm.message.trim(), date: formatDateTime(at), createdAt: at, attachments: responseAttachments.map(({ id, name, size, type, url }) => ({ id, name, size, type, url })) };
    updateTickets((current) => current.map((ticket) => ticket.id !== selected.id ? ticket : { ...ticket, status: ["Open", "Assigned", "Reopened"].includes(ticket.status) ? "In Progress" : ticket.status, responses: [...(ticket.responses || []), response], firstResponseDate: ticket.firstResponseDate || today(), timeline: [...ticket.timeline, { title: internal ? "Internal Note Added" : `${response.senderType} Response Added`, date: today(), at, detail: `${response.sender} · ${response.message.slice(0, 100)}` }] }));
    addNotification(selected, internal ? "Internal note added" : "Ticket response added", selected.subject); setResponseForm({ message: "", type: "Public Response" }); setResponseAttachments([]); notify(`${response.type} added to the conversation.`);
  };
  const saveResolution = (event) => {
    event.preventDefault();
    if (!selected || isTerminalTicket(selected)) { notify("This ticket is already complete. Reopen it before resolving again."); return; }
    if (workflowStepFor(selected) === "Staff" && (!selected.assignedTo || selected.assignedTo === "Unassigned")) { notify("Assign a staff member before resolving this ticket."); return; }
    if (!resolutionForm.summary.trim() || !resolutionForm.description.trim()) { notify("Resolution summary and description are required."); return; }
    const at = new Date().toISOString();
    const resolvedBy = responsiblePersonFor(selected);
    const resolution = { ...resolutionForm, summary: resolutionForm.summary.trim(), description: resolutionForm.description.trim(), resolvedBy, resolvedAtStep: workflowStepFor(selected), date: resolutionForm.date || today(), resolvedAt: at, remarks: resolutionForm.remarks.trim() };
    const updated = { ...selected, status: "Resolved", workflowStep: "Completed", resolution };
    updateTickets((current) => current.map((ticket) => ticket.id !== selected.id ? ticket : { ...ticket, status: "Resolved", workflowStep: "Completed", resolution, resolutionHistory: [...(ticket.resolutionHistory || []), resolution], firstResponseDate: ticket.firstResponseDate || today(), timeline: [...ticket.timeline, { title: "Ticket Resolved", date: resolution.date, at, detail: `${resolution.summary} · Resolved by ${resolvedBy}` }] }));
    addNotification(updated, "Ticket resolved", resolution.summary); notify("Resolution saved and ticket marked resolved.");
  };  const sortBy = (key) => setSort((current) => ({ key, direction: current.key === key && current.direction === "asc" ? "desc" : "asc" }));
  const openAssignment = (ticket) => { setAssignmentTicket(ticket); setAssignmentForm({ department: ticket.department, staff: isUnassigned(ticket) ? "" : ticket.assignedTo, date: today(), remarks: "" }); };
  const confirmAssignment = () => {
    if (!assignmentTicket || !assignmentForm.staff) return;
    const target = assignmentTicket;
    const lockedDepartment = target.department;
    const oldStaff = target.assignedTo || "Unassigned";
    const wasUnassigned = isUnassigned(target);
    const at = new Date().toISOString();
    const note = assignmentForm.remarks.trim();
    updateTickets((current) => current.map((ticket) => ticket.id !== target.id ? ticket : ({
      ...ticket,
      department: lockedDepartment,
      assignedTo: assignmentForm.staff,
      workflowStep: ticket.workflowStep || "Staff",
      status: ["Open", "Reopened"].includes(ticket.status) ? "Assigned" : ticket.status,
      assignmentHistory: [...(ticket.assignmentHistory || []), { previousDepartment: lockedDepartment, department: lockedDepartment, previousStaff: oldStaff, staff: assignmentForm.staff, date: today(), at, remarks: note || "—" }],
      timeline: [...ticket.timeline, { title: wasUnassigned ? "Staff Assigned" : "Staff Reassigned", date: today(), at, detail: `${lockedDepartment} · ${wasUnassigned ? assignmentForm.staff : `${oldStaff} → ${assignmentForm.staff}`}${note ? ` · ${note}` : ""}` }],
    })));
    addNotification({ ...target, assignedTo: assignmentForm.staff }, wasUnassigned ? "Ticket assigned" : "Ticket reassigned", assignmentForm.staff);
    setSelectedId(target.id); setAssignmentTicket(null); notify(wasUnassigned ? "Ticket assigned successfully." : "Ticket reassigned successfully.");
  };
  const openTransfer = (ticket) => { setTransferTicket(ticket); setTransferForm({ to: "", reason: "" }); };
  const confirmTransfer = () => {
    if (!transferTicket || !transferForm.to || transferForm.to === transferTicket.department || !transferForm.reason.trim()) return;
    const target = transferTicket;
    const fromDept = target.department;
    const toDept = transferForm.to;
    const reason = transferForm.reason.trim();
    const prevStaff = isUnassigned(target) ? "Unassigned" : target.assignedTo;
    const at = new Date().toISOString();
    updateTickets((current) => current.map((ticket) => ticket.id !== target.id ? ticket : ({
      ...ticket,
      department: toDept,
      assignedTo: "Unassigned",
      workflowStep: "Staff",
      status: "Open",
      transferHistory: [...(ticket.transferHistory || []), { from: fromDept, to: toDept, previousStaff: prevStaff, reason, date: today(), at, by: "School Admin" }],
      timeline: [...ticket.timeline, { title: "Department Transferred", date: today(), at, detail: `${fromDept} → ${toDept} · Reason: ${reason} · Previous staff (${prevStaff}) cleared — needs assignment` }],
    })));
    addNotification({ ...target, department: toDept, assignedTo: "Unassigned" }, "Ticket transferred", `${fromDept} → ${toDept} (Needs assignment)`);
    setSelectedId(target.id); setTransferTicket(null); notify(`Transferred to ${toDept}. Needs assignment.`);
  };
  const pageSubtitle = {
    "helpdesk-dashboard": "Overview of school helpdesk tickets, status trends, and recent escalations.",
    "helpdesk-tickets": "Search, filter, and open any ticket in the school helpdesk.",
    "helpdesk-create": "Enter the ticket details to log a new request or update an existing one.",
    "helpdesk-ticket": "Follow the ticket progress, check who has it now, and take the next step.",
    "helpdesk-ticket-assignment": "Assign unassigned tickets or reassign staff within the ticket's department.",
    "helpdesk-department-allocation": "Transfer tickets to another department. Transferred tickets clear their old staff and need new assignment.",
    "helpdesk-priority-escalation": "See ticket deadlines, who has each ticket now, and when it moves to the next person.",
    "helpdesk-response-management": "Open a ticket to send a reply or add an internal note.",
    "helpdesk-resolution-tracking": "Review resolution summaries and close or reopen tickets.",
    "helpdesk-query-reports": "Filter helpdesk reports and export them to Excel, PDF, or Print.",
  }[view] || "Helpdesk & Grievance Management · Frontend demo workspace";  const moneylessTooltip = (value, name) => [value, name];
  const cardData = [["Total Tickets", metrics.total, TicketCheck, "#2563EB", "#EFF6FF"], ["Open Tickets", metrics.open, CircleHelp, "#2563EB", "#EFF6FF"], ["Assigned Tickets", metrics.assigned, UserRound, "#7C3AED", "#F5F3FF"], ["In Progress", metrics.progress, Activity, "#D97706", "#FFFBEB"], ["Waiting for Response", metrics.waiting, MessageSquare, "#0891B2", "#ECFEFF"], ["Resolved", metrics.resolved, CheckCircle2, "#16A34A", "#F0FDF4"], ["Closed", metrics.closed, Check, "#64748B", "#F1F5F9"], ["Critical Priority", metrics.critical, AlertTriangle, "#DC2626", "#FEF2F2"], ["High Priority", tickets.filter((ticket) => ticket.priority === "High").length, AlertTriangle, priorityColor.High, "#FFFBEB"], ["Escalated Tickets", metrics.escalated, ShieldAlert, "#C2410C", "#FFF7ED"], ["Overdue Tickets", dueMetrics.overdue, Clock, "#DC2626", "#FEF2F2"], ["Due Soon Tickets", dueMetrics.soon, Clock3, "#D97706", "#FFFBEB"]];

  return <div className="hd-page"><style>{styles}</style>
    <header className="hd-head"><div><h1>{view === "helpdesk-ticket" ? "Ticket Details" : view === "helpdesk-create" ? (editId ? "Edit Ticket" : "Create New Ticket") : view === "helpdesk-tickets" ? "All Tickets" : view === "helpdesk-ticket-assignment" ? "Ticket Assignment" : view === "helpdesk-department-allocation" ? "Department-wise Allocation" : view === "helpdesk-priority-escalation" ? "Priority & Escalation" : view === "helpdesk-response-management" ? "Response Management" : view === "helpdesk-resolution-tracking" ? "Resolution Tracking" : view === "helpdesk-query-reports" ? "Query Reports" : "Helpdesk Dashboard"}</h1><p>{pageSubtitle}</p></div><div className="hd-actions" style={{ position: "relative" }}><button className="hd-icon-btn" aria-label="Notifications" onClick={() => setShowNotifications((value) => !value)}><Bell size={17} />{unreadCount > 0 && <span style={{ marginLeft: 3, background: "#DC2626", color: "white", borderRadius: 999, padding: "1px 5px", fontSize: 10 }}>{unreadCount}</span>}</button>{showNotifications && <div className="hd-card" style={{ position: "absolute", zIndex: 20, right: 0, top: 40, width: "min(90vw,360px)", maxHeight: 390, overflow: "auto", margin: 0 }}><div className="hd-card-title">Notifications <button className="hd-link" onClick={() => updateNotifications((items) => items.map((item) => ({ ...item, read: true })))}>Mark all read</button></div>{notifications.length ? notifications.map((item) => <div key={item.id} style={{ padding: "9px 0", borderTop: "1px solid #E2E8F0", display: "flex", justifyContent: "space-between", gap: 8 }}><div><b style={{ fontSize: 12 }}>{item.title}</b><div className="hd-muted">{item.number} · {item.detail} · {item.date}</div><button className="hd-link" onClick={() => { const ticket = tickets.find((row) => row.id === item.ticketId); if (ticket) goView(ticket); setShowNotifications(false); }}>View ticket</button></div>{!item.read && <button className="hd-link" onClick={() => updateNotifications((rows) => rows.map((row) => row.id === item.id ? { ...row, read: true } : row))}>Read</button>}</div>) : <div className="hd-muted">No notifications</div>}</div>}{view === "helpdesk-ticket" ? <Button icon={ArrowLeft} onClick={() => onNavigate(returnView || "helpdesk-tickets")}>Back to previous page</Button> : <>{view !== "helpdesk-dashboard" && <Button icon={ArrowLeft} onClick={() => onNavigate("helpdesk-dashboard")}>Dashboard</Button>}{view !== "helpdesk-ticket-assignment" && <Button icon={UserRoundPlus} onClick={() => onNavigate("helpdesk-ticket-assignment")}>Ticket Assignment</Button>}{view !== "helpdesk-department-allocation" && <Button icon={ArrowRightLeft} onClick={() => onNavigate("helpdesk-department-allocation")}>Department Allocation</Button>}{view !== "helpdesk-priority-escalation" && <Button icon={Siren} onClick={() => onNavigate("helpdesk-priority-escalation")}>Priority & Escalation</Button>}{view === "helpdesk-tickets" && <Button icon={Plus} variant="primary" onClick={startCreate}>Create New Ticket</Button>}</>}</div></header>

    {view === "helpdesk-dashboard" && <>
      <div className="hd-grid" style={{ marginBottom: 14 }}>{cardData.map(([label, value, Icon, color, background]) => <div className="hd-stat" key={label}><div className="hd-stat-icon" style={{ color, background }}><Icon size={19} /></div><div><div className="hd-stat-label">{label}</div><div className="hd-stat-value">{value}</div></div></div>)}</div>
      <div className="hd-grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,390px),1fr))" }}>
        <Panel title="Ticket Status Overview"><div className="hd-chart">{statusData.length ? <ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={statusData} dataKey="count" nameKey="name" innerRadius={54} outerRadius={84} paddingAngle={3}>{statusData.map((row) => <Cell key={row.name} fill={row.color} />)}</Pie><Tooltip formatter={moneylessTooltip} /><Legend verticalAlign="bottom" height={34} /></PieChart></ResponsiveContainer> : <div className="hd-empty">No data</div>}</div></Panel>
        <Panel title="Priority Distribution"><div className="hd-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={priorityData}><CartesianGrid stroke="#E8EEF5" vertical={false} /><XAxis dataKey="name" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" name="Tickets" radius={[5, 5, 0, 0]}>{priorityData.map((row) => <Cell key={row.name} fill={row.color} />)}</Bar></BarChart></ResponsiveContainer></div></Panel>
        <Panel title="Department-wise Tickets"><div className="hd-chart">{departmentData.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={departmentData} layout="vertical" margin={{ left: 8, right: 16 }}><CartesianGrid stroke="#E8EEF5" horizontal={false} /><XAxis type="number" allowDecimals={false} /><YAxis type="category" dataKey="department" width={110} tick={{ fontSize: 10 }} /><Tooltip /><Bar dataKey="count" name="Tickets" fill="#2563EB" radius={[0, 5, 5, 0]} /></BarChart></ResponsiveContainer> : <div className="hd-empty">No data</div>}</div></Panel>
        <Panel title="Monthly Ticket Trends"><div className="hd-chart">{trendData.length ? <ResponsiveContainer width="100%" height="100%"><BarChart data={trendData}><CartesianGrid stroke="#E8EEF5" vertical={false} /><XAxis dataKey="month" /><YAxis allowDecimals={false} /><Tooltip /><Bar dataKey="count" name="Tickets" fill="#7C3AED" radius={[5, 5, 0, 0]} /></BarChart></ResponsiveContainer> : <div className="hd-empty">No data</div>}</div></Panel>
      </div>
      <Panel title="Recent Tickets" action={<button className="hd-link" onClick={() => onNavigate("helpdesk-tickets")}>View all tickets <ArrowRight size={13} /></button>}><div className="hd-table-wrap"><table className="hd-table" style={{ minWidth: 850 }}><thead><tr>{["Ticket Number", "Subject", "Requester", "Department", "Priority", "Status", "Created Date", "Action"].map((x) => <th key={x}>{x}</th>)}</tr></thead><tbody>{[...tickets].sort((a, b) => b.createdDate.localeCompare(a.createdDate)).slice(0, 6).map((ticket) => <tr key={ticket.id}><td>{ticket.number}</td><td style={{ fontWeight: 650 }}>{ticket.subject}</td><td>{ticket.requester}</td><td>{ticket.department}</td><td><Badge color={priorityColor[ticket.priority]}>{ticket.priority}</Badge></td><td><Badge color={statusColor[ticket.status]}>{ticket.status}</Badge></td><td>{dateFormat(ticket.createdDate)}</td><td><button className="hd-icon-btn" onClick={() => goView(ticket)} title="View"><Eye size={14} /></button></td></tr>)}</tbody></table></div></Panel>
      <Panel title="Recent Escalation Activity" action={<Button icon={Siren} onClick={() => onNavigate("helpdesk-priority-escalation")}>Open escalation queue</Button>}>{tickets.flatMap((ticket) => (ticket.escalationHistory || []).map((entry) => ({ ...entry, ticket }))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).length ? <div className="hd-timeline">{tickets.flatMap((ticket) => (ticket.escalationHistory || []).map((entry) => ({ ...entry, ticket }))).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map((entry, index) => <div className="hd-time-item" key={`${entry.ticket.id}-${index}`}><span className="hd-time-dot" /><b>{entry.ticket.number} · Level {entry.level}</b><div className="hd-muted">{dateFormat(entry.date)} · {entry.detail}</div></div>)}</div> : <div className="hd-muted">No escalation activity yet.</div>}</Panel>
    </>}

    {view === "helpdesk-ticket-assignment" && <>
      <Panel title="Assign or Reassign Staff" action={<span className="hd-muted">{assignmentRows.length} active ticket{assignmentRows.length === 1 ? "" : "s"}</span>}>
        <div className="hd-filters">
          <Field label="Search" className="hd-search"><div style={{ position: "relative" }}><Search size={15} style={{ position: "absolute", left: 9, top: 10, color: "#64748B" }} /><input style={{ paddingLeft: 30 }} value={assignmentQuery} onChange={(event) => { setAssignmentQuery(event.target.value); setAssignmentPage(1); }} placeholder="Ticket number or subject" /></div></Field>
          <Field label="Department"><select value={assignmentFilters.department} onChange={(event) => { setAssignmentFilters({ ...assignmentFilters, department: event.target.value }); setAssignmentPage(1); }}><option>All</option>{DEPARTMENTS.map((department) => <option key={department}>{department}</option>)}</select></Field>
          <Field label="Priority"><select value={assignmentFilters.priority} onChange={(event) => { setAssignmentFilters({ ...assignmentFilters, priority: event.target.value }); setAssignmentPage(1); }}><option>All</option>{PRIORITIES.map((priority) => <option key={priority}>{priority}</option>)}</select></Field>
          <Field label="Status"><select value={assignmentFilters.status} onChange={(event) => { setAssignmentFilters({ ...assignmentFilters, status: event.target.value }); setAssignmentPage(1); }}><option>All</option><option>Needs assignment</option>{STATUSES.filter((status) => !["Resolved", "Closed", "Cancelled"].includes(status)).map((status) => <option key={status}>{status}</option>)}</select></Field>
          <Button icon={RotateCcw} onClick={() => { setAssignmentQuery(""); setAssignmentFilters({ department: "All", priority: "All", status: "All" }); setAssignmentPage(1); }}>Reset</Button>
        </div>
      </Panel>
      <div className="hd-card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="hd-table-wrap" style={{ border: 0 }}>
          <table className="hd-table" style={{ minWidth: 780 }}>
            <thead><tr>{[["number", "Ticket"], ["subject", "Subject"], ["department", "Department"], ["priority", "Priority"], ["assignedTo", "Assigned Staff"], ["status", "Status"], ["actions", "Action"]].map(([key, label]) => <th key={key} onClick={() => key !== "actions" && setAssignmentSort((old) => ({ key, direction: old.key === key && old.direction === "asc" ? "desc" : "asc" }))} style={{ cursor: key === "actions" ? "default" : "pointer" }}>{label}{assignmentSort.key === key ? (assignmentSort.direction === "asc" ? " ↑" : " ↓") : ""}</th>)}</tr></thead>
            <tbody>
              {assignmentRows.slice((assignmentPage - 1) * pageSize, assignmentPage * pageSize).map((ticket) => (
                <tr key={ticket.id}>
                  <td><button className="hd-link" onClick={() => goView(ticket)}>{ticket.number}</button></td>
                  <td style={{ fontWeight: 650 }}>{ticket.subject}</td>
                  <td>{ticket.department}</td>
                  <td><Badge color={priorityColor[ticket.priority]}>{ticket.priority}</Badge></td>
                  <td>{isUnassigned(ticket) ? <span className="hd-status-pill">Needs assignment</span> : ticket.assignedTo}</td>
                  <td><Badge color={statusColor[ticket.status]}>{ticket.status}</Badge></td>
                  <td><Button variant={isUnassigned(ticket) ? "primary" : ""} icon={UserRoundPlus} onClick={() => openAssignment(ticket)}>{isUnassigned(ticket) ? "Assign" : "Reassign"}</Button></td>
                </tr>
              ))}
              {assignmentRows.length === 0 && <tr><td colSpan="7" className="hd-empty">No matching active tickets found</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
      <div className="hd-pages"><span>Page {assignmentPage} of {Math.max(1, Math.ceil(assignmentRows.length / pageSize))}</span><button className="hd-icon-btn" disabled={assignmentPage <= 1} onClick={() => setAssignmentPage((value) => value - 1)}><ArrowLeft size={14} /></button><button className="hd-icon-btn" disabled={assignmentPage >= Math.ceil(assignmentRows.length / pageSize)} onClick={() => setAssignmentPage((value) => value + 1)}><ArrowRight size={14} /></button></div>
    </>}

    {view === "helpdesk-department-allocation" && <>
      <div className="hd-grid" style={{ marginBottom: 14 }}>
        {[["Departments", deptSummary.departments, Building2, "#2563EB", "#EFF6FF"], ["Total Tickets", deptSummary.total, TicketCheck, "#334155", "#F1F5F9"], ["Needs Assignment", deptSummary.unassigned, CircleHelp, "#DC2626", "#FEF2F2"], ["Transfers Recorded", deptSummary.transfers, ArrowRightLeft, "#7C3AED", "#F5F3FF"]].map(([label, value, Icon, color, background]) => (
          <div className="hd-stat" key={label}><div className="hd-stat-icon" style={{ color, background }}><Icon size={19} /></div><div><div className="hd-stat-label">{label}</div><div className="hd-stat-value">{value}</div></div></div>
        ))}
      </div>
      <Panel title="Department Overview">
        <div className="hd-table-wrap">
          <table className="hd-table" style={{ minWidth: 680 }}>
            <thead><tr>{["Department", "Total", "Needs assignment", "Assigned", "In Progress", "Resolved / Closed", "Filter"].map((label) => <th key={label}>{label}</th>)}</tr></thead>
            <tbody>
              {allocationRows.map((row) => (
                <tr key={row.department} style={{ background: allocationFilterDept === row.department ? "#EFF6FF" : undefined }}>
                  <td style={{ fontWeight: 700 }}>{row.department}</td>
                  <td>{row.total}</td>
                  <td>{row.unassigned > 0 ? <span className="hd-status-pill">{row.unassigned}</span> : 0}</td>
                  <td>{row.assigned}</td>
                  <td>{row.inProgress}</td>
                  <td>{row.resolved}</td>
                  <td><Button onClick={() => setAllocationFilterDept((current) => current === row.department ? "All" : row.department)}>{allocationFilterDept === row.department ? "Show all" : "Show tickets"}</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel title={`Transfer Tickets Between Departments${allocationFilterDept !== "All" ? ` · ${allocationFilterDept}` : ""}`} action={allocationFilterDept !== "All" ? <button className="hd-link" onClick={() => setAllocationFilterDept("All")}>Clear filter</button> : <span className="hd-muted">{allocationTickets.length} active ticket{allocationTickets.length === 1 ? "" : "s"}</span>}>
        <div className="hd-table-wrap">
          <table className="hd-table" style={{ minWidth: 740 }}>
            <thead><tr>{["Ticket", "Subject", "Current Department", "Assigned Staff", "Status", "Action"].map((label) => <th key={label}>{label}</th>)}</tr></thead>
            <tbody>
              {allocationTickets.map((ticket) => (
                <tr key={ticket.id}>
                  <td><button className="hd-link" onClick={() => goView(ticket)}>{ticket.number}</button></td>
                  <td style={{ fontWeight: 650 }}>{ticket.subject}</td>
                  <td><b>{ticket.department}</b></td>
                  <td>{isUnassigned(ticket) ? <span className="hd-status-pill">Needs assignment</span> : ticket.assignedTo}</td>
                  <td><Badge color={statusColor[ticket.status]}>{ticket.status}</Badge></td>
                  <td><Button icon={ArrowRightLeft} variant="primary" onClick={() => openTransfer(ticket)}>Transfer</Button></td>
                </tr>
              ))}
              {!allocationTickets.length && <tr><td colSpan="6" className="hd-empty">No active tickets in this department</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
    </>}

    {view === "helpdesk-priority-escalation" && <>
      <Panel
        title="How escalation works"
        action={<div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}><Button icon={RefreshCw} variant="primary" onClick={refreshEscalationStatus}>Refresh Escalation Status</Button><span className="hd-note">Demo only - no one is contacted</span></div>}
      >
        <div className="hd-flow-steps">
          <div className="hd-flow-step"><div className="hd-flow-step-icon" style={{ background: "#EFF6FF", color: "#2563EB" }}><UserRound size={19} /></div><div><b style={{ fontSize: 14, color: "#15365A" }}>Staff</b><div className="hd-muted">Works on the ticket first</div></div></div>
          <ArrowRight className="hd-flow-arrow" size={18} color="#94A3B8" />
          <div className="hd-flow-step"><div className="hd-flow-step-icon" style={{ background: "#F5F3FF", color: "#7C3AED" }}><UserCheck size={19} /></div><div><b style={{ fontSize: 14, color: "#15365A" }}>Department Head</b><div className="hd-muted">Steps in if time runs out</div></div></div>
          <ArrowRight className="hd-flow-arrow" size={18} color="#94A3B8" />
          <div className="hd-flow-step"><div className="hd-flow-step-icon" style={{ background: "#FFF7ED", color: "#C2410C" }}><Crown size={19} /></div><div><b style={{ fontSize: 14, color: "#15365A" }}>Principal</b><div className="hd-muted">Final level for overdue tickets</div></div></div>
        </div>
        <p style={{ margin: "11px 0 0", fontSize: 13, fontWeight: 650, color: "#334155" }}>Not solved in time? The ticket moves to the next person.</p>
      </Panel>

      <div className="hd-priority-grid" style={{ marginBottom: 14 }}>
        {["Critical", "High", "Medium", "Low"].map((priority) => {
          const hours = ESCALATION_RULES_HOURS[priority];
          const staffLimit = formatRuleHours(hours);
          const principalLimit = formatRuleHours(hours * 2);
          return (
            <div className="hd-priority-card" key={priority} style={{ borderTopColor: priorityColor[priority] }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 4 }}>
                <Badge color={priorityColor[priority]}>{priority}</Badge>
              </div>
              <div><b>Staff:</b> solve within {staffLimit}</div>
              <div><b>Department Head:</b> after {staffLimit}</div>
              <div><b>Principal:</b> after {principalLimit}</div>
            </div>
          );
        })}
      </div>

      <div className="hd-example-box" style={{ marginBottom: 14 }}>
        <Clock3 size={18} style={{ flex: "none", marginTop: 2 }} />
        <div><b>Example (High ticket):</b> Created Monday at 10:00 AM → Staff solves by Tuesday at 10:00 AM (1 day) → Department Head after Tuesday at 10:00 AM → Principal after Wednesday at 10:00 AM (2 days).</div>
      </div>

      <div className="hd-filter-cards">
        {[
          { key: "On Time", icon: CheckCircle2, color: "#16A34A", bg: "#F0FDF4", count: dueMetrics.onTime, hint: "Within deadline" },
          { key: "Due Soon", icon: Clock3, color: "#D97706", bg: "#FFFBEB", count: dueMetrics.soon, hint: "Less than 25% time left" },
          { key: "Overdue", icon: AlertTriangle, color: "#DC2626", bg: "#FEF2F2", count: dueMetrics.overdue, hint: "Past deadline" },
        ].map((card) => {
          const Icon = card.icon;
          const active = escalationStateFilter === card.key;
          return (
            <button
              type="button"
              key={card.key}
              className={`hd-filter-card${active ? " active" : ""}`}
              style={{ borderColor: active ? card.color : "#DCE5EF", background: active ? card.bg : "#fff" }}
              onClick={() => setEscalationStateFilter((current) => current === card.key ? "All" : card.key)}
            >
              <div className="hd-stat-icon" style={{ color: card.color, background: card.bg }}><Icon size={20} /></div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: card.color }}>{card.key}</div>
                <div className="hd-muted">{card.hint}</div>
              </div>
              <div className="hd-stat-value" style={{ color: card.color }}>{card.count}</div>
            </button>
          );
        })}
      </div>

      <Panel
        title={`Ticket Deadlines · ${escalationRows.length} ticket${escalationRows.length === 1 ? "" : "s"}${escalationStateFilter !== "All" ? ` (${escalationStateFilter})` : ""}`}
        action={escalationStateFilter !== "All" && <button className="hd-link" onClick={() => setEscalationStateFilter("All")}>Show all</button>}
      >
        <div className="hd-table-wrap">
          <table className="hd-table" style={{ minWidth: 740 }}>
            <thead><tr>{["Ticket", "Subject", "Priority", "Who has it now", "Time left / Overdue by", "Next step", "View"].map((label) => <th key={label}>{label}</th>)}</tr></thead>
            <tbody>
              {escalationRows.length ? escalationRows.map((ticket) => {
                const due = dueState(ticket, clockNow);
                const owner = responsiblePersonFor(ticket);
                const hasStaff = !isUnassigned(ticket);
                return (
                  <tr key={ticket.id}>
                    <td><button className="hd-link" onClick={() => goView(ticket)}>{ticket.number}</button></td>
                    <td style={{ fontWeight: 650 }}>{ticket.subject}</td>
                    <td><Badge color={priorityColor[ticket.priority]}>{ticket.priority}</Badge></td>
                    <td>
                      <div style={{ fontWeight: 650 }}>{owner}</div>
                      {workflowStepFor(ticket) !== "Staff" && hasStaff && <div className="hd-muted">Staff: {ticket.assignedTo}</div>}
                    </td>
                    <td>
                      <div><Badge color={due.color}>{due.label}</Badge></div>
                      <div style={{ fontSize: 12, fontWeight: 650, color: due.color, marginTop: 4 }}>{due.timeText}</div>
                    </td>
                    <td style={{ fontSize: 12, color: "#334155" }}>{nextStepFor(ticket, clockNow)}</td>
                    <td><button className="hd-icon-btn" title="View ticket" onClick={() => goView(ticket)}><Eye size={14} /></button></td>
                  </tr>
                );
              }) : <tr><td colSpan="7" className="hd-empty">No tickets match this filter</td></tr>}
            </tbody>
          </table>
        </div>
      </Panel>
    </>}

    {view === "helpdesk-query-reports" && <>
      <Panel title="Report Filters"><div className="hd-filters"><Field label="Report"><select value={reportFilters.report} onChange={(event) => updateReportFilter("report", event.target.value)}>{REPORT_TYPES.map((type) => <option key={type}>{type}</option>)}</select></Field><Field label="From Date"><input type="date" value={reportFilters.from} onChange={(event) => updateReportFilter("from", event.target.value)} /></Field><Field label="To Date"><input type="date" value={reportFilters.to} onChange={(event) => updateReportFilter("to", event.target.value)} /></Field><Field label="Department"><select value={reportFilters.department} onChange={(event) => updateReportFilter("department", event.target.value)}><option>All</option>{DEPARTMENTS.map((department) => <option key={department}>{department}</option>)}</select></Field><Field label="Priority"><select value={reportFilters.priority} onChange={(event) => updateReportFilter("priority", event.target.value)}><option>All</option>{PRIORITIES.map((priority) => <option key={priority}>{priority}</option>)}</select></Field><Field label="Status"><select value={reportFilters.status} onChange={(event) => updateReportFilter("status", event.target.value)}><option>All</option>{STATUSES.map((status) => <option key={status}>{status}</option>)}</select></Field><Field label="Assigned Staff"><select value={reportFilters.staff} onChange={(event) => updateReportFilter("staff", event.target.value)}><option>All</option>{[...new Set(tickets.map((ticket) => ticket.assignedTo || "Unassigned"))].map((staff) => <option key={staff}>{staff}</option>)}</select></Field><Button icon={Search} variant="primary" onClick={runReportSearch}>Search</Button><Button icon={RotateCcw} onClick={() => { setReportFilters({ report: "Daily", from: "", to: "", department: "All", priority: "All", status: "All", staff: "All" }); setAppliedReportFilters(null); }}>Reset</Button></div></Panel>
      {appliedReportFilters ? <>
        <div className="hd-actions" style={{ justifyContent: "flex-end", marginBottom: 12 }}><Button icon={FileSpreadsheet} onClick={downloadReportExcel}>Export Excel</Button><Button icon={Download} onClick={printQueryReport}>Download PDF</Button><Button icon={Printer} onClick={printQueryReport}>Print</Button></div>
        <div className="hd-grid" style={{ marginBottom: 14 }}>{[["Matching Tickets", reportSourceRows.length, TicketCheck, "#2563EB", "#EFF6FF"], ["Resolved / Closed", reportSourceRows.filter((ticket) => ["Resolved", "Closed"].includes(ticket.status)).length, CheckCircle2, "#16A34A", "#F0FDF4"], ["Pending", reportSourceRows.filter((ticket) => !["Resolved", "Closed", "Cancelled"].includes(ticket.status)).length, Clock3, "#D97706", "#FFFBEB"], ["Escalated", reportSourceRows.filter(isTicketEscalated).length, ShieldAlert, "#C2410C", "#FFF7ED"]].map(([label, value, Icon, color, background]) => <div className="hd-stat" key={label}><div className="hd-stat-icon" style={{ color, background }}><Icon size={19} /></div><div><div className="hd-stat-label">{label}</div><div className="hd-stat-value">{value}</div></div></div>)}</div>
        <div className="hd-grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,390px),1fr))" }}>
          {[{ title: "Monthly Ticket Trend", data: reportChartData.monthly, key: "month", color: "#2563EB", type: "line" }, { title: "Department-wise Tickets", data: reportChartData.departments, key: "name", color: "#7C3AED" }, { title: "Priority Distribution", data: reportChartData.priorities, key: "name", color: "#D97706" }, { title: "Status Distribution", data: reportChartData.statuses, key: "name", color: "#0891B2" }, { title: "Resolution Performance", data: reportChartData.resolutions, key: "name", color: "#16A34A" }].map((chart) => <Panel key={chart.title} title={chart.title}><div className="hd-chart">{chart.data.length ? <ResponsiveContainer width="100%" height="100%">{chart.type === "line" ? <LineChart data={chart.data}><CartesianGrid stroke="#E8EEF5" vertical={false} /><XAxis dataKey={chart.key} /><YAxis allowDecimals={false} /><Tooltip /><Legend /><Line type="monotone" dataKey="count" name="Tickets" stroke={chart.color} strokeWidth={3} dot /></LineChart> : <BarChart data={chart.data} layout={chart.title === "Department-wise Tickets" ? "vertical" : "horizontal"} margin={{ left: chart.title === "Department-wise Tickets" ? 5 : 10, right: 16 }}><CartesianGrid stroke="#E8EEF5" vertical={false} /><XAxis type={chart.title === "Department-wise Tickets" ? "number" : "category"} dataKey={chart.title === "Department-wise Tickets" ? undefined : chart.key} allowDecimals={false} /><YAxis type={chart.title === "Department-wise Tickets" ? "category" : "number"} dataKey={chart.title === "Department-wise Tickets" ? chart.key : undefined} width={110} allowDecimals={false} tick={{ fontSize: 10 }} /><Tooltip /><Legend /><Bar dataKey="count" name="Tickets" fill={chart.color} radius={[0, 5, 5, 0]} /></BarChart>}</ResponsiveContainer> : <div className="hd-empty">No data</div>}</div></Panel>)}
        </div>
        <Panel title={reportTitle} action={<span className="hd-muted">Generated {new Date().toLocaleString("en-IN")}</span>}><p className="hd-muted" style={{ marginTop: -7 }}>{reportFilterSummary}</p><div className="hd-table-wrap"><table className="hd-table" style={{ minWidth: Math.max(760, reportOutput.columns.length * 130) }}><thead><tr>{reportOutput.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead><tbody>{reportOutput.rows.length ? reportOutput.rows.map((row, index) => <tr key={index}>{row.map((value, cellIndex) => <td key={`${index}-${cellIndex}`}>{value}</td>)}</tr>) : <tr><td colSpan={Math.max(1, reportOutput.columns.length)} className="hd-empty">No tickets found</td></tr>}</tbody>{reportOutput.total.length > 0 && <tfoot><tr>{reportOutput.total.map((value, index) => <td key={index} style={{ fontWeight: 750, background: "#EFF6FF", borderTop: "2px solid #CBD5E1" }}>{value}</td>)}</tr></tfoot>}</table></div></Panel>
      </> : <Panel title="Ready to search"><p className="hd-muted">Choose report filters and click Search to view matching demo data.</p></Panel>}
    </>}

    {view === "helpdesk-response-management" && <Panel title="Ticket Conversations"><div className="hd-muted" style={{ marginBottom: 12 }}>Open a ticket to add a public response or an internal note. All messages remain in frontend demo state.</div><div className="hd-table-wrap"><table className="hd-table" style={{ minWidth: 850 }}><thead><tr>{["Ticket Number", "Subject", "Requester", "Department", "Status", "Responses", "Latest Message", "Action"].map((label) => <th key={label}>{label}</th>)}</tr></thead><tbody>{tickets.map((ticket) => { const latest = ticket.responses?.at(-1); return <tr key={ticket.id}><td><button className="hd-link" onClick={() => goView(ticket)}>{ticket.number}</button></td><td style={{ fontWeight: 650 }}>{ticket.subject}</td><td>{ticket.requester}</td><td>{ticket.department}</td><td><Badge color={statusColor[ticket.status]}>{ticket.status}</Badge></td><td>{ticket.responses?.length || 0}</td><td>{latest ? `${latest.sender}: ${latest.message.slice(0, 55)}` : "No responses yet"}</td><td><Button icon={MessageSquare} onClick={() => goView(ticket)}>Open Conversation</Button></td></tr>; })}{!tickets.length && <tr><td colSpan="8" className="hd-empty">No tickets found</td></tr>}</tbody></table></div></Panel>}

    {view === "helpdesk-resolution-tracking" && <Panel title="Resolution Tracking"><div className="hd-muted" style={{ marginBottom: 12 }}>Resolution details, closure remarks and reopen reasons are maintained on each ticket.</div><div className="hd-table-wrap"><table className="hd-table" style={{ minWidth: 980 }}><thead><tr>{["Ticket Number", "Subject", "Status", "Priority", "Department", "Assigned Staff", "Resolution Status", "Resolution Date", "Action"].map((label) => <th key={label}>{label}</th>)}</tr></thead><tbody>{tickets.map((ticket) => <tr key={ticket.id}><td><button className="hd-link" onClick={() => goView(ticket)}>{ticket.number}</button></td><td style={{ fontWeight: 650 }}>{ticket.subject}</td><td><Badge color={statusColor[ticket.status]}>{ticket.status}</Badge></td><td><Badge color={priorityColor[ticket.priority]}>{ticket.priority}</Badge></td><td>{ticket.department}</td><td>{isUnassigned(ticket) ? <span className="hd-status-pill">Needs assignment</span> : ticket.assignedTo}</td><td>{ticket.resolution ? ticket.resolution.summary : ticket.status === "Resolved" ? "Resolved · details pending" : "Pending"}</td><td>{ticket.resolution?.date ? dateFormat(ticket.resolution.date) : "—"}</td><td><Button icon={Eye} onClick={() => goView(ticket)}>{ticket.resolution ? "View / Edit" : "Resolve"}</Button></td></tr>)}{!tickets.length && <tr><td colSpan="9" className="hd-empty">No tickets found</td></tr>}</tbody></table></div></Panel>}

    {view === "helpdesk-tickets" && <>
      <Panel title="Search & Filters"><div className="hd-filters"><Field label="Search ticket" className="hd-search"><div style={{ position: "relative" }}><Search size={15} style={{ position: "absolute", left: 9, top: 10, color: "#64748B" }} /><input style={{ paddingLeft: 30 }} value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Number, subject or requester" /></div></Field><Field label="Ticket Status"><select value={filters.status} onChange={(event) => { setFilters({ ...filters, status: event.target.value }); setPage(1); }}><option>All</option>{STATUSES.map((x) => <option key={x}>{x}</option>)}</select></Field><Field label="Priority"><select value={filters.priority} onChange={(event) => { setFilters({ ...filters, priority: event.target.value }); setPage(1); }}><option>All</option>{PRIORITIES.map((x) => <option key={x}>{x}</option>)}</select></Field><Field label="Department"><select value={filters.department} onChange={(event) => { setFilters({ ...filters, department: event.target.value }); setPage(1); }}><option>All</option>{DEPARTMENTS.map((x) => <option key={x}>{x}</option>)}</select></Field><Field label="Ticket Category"><select value={filters.category} onChange={(event) => { setFilters({ ...filters, category: event.target.value }); setPage(1); }}><option>All</option>{CATEGORIES.map((x) => <option key={x}>{x}</option>)}</select></Field><Field label="Created From"><input type="date" value={filters.from} onChange={(event) => { setFilters({ ...filters, from: event.target.value }); setPage(1); }} /></Field><Field label="Created To"><input type="date" value={filters.to} onChange={(event) => { setFilters({ ...filters, to: event.target.value }); setPage(1); }} /></Field><Button icon={RotateCcw} onClick={() => { setQuery(""); setFilters({ status: "All", priority: "All", department: "All", category: "All", from: "", to: "" }); setPage(1); }}>Reset</Button></div></Panel>
      <Panel title={`${filtered.length} ticket${filtered.length === 1 ? "" : "s"}`}><TicketTable rows={visibleRows} onView={goView} onEdit={startEdit} onStatus={changeStatus} onAssign={openAssignment} onPriorityChange={(id, value) => setPriorityDrafts((current) => ({ ...current, [id]: value }))} priorityDrafts={priorityDrafts} onSavePriority={savePriority} sort={sort} sortBy={sortBy} /><div className="hd-pages"><span>Page {page} of {totalPages}</span><button className="hd-icon-btn" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}><ArrowLeft size={14} /></button><button className="hd-icon-btn" aria-label="Next page" disabled={page >= totalPages} onClick={() => setPage((value) => value + 1)}><ArrowRight size={14} /></button></div></Panel>
    </>}

    {view === "helpdesk-create" && <Panel title={editId ? `Editing ${form.number}` : `New Ticket · ${nextNumber}`}><form className="hd-form" onSubmit={submitForm} noValidate><div className="hd-form-grid"><Field label="Ticket Number"><input value={editId ? form.number : nextNumber} readOnly /></Field><Field label="Ticket Date"><input type="date" value={form.date} disabled={Boolean(editId)} onChange={(event) => setValue("date", event.target.value)} /></Field><Field label="Ticket Category *"><select value={form.category} onChange={(event) => setValue("category", event.target.value)}><option value="">Select category</option>{CATEGORIES.map((x) => <option key={x}>{x}</option>)}</select>{errors.category && <span className="hd-muted" style={{ color: "#B91C1C" }}>{errors.category}</span>}</Field><Field label="Subject *" className="hd-span-2"><input value={form.subject} onChange={(event) => setValue("subject", event.target.value)} placeholder="Briefly describe the issue" />{errors.subject && <span className="hd-muted" style={{ color: "#B91C1C" }}>{errors.subject}</span>}</Field><Field label="Priority *"><select value={form.priority} onChange={(event) => setValue("priority", event.target.value)}>{PRIORITIES.map((x) => <option key={x}>{x}</option>)}</select></Field><Field label="Description *" className="hd-span-3"><textarea value={form.description} onChange={(event) => setValue("description", event.target.value)} placeholder="Describe the request or grievance" />{errors.description && <span className="hd-muted" style={{ color: "#B91C1C" }}>{errors.description}</span>}</Field></div><h3 style={{ margin: "3px 0 -5px", fontSize: 14, color: "#163252" }}>Requester Information</h3><div className="hd-form-grid"><Field label="Requester Name *"><input value={form.requester} onChange={(event) => setValue("requester", event.target.value)} />{errors.requester && <span className="hd-muted" style={{ color: "#B91C1C" }}>{errors.requester}</span>}</Field><Field label="Requester Type"><select value={form.requesterType} onChange={(event) => setValue("requesterType", event.target.value)}>{["Student", "Parent", "Staff", "Other"].map((x) => <option key={x}>{x}</option>)}</select></Field><Field label="Department *"><select value={form.department} onChange={(event) => setValue("department", event.target.value)}><option value="">Select department</option>{DEPARTMENTS.map((x) => <option key={x}>{x}</option>)}</select>{errors.department && <span className="hd-muted" style={{ color: "#B91C1C" }}>{errors.department}</span>}</Field><Field label="Contact Number"><input value={form.contact} onChange={(event) => setValue("contact", event.target.value)} />{errors.contact && <span className="hd-muted" style={{ color: "#B91C1C" }}>{errors.contact}</span>}</Field><Field label="Email"><input type="email" value={form.email} onChange={(event) => setValue("email", event.target.value)} />{errors.email && <span className="hd-muted" style={{ color: "#B91C1C" }}>{errors.email}</span>}</Field></div><Field label="Attachments"><div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}><Button icon={FileText} onClick={() => fileInput.current?.click()}>Choose files</Button><span className="hd-muted">Files are selected locally for this demo; nothing is uploaded.</span><input ref={fileInput} type="file" multiple hidden onChange={selectFiles} /></div></Field>{form.attachments.length > 0 && <div style={{ display: "grid", gap: 7 }}>{form.attachments.map((file) => <div className="hd-attach" key={file.id}>{file.url ? <img className="hd-preview" src={file.url} alt={file.name} /> : <FileText size={19} color="#64748B" />}<div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 12, overflowWrap: "anywhere" }}>{file.name}</b><div className="hd-muted">{(file.size / 1024).toFixed(1)} KB</div></div><button type="button" className="hd-icon-btn" aria-label={`Remove ${file.name}`} onClick={() => removeFile(file.id)}><Trash2 size={14} /></button></div>)}</div>}<div className="hd-form-footer"><Button onClick={() => editId && selected ? goView(selected) : onNavigate("helpdesk-tickets")}>Cancel</Button><Button type="button" onClick={() => { resetForm(); if (editId) onNavigate("helpdesk-create"); }}>Reset</Button><Button type="submit" variant="primary" icon={editId ? Check : Send}>{editId ? "Save Changes" : "Submit Ticket"}</Button></div></form></Panel>}

    {view === "helpdesk-ticket" && (selected ? (() => {
      const flowIdx = ticketFlowIndex(selected);
      const stepName = workflowStepFor(selected);
      const due = dueState(selected, clockNow);
      const isCancelled = selected.status === "Cancelled";
      let nextLabel = "All steps completed";
      let mainAction = null;
      if (isCancelled) {
        nextLabel = "Ticket cancelled";
      } else if (selected.status === "Closed") {
        nextLabel = "Reopen if the issue returns";
        mainAction = <Button variant="primary" icon={RotateCcw} onClick={() => changeStatus(selected, "Reopened")}>Reopen Ticket</Button>;
      } else if (selected.status === "Resolved") {
        nextLabel = "Confirm resolution and close";
        mainAction = <Button variant="primary" icon={Check} onClick={() => changeStatus(selected, "Closed")}>Close Ticket</Button>;
      } else if (isUnassigned(selected)) {
        nextLabel = "Assign a staff member";
        mainAction = <Button variant="primary" icon={UserRoundPlus} onClick={() => openAssignment(selected)}>Assign Staff</Button>;
      } else if (["Open", "Assigned", "Reopened"].includes(selected.status)) {
        nextLabel = "Begin working on this ticket";
        mainAction = <Button variant="primary" icon={Activity} onClick={() => changeStatus(selected, "In Progress")}>Start Progress</Button>;
      } else {
        nextLabel = "Add resolution and finish";
        mainAction = <Button variant="primary" icon={CheckCircle2} onClick={() => document.getElementById("helpdesk-resolution")?.scrollIntoView({ behavior: "smooth", block: "center" })}>Mark Resolved</Button>;
      }
      return <>
      <Panel title="Ticket Progress" action={<div className="hd-actions"><Badge color={statusColor[selected.status]}>{selected.status}</Badge>{!isTerminalTicket(selected) && <Badge color={due.color}>{due.label}</Badge>}</div>}>
        <div className="hd-stepbar">
          {TICKET_FLOW_STEPS.map((label, index) => {
            const done = !isCancelled && index < flowIdx;
            const active = !isCancelled && index === flowIdx;
            return (
              <div key={label} className={`hd-stepbar-item${done ? " done" : active ? " active" : ""}`}>
                <span className="hd-stepbar-dot">{done ? <Check size={14} /> : index + 1}</span>
                <span>{label}</span>
              </div>
            );
          })}
        </div>
        {!isTerminalTicket(selected) && stepName !== "Staff" && (
          <div className="hd-example-box" style={{ background: "#FFF7ED", borderColor: "#FDBA74", color: "#9A3412" }}>
            <ShieldAlert size={17} style={{ flex: "none", marginTop: 1 }} />
            <div><b>Escalated to {stepName}:</b> {due.timeText}. Assigned staff kept: <b>{isUnassigned(selected) ? "Needs assignment" : selected.assignedTo}</b>.</div>
          </div>
        )}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,190px),1fr))", gap: 12, marginTop: 14, paddingTop: 14, borderTop: "1px solid #E2E8F0", alignItems: "center" }}>
          <div><div className="hd-detail-label">Who has it now</div><div style={{ fontSize: 15, fontWeight: 750, color: "#15365A" }}>{responsiblePersonFor(selected)}</div>{stepName !== "Staff" && !isUnassigned(selected) && <div className="hd-muted">Staff: {selected.assignedTo}</div>}</div>
          <div><div className="hd-detail-label">Department</div><div style={{ fontSize: 15, fontWeight: 750, color: "#15365A" }}>{selected.department}</div></div>
          <div><div className="hd-detail-label">Next action</div><div style={{ fontSize: 13, color: "#475569", marginTop: 2 }}>{nextLabel}</div></div>
          {mainAction && <div style={{ display: "flex", justifyContent: "flex-end" }}>{mainAction}</div>}
        </div>
      </Panel>
      <Panel title={selected.number} action={<div className="hd-actions"><Badge color={priorityColor[selected.priority]}>{selected.priority}</Badge><Button icon={Pencil} onClick={() => startEdit(selected)}>Edit Ticket</Button></div>}><h2 style={{ margin: "0 0 14px", fontSize: 20, color: "#163252" }}>{selected.subject}</h2><div className="hd-detail-grid">{[["Requester", `${selected.requester} · ${selected.requesterType}`], ["Category", selected.category], ["Created Date", dateFormat(selected.createdDate)], ["Priority", selected.priority], ["Current Status", selected.status], ["Department", selected.department], ["Current Responsible Person", responsiblePersonFor(selected)], ["Assigned Staff", selected.assignedTo || "Unassigned"], ["Due Date", dateFormat(selected.dueDate)], ["Contact", selected.contact || "—"], ["Email", selected.email || "—"]].map(([label, value]) => <div key={label}><div className="hd-detail-label">{label}</div><div className="hd-detail-value">{value}</div></div>)}</div><div style={{ borderTop: "1px solid #E2E8F0", marginTop: 16, paddingTop: 14 }}><div className="hd-detail-label">Description</div><div className="hd-description">{selected.description}</div></div></Panel>
      <div className="hd-grid" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,330px),1fr))" }}><Panel title="Priority and due date"><div className="hd-filters"><Field label="Priority"><select value={priorityDrafts[selected.id] ?? selected.priority} onChange={(event) => setPriorityDrafts((current) => ({ ...current, [selected.id]: event.target.value }))}>{PRIORITIES.map((priority) => <option key={priority}>{priority}</option>)}</select></Field><Button variant="primary" icon={Save} disabled={!priorityDrafts[selected.id] || priorityDrafts[selected.id] === selected.priority} onClick={() => savePriority(selected)}>Save Priority</Button><Field label="Due Date"><input type="date" value={dueDateDraft || selected.dueDate || ""} onChange={(event) => setDueDateDraft(event.target.value)} /></Field><Button icon={Save} onClick={() => saveDueDate(selected)}>Save Due Date</Button></div></Panel><Panel title="Workflow status"><div className="hd-filters"><Field label="Allowed status"><select value={statusDraft} onChange={(event) => setStatusDraft(event.target.value)}><option value="">Choose allowed status</option>{allowedStatuses(selected).map((status) => <option key={status}>{status}</option>)}</select></Field><Button variant="primary" disabled={!statusDraft || !allowedStatuses(selected).includes(statusDraft)} onClick={() => { changeStatus(selected, statusDraft); setStatusDraft(""); }}>Update Status</Button></div><div className="hd-muted" style={{ marginTop: 10 }}>Resolved tickets may be closed. Closed tickets may be reopened with a reason.</div></Panel></div>
      <Panel title="Responsibility workflow"><div style={{ display: "grid", gridTemplateColumns: "repeat(3,minmax(0,1fr))", gap: 9, marginBottom: 14 }}>{ESCALATION_STEPS.map((step, index) => { const terminal = isTerminalTicket(selected); const displayedStep = terminal ? (selected.resolution?.resolvedAtStep || selected.resolutionHistory?.at(-1)?.resolvedAtStep || selected.workflowEndedAtStep || "Staff") : workflowStepFor(selected); const activeIndex = WORKFLOW_STEP_INDEX[displayedStep] ?? 0; const completed = terminal ? index <= activeIndex : index < activeIndex; const active = !terminal && index === activeIndex; const skipped = terminal && index > activeIndex; const history = (selected.responsibilityHistory || []).filter((entry) => entry.toStep === step); return <div key={step} style={{ border: `1px solid ${active ? "#2563EB" : completed ? "#86EFAC" : "#DCE5EF"}`, background: active ? "#EFF6FF" : completed ? "#F0FDF4" : "#F8FAFC", borderRadius: 10, padding: 12 }}><div className="hd-muted">STEP {index + 1} · {completed ? "Completed" : active ? "Current" : skipped ? "Not needed" : "Pending"}</div><b style={{ display: "block", margin: "5px 0" }}>{step}</b><div style={{ fontSize: 12 }}>{active ? responsiblePersonFor(selected) : history.at(-1)?.actor || (skipped ? "Not required after resolution" : step === "Staff" ? selected.assignedTo || "Assigned staff" : `Pending ${step.toLowerCase()} review`)}</div>{history.at(-1) && <div className="hd-muted" style={{ marginTop: 6 }}>{formatDateTime(history.at(-1).at)}<br />{history.at(-1).remarks}</div>}</div>; })}</div><div className="hd-muted">A ticket advances only when it is forwarded with remarks. It can be resolved at any active step.</div>{selected.responsibilityHistory?.length ? <div className="hd-table-wrap" style={{ marginTop: 12 }}><table className="hd-table"><thead><tr>{["From", "To", "Forwarded by", "Date and time", "Remarks", "Type"].map((name) => <th key={name}>{name}</th>)}</tr></thead><tbody>{selected.responsibilityHistory.map((entry, index) => <tr key={`${entry.at}-${index}`}><td>{entry.fromStep}</td><td>{entry.toStep}</td><td>{entry.actor}</td><td>{formatDateTime(entry.at)}</td><td>{entry.remarks}</td><td>{entry.escalation ? "Admin escalation" : "Forward"}</td></tr>)}</tbody></table></div> : <div className="hd-muted" style={{ marginTop: 12 }}>No forwarding yet.</div>}</Panel>
      <Panel title="Conversation and responses"><div style={{ display: "grid", gap: 10, marginBottom: 16 }}>{[...(selected.responses || [])].sort((a, b) => new Date(a.createdAt || a.date).getTime() - new Date(b.createdAt || b.date).getTime()).map((response) => { const internal = response.type === "Internal Note"; const staff = response.senderType === "Staff"; return <article key={response.id} style={{ justifySelf: internal ? "end" : staff ? "start" : "stretch", width: "min(100%,760px)", padding: 13, borderRadius: 12, background: internal ? "#FEF3C7" : staff ? "#EFF6FF" : "#F8FAFC", border: `1px solid ${internal ? "#FDE68A" : staff ? "#BFDBFE" : "#E2E8F0"}` }}><div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap", marginBottom: 7 }}><div><b>{response.sender}</b><span className="hd-muted" style={{ marginLeft: 8 }}>{response.senderType}</span><Badge color={internal ? "#B45309" : "#2563EB"}>{internal ? "Internal Note" : "Public Response"}</Badge></div><span className="hd-muted">{response.date}</span></div><div className="hd-description">{response.message}</div>{response.attachments?.length > 0 && <div className="hd-grid" style={{ marginTop: 10 }}>{response.attachments.map((file) => <div className="hd-attach" key={file.id}>{file.url ? <a href={file.url} target="_blank" rel="noreferrer"><img className="hd-preview" src={file.url} alt={file.name} /></a> : <FileText size={18} color="#64748B" />}<span style={{ fontSize: 12, overflowWrap: "anywhere" }}>{file.name} <span className="hd-muted">({(file.size / 1024).toFixed(1)} KB)</span></span></div>)}</div>}</article>; })}{!(selected.responses || []).length && <div className="hd-empty">No conversation messages yet.</div>}</div><form id="helpdesk-add-response" onSubmit={submitResponse} className="hd-form"><div className="hd-form-grid"><Field label="Response type"><select value={responseForm.type} onChange={(event) => setResponseForm((current) => ({ ...current, type: event.target.value }))}><option>Public Response</option><option>Internal Note</option></select></Field><Field label="Message *" className="hd-span-2"><textarea required disabled={isTerminalTicket(selected)} value={responseForm.message} onChange={(event) => setResponseForm((current) => ({ ...current, message: event.target.value }))} placeholder="Write a response or internal note" /></Field></div><div className="hd-actions"><Button type="button" icon={FileText} disabled={isTerminalTicket(selected)} onClick={() => responseInput.current?.click()}>Add attachments</Button><span className="hd-muted">Local preview only; files are not uploaded.</span><input ref={responseInput} type="file" multiple hidden onChange={selectResponseFiles} /><Button type="submit" variant="primary" icon={Send} disabled={isTerminalTicket(selected)}>Add Response</Button></div>{isTerminalTicket(selected) && <div className="hd-muted">Reopen this ticket before adding a response.</div>}{responseAttachments.length > 0 && <div className="hd-grid">{responseAttachments.map((file) => <div className="hd-attach" key={file.id}>{file.url ? <img className="hd-preview" src={file.url} alt={file.name} /> : <FileText size={19} color="#64748B" />}<div style={{ flex: 1, minWidth: 0 }}><b style={{ fontSize: 12, overflowWrap: "anywhere" }}>{file.name}</b><div className="hd-muted">{(file.size / 1024).toFixed(1)} KB</div></div><button type="button" className="hd-icon-btn" aria-label={`Remove ${file.name}`} onClick={() => removeResponseFile(file.id)}><Trash2 size={14} /></button></div>)}</div>}</form></Panel>
      <Panel title="Resolution"><div className="hd-detail-grid" style={{ marginBottom: 14 }}><div><div className="hd-detail-label">Resolution status</div><Badge color={statusColor[selected.status]}>{selected.status}</Badge></div><div><div className="hd-detail-label">Resolved by</div><span>{selected.resolution?.resolvedBy || "—"}</span></div><div><div className="hd-detail-label">Resolved date and time</div><span>{selected.resolution?.resolvedAt ? formatDateTime(selected.resolution.resolvedAt) : selected.resolution?.date ? dateFormat(selected.resolution.date) : "Not resolved"}</span></div><div><div className="hd-detail-label">Summary</div><span>{selected.resolution?.summary || "—"}</span></div></div>{!isTerminalTicket(selected) ? <form id="helpdesk-resolution" className="hd-form" onSubmit={saveResolution}><div className="hd-form-grid"><Field label="Resolution summary *"><input required value={resolutionForm.summary} onChange={(event) => setResolutionForm((current) => ({ ...current, summary: event.target.value }))} /></Field><Field label="Category"><select value={resolutionForm.category} onChange={(event) => setResolutionForm((current) => ({ ...current, category: event.target.value }))}><option value="">Select category</option>{CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></Field><Field label="Resolved by"><input readOnly value={responsiblePersonFor(selected)} /></Field><Field label="Resolution date"><input type="date" value={resolutionForm.date} onChange={(event) => setResolutionForm((current) => ({ ...current, date: event.target.value }))} /></Field><Field label="Resolution description *" className="hd-span-3"><textarea required value={resolutionForm.description} onChange={(event) => setResolutionForm((current) => ({ ...current, description: event.target.value }))} /></Field><Field label="Remarks" className="hd-span-3"><textarea value={resolutionForm.remarks} onChange={(event) => setResolutionForm((current) => ({ ...current, remarks: event.target.value }))} /></Field></div><div className="hd-form-footer"><Button type="submit" variant="primary" icon={CheckCircle2}>Save and resolve ticket</Button></div></form> : <div className="hd-muted">{selected.status === "Closed" ? "This ticket is closed. Reopen it to continue work." : "The ticket is resolved. Admin can close it."}</div>}{(selected.resolutionHistory?.length || selected.closureHistory?.length || selected.reopenHistory?.length) > 0 && <div style={{ marginTop: 14 }}><h3 style={{ fontSize: 14 }}>Resolution and lifecycle history</h3><div className="hd-table-wrap"><table className="hd-table"><thead><tr>{["Event", "Date and time", "Summary / reason", "By", "Remarks"].map((label) => <th key={label}>{label}</th>)}</tr></thead><tbody>{[...(selected.resolutionHistory || []).map((entry) => ({ event: "Resolved", date: entry.date, at: entry.resolvedAt, summary: entry.summary, by: entry.resolvedBy, remarks: entry.remarks })), ...(selected.closureHistory || []).map((entry) => ({ event: "Closed", ...entry, summary: entry.remarks || "Closed" })), ...(selected.reopenHistory || []).map((entry) => ({ event: "Reopened", ...entry, summary: entry.remarks }))].sort((a, b) => new Date(a.at || a.date) - new Date(b.at || b.date)).map((entry, index) => <tr key={`${entry.event}-${entry.date}-${index}`}><td>{entry.event}</td><td>{entry.at ? formatDateTime(entry.at) : dateFormat(entry.date)}</td><td>{entry.summary || "—"}</td><td>{entry.by || "School Admin"}</td><td>{entry.remarks || "—"}</td></tr>)}</tbody></table></div></div>}</Panel>
      <Panel title={`Attachments (${selected.attachments.length})`}>{selected.attachments.length ? <div className="hd-grid">{selected.attachments.map((file) => <div className="hd-attach" key={file.id}>{file.url ? <a href={file.url} target="_blank" rel="noreferrer"><img className="hd-preview" src={file.url} alt={file.name} /></a> : <FileText size={19} color="#64748B" />}<div style={{ flex: 1 }}><b style={{ fontSize: 12 }}>{file.name}</b><div className="hd-muted">{(file.size / 1024).toFixed(1)} KB</div></div></div>)}</div> : <div className="hd-muted">No attachments</div>}</Panel>
      <Panel title="Activity timeline"><div className="hd-timeline">{[...(selected.timeline || [])].sort((a, b) => new Date(a.at || a.date) - new Date(b.at || b.date)).map((activity, index) => <div className="hd-time-item" key={`${activity.title}-${index}`}><span className="hd-time-dot" /><b style={{ fontSize: 13 }}>{activity.title}</b><div className="hd-muted" style={{ marginTop: 3 }}>{activity.at ? formatDateTime(activity.at) : dateFormat(activity.date)} · {activity.detail}</div></div>)}</div></Panel>
      <Panel title="Assignment history" action={!isTerminalTicket(selected) && <Button icon={UserRoundPlus} variant="primary" onClick={() => openAssignment(selected)}>{selected.assignedTo === "Unassigned" ? "Assign ticket" : "Reassign ticket"}</Button>}>{selected.assignmentHistory?.length ? <div className="hd-table-wrap"><table className="hd-table" style={{ minWidth: 760 }}><thead><tr>{["Previous Department", "New Department", "Previously Assigned Staff", "Newly Assigned Staff", "Assignment Date", "Remarks"].map((label) => <th key={label}>{label}</th>)}</tr></thead><tbody>{[...selected.assignmentHistory].reverse().map((entry, index) => <tr key={`${entry.date}-${index}`}><td>{entry.previousDepartment || "—"}</td><td>{entry.department}</td><td>{entry.previousStaff || "Unassigned"}</td><td>{entry.staff}</td><td>{formatDateTime(entry.at || entry.date)}</td><td>{entry.remarks || "—"}</td></tr>)}</tbody></table></div> : <div className="hd-muted">No assignment history yet.</div>}</Panel>
      <Panel title="Ticket actions"><div className="hd-actions">{!isTerminalTicket(selected) && <><Button icon={UserRoundPlus} onClick={() => openAssignment(selected)}>{isUnassigned(selected) ? "Assign Staff" : "Reassign Staff"}</Button><Button icon={ArrowRightLeft} onClick={() => openTransfer(selected)}>Transfer Department</Button>{workflowStepFor(selected) === "Staff" && <Button icon={ArrowRight} onClick={() => openForward("Department Head")}>Forward to Department Head</Button>}{workflowStepFor(selected) === "Department Head" && <Button icon={ArrowRight} onClick={() => openForward("Principal")}>Forward to Principal</Button>}</>}{selected.status === "Resolved" && <Button icon={Check} onClick={() => changeStatus(selected, "Closed")}>Close ticket</Button>}{selected.status === "Closed" && <Button icon={RotateCcw} onClick={() => changeStatus(selected, "Reopened")}>Reopen ticket</Button>}{!["Cancelled", "Closed"].includes(selected.status) && <Button variant="danger" icon={X} onClick={() => setConfirm({ type: "cancel", ticket: selected })}>Cancel ticket</Button>}</div></Panel>
    </>; })() : <Panel title="Ticket not found"><p className="hd-muted">That ticket is unavailable in the current demo state.</p><Button onClick={() => onNavigate("helpdesk-tickets")}>All Tickets</Button></Panel>)}    {!new Set(["helpdesk-dashboard", "helpdesk-tickets", "helpdesk-create", "helpdesk-ticket", "helpdesk-ticket-assignment", "helpdesk-department-allocation", "helpdesk-priority-escalation", "helpdesk-response-management", "helpdesk-resolution-tracking", "helpdesk-query-reports"]).has(view) && <Panel title="Helpdesk page unavailable"><p className="hd-muted">This page could not be opened.</p><Button icon={ArrowLeft} onClick={() => onNavigate("helpdesk-dashboard")}>Back to Helpdesk Dashboard</Button></Panel>}
    {forwardTarget && selected && <div role="dialog" aria-modal="true" style={{ position: "fixed", inset: 0, zIndex: 1200, background: "#0F172A66", display: "grid", placeItems: "center", padding: 16 }}><div className="hd-card" style={{ width: "min(100%,560px)", margin: 0 }}><div className="hd-card-title"><span>{forwardAsEscalation ? "Admin escalation" : `Forward to ${forwardTarget}`}</span><button className="hd-icon-btn" aria-label="Close forwarding form" onClick={() => setForwardTarget("")}><X size={16} /></button></div><div className="hd-muted" style={{ marginBottom: 12 }}>{selected.number} · {selected.subject}<br />From {workflowStepFor(selected)} to {forwardTarget}. Forwarding remarks are required.</div><Field label="Forwarding remarks *"><textarea autoFocus required value={forwardRemarks} onChange={(event) => setForwardRemarks(event.target.value)} placeholder="Explain why this ticket needs the next level" /></Field><div className="hd-form-footer"><Button onClick={() => setForwardTarget("")}>Cancel</Button><Button variant="primary" icon={ArrowRight} disabled={!forwardRemarks.trim()} onClick={submitForward}>Confirm forwarding</Button></div></div></div>}    {assignmentTicket && <div role="dialog" aria-modal="true" style={{ position: "fixed", inset: 0, zIndex: 1100, background: "#0F172A66", display: "grid", placeItems: "center", padding: 16 }}>
      <div className="hd-card" style={{ width: "min(100%,520px)", maxHeight: "92vh", overflow: "auto", margin: 0 }}>
        <div className="hd-card-title"><span>{isUnassigned(assignmentTicket) ? "Assign Staff" : "Reassign Staff"}</span><button className="hd-icon-btn" aria-label="Close assignment form" onClick={() => setAssignmentTicket(null)}><X size={16} /></button></div>
        <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 10, padding: 12, marginBottom: 14 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4 }}><b>{assignmentTicket.number}</b><Badge color={priorityColor[assignmentTicket.priority]}>{assignmentTicket.priority}</Badge></div>
          <div style={{ fontWeight: 700, marginBottom: 3 }}>{assignmentTicket.subject}</div>
          <div className="hd-muted">Department: <b>{assignmentTicket.department}</b></div>
        </div>
        <div className="hd-form">
          <Field label="Staff *">
            <select value={assignmentForm.staff} onChange={(event) => setAssignmentForm({ ...assignmentForm, staff: event.target.value })}>
              <option value="">Select staff from {assignmentTicket.department}</option>
              {(STAFF_BY_DEPARTMENT[assignmentTicket.department] || []).map((staff) => <option key={staff}>{staff}</option>)}
            </select>
          </Field>
          <Field label="Note">
            <textarea style={{ minHeight: 80 }} value={assignmentForm.remarks} onChange={(event) => setAssignmentForm({ ...assignmentForm, remarks: event.target.value })} placeholder="Optional note for this assignment" />
          </Field>
        </div>
        <div className="hd-form-footer" style={{ marginTop: 14 }}>
          <Button onClick={() => setAssignmentTicket(null)}>Cancel</Button>
          <Button variant="primary" icon={Check} disabled={!assignmentForm.staff} onClick={confirmAssignment}>Save</Button>
        </div>
      </div>
    </div>}
    {transferTicket && <div role="dialog" aria-modal="true" style={{ position: "fixed", inset: 0, zIndex: 1100, background: "#0F172A66", display: "grid", placeItems: "center", padding: 16 }}>
      <div className="hd-card" style={{ width: "min(100%,520px)", maxHeight: "92vh", overflow: "auto", margin: 0 }}>
        <div className="hd-card-title"><span>Transfer Ticket</span><button className="hd-icon-btn" aria-label="Close transfer form" onClick={() => setTransferTicket(null)}><X size={16} /></button></div>
        <div style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 10, padding: 12, marginBottom: 14 }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center", marginBottom: 4 }}><b>{transferTicket.number}</b><Badge color={priorityColor[transferTicket.priority]}>{transferTicket.priority}</Badge></div>
          <div style={{ fontWeight: 700, marginBottom: 3 }}>{transferTicket.subject}</div>
          <div className="hd-muted">Old staff will be cleared after transfer and shown as <b>Needs assignment</b>.</div>
        </div>
        <div className="hd-form">
          <Field label="From">
            <input value={transferTicket.department} readOnly />
          </Field>
          <Field label="To *">
            <select value={transferForm.to} onChange={(event) => setTransferForm({ ...transferForm, to: event.target.value })}>
              <option value="">Select new department</option>
              {DEPARTMENTS.filter((dept) => dept !== transferTicket.department).map((dept) => <option key={dept}>{dept}</option>)}
            </select>
          </Field>
          <Field label="Reason *">
            <textarea style={{ minHeight: 80 }} value={transferForm.reason} onChange={(event) => setTransferForm({ ...transferForm, reason: event.target.value })} placeholder="Why is this ticket moving to another department?" />
          </Field>
        </div>
        <div className="hd-form-footer" style={{ marginTop: 14 }}>
          <Button onClick={() => setTransferTicket(null)}>Cancel</Button>
          <Button variant="primary" icon={ArrowRightLeft} disabled={!transferForm.to || !transferForm.reason.trim()} onClick={confirmTransfer}>Save</Button>
        </div>
      </div>
    </div>}
    {confirm && <div role="dialog" aria-modal="true" style={{ position: "fixed", inset: 0, zIndex: 1100, background: "#0f172a66", display: "grid", placeItems: "center", padding: 18 }}>
      <div className="hd-card" style={{ width: "min(100%,420px)", margin: 0 }}>
        <h2 style={{ margin: "0 0 8px", color: "#163252", fontSize: 18 }}>{confirm.type === "cancel" ? "Cancel this ticket?" : confirm.type === "priority" ? "Save priority change?" : `${confirm.status} ticket?`}</h2>
        <p style={{ color: "#64748B", fontSize: 13 }}>{confirm.type === "priority" ? `Change ${confirm.ticket.number} priority to ${confirm.priority}?` : `Confirm the status change for ${confirm.ticket.number}.`}</p>
        {confirm.type === "status" && ["Closed", "Reopened"].includes(confirm.status) && <Field label={confirm.status === "Reopened" ? "Reopen Reason *" : "Closure Remarks (optional)"}><textarea style={{ minHeight: 75 }} value={lifecycleReason} onChange={(event) => setLifecycleReason(event.target.value)} placeholder={confirm.status === "Reopened" ? "Explain why this ticket is being reopened" : "Optional closure note"} /></Field>}
        <div className="hd-form-footer">
          <Button onClick={() => { setConfirm(null); setLifecycleReason(""); }}>Cancel</Button>
          <Button variant="primary" disabled={confirm.type === "status" && confirm.status === "Reopened" && !lifecycleReason.trim()} onClick={doConfirm}>Confirm</Button>
        </div>
      </div>
    </div>}
    {toast && <div role="status" className="hd-toast">{toast}</div>}
  </div>;
}
