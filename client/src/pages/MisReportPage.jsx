import { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import { Activity, Award, ArrowLeft, BarChart3, Bell, Building2, Bus, CalendarCheck, CalendarDays, CalendarRange, Check, ChevronDown, ChevronUp, ClipboardList, Download, FileSpreadsheet, GraduationCap, Printer, RotateCcw, Search, TrendingUp, UserCheck, Users, Wallet, WalletCards, X } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const SELECT_ALL = "All";
const f = (key, label, options, type = "select", field = key) => ({ key, label, options, type, field });
const master = (key, label, masterKind) => ({ key, label, type: "master", masterKind });
const text = (key, label, type = "text") => ({ key, label, type });
const col = (key, label, type = "text", total = "") => ({ key, label, type, total });
const rows = (data) => data.map((row, index) => ({ id: `${row.applicationNo || row.staff || row.itemCode || row.name || row.year || "demo"}-${index}`, ...row }));

const REPORTS = {
  "student-strength": {
    title: "Student Strength Reports", description: "Review illustrative student counts by class, course and gender.",
    cards: [["Total Students", "total", "sum"], ["Male Students", "male", "sum"], ["Female Students", "female", "sum"], ["Active Students", "active", "sum"]],
    filters: [master("year", "Academic Year", "year"), master("className", "Class", "class"), master("sectionId", "Section", "section"), f("gender", "Gender", ["Male", "Female"])],
    columns: [col("sr", "Sr. No.", "serial"), col("className", "Class"), col("course", "Course"), col("male", "Male Students", "number", "sum"), col("female", "Female Students", "number", "sum"), col("total", "Total Students", "number", "sum")], footerLabel: "className",
    data: rows([{ year: "2026-2027", className: "Nursery", course: "Primary", male: 90, female: 84, total: 174, active: 174, gender: "Male" }, { year: "2026-2027", className: "Class 1", course: "Primary", male: 78, female: 83, total: 161, active: 158, gender: "Female" }, { year: "2026-2027", className: "Class 2", course: "Primary", male: 82, female: 77, total: 159, active: 156, gender: "Male" }, { year: "2026-2027", className: "Class 5", course: "Middle", male: 105, female: 98, total: 203, active: 201, gender: "Female" }, { year: "2026-2027", className: "Class 8", course: "Middle", male: 111, female: 103, total: 214, active: 211, gender: "Male" }, { year: "2026-2027", className: "Class 10", course: "Secondary", male: 120, female: 119, total: 239, active: 235, gender: "Female" }]),
  },
  "admission-analysis": {
    title: "Admission Analysis", description: "Explore illustrative application outcomes and dates.",
    cards: [["Total Applications", "count", "count"], ["Approved", "approved", "count"], ["Pending", "pending", "count"], ["Rejected", "rejected", "count"]],
    filters: [master("year", "Academic Year", "year"), master("className", "Class", "class"), master("sectionId", "Section", "section"), f("status", "Admission Status", ["Approved", "Pending", "Rejected"])],
    columns: [col("sr", "Sr. No.", "serial"), col("applicationNo", "Application Number"), col("student", "Student Name"), col("course", "Course"), col("className", "Class"), col("date", "Application Date", "date"), col("status", "Admission Status")], footerLabel: "applicationNo",
    data: rows([{ year: "2026-2027", applicationNo: "APP-DEMO-101", student: "Aarav Kulkarni", course: "Primary", className: "Class 1", date: "2026-11-18", status: "Approved" }, { year: "2026-2027", applicationNo: "APP-DEMO-102", student: "Anaya Shah", course: "Primary", className: "Nursery", date: "2026-11-21", status: "Pending" }, { year: "2026-2027", applicationNo: "APP-DEMO-103", student: "Vivaan Patil", course: "Middle", className: "Class 5", date: "2026-11-23", status: "Approved" }, { year: "2026-2027", applicationNo: "APP-DEMO-104", student: "Diya Rao", course: "Secondary", className: "Class 10", date: "2026-11-28", status: "Rejected" }, { year: "2026-2027", applicationNo: "APP-DEMO-105", student: "Ishaan Desai", course: "Primary", className: "Class 2", date: "2026-12-02", status: "Pending" }, { year: "2026-2027", applicationNo: "APP-DEMO-106", student: "Sana Khan", course: "Middle", className: "Class 8", date: "2026-12-06", status: "Approved" }]),
  },
  "attendance-analysis": {
    title: "Attendance Analysis", description: "Inspect illustrative student attendance by class and subject.",
    cards: [["Total Students", "students", "sum"], ["Present", "present", "sum"], ["Absent", "absent", "sum"], ["Attendance Percentage", "attendance", "rate"]],
    filters: [master("year", "Academic Year", "year"), master("className", "Class", "class"), master("sectionId", "Section", "section"), text("from", "From Date", "dateFrom"), text("to", "To Date", "dateTo")],
    columns: [col("sr", "Sr. No.", "serial"), col("className", "Class"), col("students", "Total Students", "number", "sum"), col("present", "Present", "number", "sum"), col("absent", "Absent", "number", "sum"), col("attendance", "Attendance Percentage", "percent", "rate")], footerLabel: "className",
    data: rows([{ year: "2026-2027", className: "Class 1", students: 161, present: 150, absent: 11, attendance: 93.2, subject: "English", date: "2026-07-18" }, { year: "2026-2027", className: "Class 2", students: 159, present: 146, absent: 13, attendance: 91.8, subject: "Mathematics", date: "2026-08-18" }, { year: "2026-2027", className: "Class 5", students: 203, present: 190, absent: 13, attendance: 93.6, subject: "Science", date: "2026-09-19" }, { year: "2026-2027", className: "Class 8", students: 214, present: 197, absent: 17, attendance: 92.1, subject: "English", date: "2026-10-19" }, { year: "2026-2027", className: "Class 10", students: 239, present: 218, absent: 21, attendance: 91.2, subject: "Mathematics", date: "2026-11-20" }, { year: "2026-2027", className: "Class 3", students: 168, present: 158, absent: 10, attendance: 94.0, subject: "Science", date: "2026-12-20" }]),
  },
  "fee-collection": {
    title: "Fee Collection Analysis", description: "Review illustrative student fee collection and balances.",
    cards: [["Total Fees", "fees", "currency"], ["Collected Fees", "paid", "currency"], ["Balance Fees", "balance", "currency"], ["Collection Percentage", "collectionRate", "rate"]],
    filters: [master("year", "Academic Year", "year"), master("className", "Class", "class"), master("sectionId", "Section", "section"), f("mode", "Payment Mode", ["Cash", "Cheque", "DD", "Online QR"])],
    columns: [col("sr", "Sr. No.", "serial"), col("student", "Student Name"), col("admissionNo", "Admission Number"), col("className", "Class"), col("fees", "Total Fees", "currency", "sum"), col("paid", "Paid Fees", "currency", "sum"), col("balance", "Balance Fees", "currency", "sum")], footerLabel: "student",
    data: rows([{ year: "2026-2027", course: "Primary", student: "Aarav Kulkarni", admissionNo: "ADM-DEMO-101", className: "Class 1", fees: 24000, paid: 24000, balance: 0, mode: "Cash", date: "2026-07-05" }, { year: "2026-2027", course: "Primary", student: "Anaya Shah", admissionNo: "ADM-DEMO-102", className: "Nursery", fees: 22000, paid: 12000, balance: 10000, mode: "Online QR", date: "2026-08-08" }, { year: "2026-2027", course: "Middle", student: "Vivaan Patil", admissionNo: "ADM-DEMO-103", className: "Class 5", fees: 28000, paid: 18000, balance: 10000, mode: "Cheque", date: "2026-09-12" }, { year: "2026-2027", course: "Secondary", student: "Diya Rao", admissionNo: "ADM-DEMO-104", className: "Class 10", fees: 32000, paid: 32000, balance: 0, mode: "DD", date: "2026-10-15" }, { year: "2026-2027", course: "Primary", student: "Ishaan Desai", admissionNo: "ADM-DEMO-105", className: "Class 2", fees: 24500, paid: 9500, balance: 15000, mode: "Cash", date: "2026-11-20" }, { year: "2026-2027", course: "Middle", student: "Sana Khan", admissionNo: "ADM-DEMO-106", className: "Class 8", fees: 30000, paid: 20000, balance: 10000, mode: "Online QR", date: "2026-12-21" }]),
  },
  "fee-outstanding": {
    title: "Fee Outstanding Reports", description: "Review illustrative balances and payment statuses.",
    cards: [["Total Outstanding", "balance", "currency"], ["Students with Outstanding", "outstandingCount", "count"], ["Fully Paid Students", "fullyPaid", "count"], ["Overdue Amount", "overdue", "currency"]],
    filters: [master("year", "Academic Year", "year"), master("className", "Class", "class"), master("sectionId", "Section", "section"), f("status", "Outstanding Status", ["Outstanding", "Fully Paid", "Overdue"])],
    columns: [col("sr", "Sr. No.", "serial"), col("student", "Student Name"), col("admissionNo", "Admission Number"), col("className", "Class"), col("fees", "Total Fees", "currency", "sum"), col("paid", "Paid Fees", "currency", "sum"), col("balance", "Outstanding Amount", "currency", "sum"), col("status", "Payment Status")], footerLabel: "student",
    data: rows([{ year: "2026-2027", course: "Primary", student: "Aarav Kulkarni", admissionNo: "ADM-DEMO-101", className: "Class 1", fees: 24000, paid: 24000, balance: 0, status: "Fully Paid", overdue: 0 }, { year: "2026-2027", course: "Primary", student: "Anaya Shah", admissionNo: "ADM-DEMO-102", className: "Nursery", fees: 22000, paid: 12000, balance: 10000, status: "Outstanding", overdue: 0 }, { year: "2026-2027", course: "Middle", student: "Vivaan Patil", admissionNo: "ADM-DEMO-103", className: "Class 5", fees: 28000, paid: 18000, balance: 10000, status: "Overdue", overdue: 4000 }, { year: "2026-2027", course: "Secondary", student: "Diya Rao", admissionNo: "ADM-DEMO-104", className: "Class 10", fees: 32000, paid: 32000, balance: 0, status: "Fully Paid", overdue: 0 }, { year: "2026-2027", course: "Primary", student: "Ishaan Desai", admissionNo: "ADM-DEMO-105", className: "Class 2", fees: 24500, paid: 9500, balance: 15000, status: "Overdue", overdue: 5000 }, { year: "2026-2027", course: "Middle", student: "Sana Khan", admissionNo: "ADM-DEMO-106", className: "Class 8", fees: 30000, paid: 20000, balance: 10000, status: "Outstanding", overdue: 0 }]),
  },
  "examination-analysis": {
    title: "Examination Analysis", description: "Explore illustrative examination outcomes by class.",
    cards: [["Total Appeared", "appeared", "sum"], ["Passed", "passed", "sum"], ["Failed", "failed", "sum"], ["Pass Percentage", "passRate", "rate"]],
    filters: [master("year", "Academic Year", "year"), master("className", "Class", "class"), master("sectionId", "Section", "section"), f("exam", "Examination", ["Midterm", "Final", "Unit Test"])],
    columns: [col("sr", "Sr. No.", "serial"), col("className", "Class"), col("appeared", "Total Appeared", "number", "sum"), col("passed", "Passed", "number", "sum"), col("failed", "Failed", "number", "sum"), col("passRate", "Pass Percentage", "percent", "rate")], footerLabel: "className",
    data: rows([{ year: "2026-2027", exam: "Midterm", course: "Primary", semester: "Term 1", className: "Class 1", appeared: 160, passed: 145, failed: 15, passRate: 90.6 }, { year: "2026-2027", exam: "Midterm", course: "Primary", semester: "Term 1", className: "Class 2", appeared: 158, passed: 146, failed: 12, passRate: 92.4 }, { year: "2026-2027", exam: "Final", course: "Middle", semester: "Term 2", className: "Class 5", appeared: 201, passed: 174, failed: 27, passRate: 86.6 }, { year: "2026-2027", exam: "Final", course: "Middle", semester: "Term 2", className: "Class 8", appeared: 212, passed: 181, failed: 31, passRate: 85.4 }, { year: "2026-2027", exam: "Final", course: "Secondary", semester: "Term 2", className: "Class 10", appeared: 237, passed: 205, failed: 32, passRate: 86.5 }, { year: "2026-2027", exam: "Unit Test", course: "Primary", semester: "Term 1", className: "Class 3", appeared: 166, passed: 153, failed: 13, passRate: 92.2 }]),
  },
  "student-performance": {
    title: "Student Performance Reports", description: "Compare illustrative student marks, percentages and grades.",
    cards: [["Total Students", "count", "count"], ["Distinction", "distinctions", "count"], ["First Class", "firstClass", "count"], ["Average Percentage", "percentage", "average"]],
    filters: [master("year", "Academic Year", "year"), master("className", "Class", "class"), master("sectionId", "Section", "section"), f("exam", "Examination", ["Midterm", "Final"])],
    columns: [col("sr", "Sr. No.", "serial"), col("student", "Student Name"), col("roll", "Roll Number"), col("className", "Class"), col("totalMarks", "Total Marks", "number", "sum"), col("obtained", "Obtained Marks", "number", "sum"), col("percentage", "Percentage", "percent", "average"), col("grade", "Grade")], footerLabel: "student",
    data: rows([{ year: "2026-2027", course: "Primary", exam: "Final", student: "Aarav Kulkarni", roll: "DEMO-001", className: "Class 1", totalMarks: 500, obtained: 465, percentage: 93, grade: "A+" }, { year: "2026-2027", course: "Primary", exam: "Final", student: "Anaya Shah", roll: "DEMO-002", className: "Class 1", totalMarks: 500, obtained: 432, percentage: 86.4, grade: "A" }, { year: "2026-2027", course: "Primary", exam: "Midterm", student: "Ishaan Desai", roll: "DEMO-003", className: "Class 2", totalMarks: 500, obtained: 401, percentage: 80.2, grade: "A" }, { year: "2026-2027", course: "Middle", exam: "Final", student: "Vivaan Patil", roll: "DEMO-004", className: "Class 5", totalMarks: 600, obtained: 558, percentage: 93, grade: "A+" }, { year: "2026-2027", course: "Middle", exam: "Final", student: "Sana Khan", roll: "DEMO-005", className: "Class 8", totalMarks: 600, obtained: 468, percentage: 78, grade: "B+" }, { year: "2026-2027", course: "Secondary", exam: "Final", student: "Diya Rao", roll: "DEMO-006", className: "Class 10", totalMarks: 600, obtained: 528, percentage: 88, grade: "A" }]),
  },
  "teacher-performance": {
    title: "Teacher Performance Reports", description: "Review illustrative teacher assignments and performance scores.",
    cards: [["Total Teachers", "count", "count"], ["Total Subjects", "subject", "unique"], ["Average Performance", "performance", "average"], ["Active Teachers", "active", "count"]],
    filters: [f("department", "Department", ["Languages", "Science", "Mathematics", "Humanities"]), f("teacher", "Teacher", ["Neha Joshi", "Rohan Mehta", "Asha Nair", "Kiran Shah"]), f("subject", "Subject", ["English", "Mathematics", "Science", "History"])],
    columns: [col("sr", "Sr. No.", "serial"), col("teacher", "Teacher Name"), col("department", "Department"), col("subject", "Subject"), col("classes", "Classes", "number", "sum"), col("performance", "Performance Percentage", "percent", "average"), col("status", "Status")], footerLabel: "teacher",
    data: rows([{ year: "2026-2027", teacher: "Neha Joshi", department: "Languages", subject: "English", classes: 4, performance: 88, status: "Active" }, { year: "2026-2027", teacher: "Rohan Mehta", department: "Mathematics", subject: "Mathematics", classes: 5, performance: 86, status: "Active" }, { year: "2026-2027", teacher: "Asha Nair", department: "Science", subject: "Science", classes: 4, performance: 91, status: "Active" }, { year: "2026-2027", teacher: "Kiran Shah", department: "Humanities", subject: "History", classes: 3, performance: 82, status: "Active" }, { year: "2026-2027", teacher: "Sameer Rao", department: "Science", subject: "Science", classes: 4, performance: 84, status: "On Leave" }, { year: "2026-2027", teacher: "Mira Patel", department: "Languages", subject: "English", classes: 3, performance: 85, status: "Active" }]),
  },
  "staff-attendance": {
    title: "Staff Attendance Reports", description: "View illustrative staff attendance summaries.",
    cards: [["Total Staff", "staffCount", "count"], ["Present", "present", "sum"], ["Absent", "absent", "sum"], ["Attendance Percentage", "attendance", "rate"]],
    filters: [f("department", "Department", ["Administration", "Accounts", "Teaching", "Transport"]), f("staff", "Staff", ["Pooja Nair", "Amit Verma", "Neha Joshi", "Ravi Kulkarni"]), text("from", "From Date", "dateFrom"), text("to", "To Date", "dateTo")],
    columns: [col("sr", "Sr. No.", "serial"), col("staff", "Staff Name"), col("department", "Department"), col("working", "Working Days", "number", "sum"), col("present", "Present Days", "number", "sum"), col("absent", "Absent Days", "number", "sum"), col("attendance", "Attendance Percentage", "percent", "rate")], footerLabel: "staff",
    data: rows([{ staff: "Pooja Nair", department: "Administration", working: 22, present: 21, absent: 1, attendance: 95.5, date: "2026-07-01" }, { staff: "Amit Verma", department: "Accounts", working: 22, present: 20, absent: 2, attendance: 90.9, date: "2026-08-01" }, { staff: "Neha Joshi", department: "Teaching", working: 22, present: 22, absent: 0, attendance: 100, date: "2026-09-01" }, { staff: "Ravi Kulkarni", department: "Transport", working: 22, present: 21, absent: 1, attendance: 95.5, date: "2026-10-01" }, { staff: "Mira Patel", department: "Teaching", working: 22, present: 20, absent: 2, attendance: 90.9, date: "2026-11-01" }, { staff: "Sameer Rao", department: "Teaching", working: 22, present: 21, absent: 1, attendance: 95.5, date: "2026-12-01" }]),
  },
  transport: {
    title: "Transport Reports", description: "Review illustrative fleet capacity and route assignments.",
    cards: [["Total Students", "assigned", "sum"], ["Total Vehicles", "count", "count"], ["Total Routes", "routes", "unique"], ["Available Seats", "available", "sum"]],
    filters: [master("year", "Academic Year", "year"), master("className", "Class", "class"), master("sectionId", "Section", "section"), f("route", "Route", ["North Route", "Lake Route", "Central Route", "East Route"])],
    columns: [col("sr", "Sr. No.", "serial"), col("vehicleNo", "Vehicle Number"), col("type", "Vehicle Type"), col("route", "Route"), col("capacity", "Capacity", "number", "sum"), col("assigned", "Assigned Students", "number", "sum"), col("available", "Available Seats", "number", "sum"), col("status", "Status")], footerLabel: "vehicleNo",
    data: rows([{ year: "2026-2027", vehicleNo: "DEMO-BUS-01", type: "Bus", route: "North Route", capacity: 48, assigned: 42, available: 6, status: "Active" }, { year: "2026-2027", vehicleNo: "DEMO-BUS-02", type: "Bus", route: "Lake Route", capacity: 48, assigned: 45, available: 3, status: "Active" }, { year: "2026-2027", vehicleNo: "DEMO-VAN-03", type: "Van", route: "Central Route", capacity: 18, assigned: 15, available: 3, status: "Active" }, { year: "2026-2027", vehicleNo: "DEMO-BUS-04", type: "Bus", route: "East Route", capacity: 48, assigned: 38, available: 10, status: "Active" }, { year: "2026-2027", vehicleNo: "DEMO-VAN-05", type: "Van", route: "North Route", capacity: 18, assigned: 18, available: 0, status: "Maintenance" }, { year: "2026-2027", vehicleNo: "DEMO-BUS-06", type: "Bus", route: "Central Route", capacity: 48, assigned: 40, available: 8, status: "Active" }]),
  },
  inventory: {
    title: "Inventory Reports", description: "View illustrative item stock and stock status.",
    cards: [["Total Items", "count", "count"], ["Available Stock", "available", "sum"], ["Low Stock Items", "low", "count"], ["Out of Stock Items", "out", "count"]],
    filters: [f("category", "Category", ["Stationery", "IT Equipment", "Furniture", "Laboratory"]), f("item", "Item", ["Notebook", "Projector", "Desk", "Microscope"]), f("status", "Stock Status", ["Available", "Low Stock", "Out of Stock"]), text("from", "From Date", "dateFrom"), text("to", "To Date", "dateTo")],
    columns: [col("sr", "Sr. No.", "serial"), col("item", "Item Name"), col("itemCode", "Item Code"), col("category", "Category"), col("available", "Available Quantity", "number", "sum"), col("issued", "Issued Quantity", "number", "sum"), col("balance", "Stock Balance", "number", "sum"), col("status", "Stock Status")], footerLabel: "item",
    data: rows([{ item: "Notebook", itemCode: "DEMO-ITM-01", category: "Stationery", available: 520, issued: 180, balance: 520, status: "Available", date: "2026-12-20" }, { item: "Projector", itemCode: "DEMO-ITM-02", category: "IT Equipment", available: 2, issued: 1, balance: 2, status: "Low Stock", date: "2026-12-19" }, { item: "Student Desk", itemCode: "DEMO-ITM-03", category: "Furniture", available: 85, issued: 25, balance: 85, status: "Available", date: "2026-12-18" }, { item: "Microscope", itemCode: "DEMO-ITM-04", category: "Laboratory", available: 0, issued: 12, balance: 0, status: "Out of Stock", date: "2026-12-17" }, { item: "Whiteboard Marker", itemCode: "DEMO-ITM-05", category: "Stationery", available: 28, issued: 72, balance: 28, status: "Low Stock", date: "2026-12-16" }, { item: "Monitor", itemCode: "DEMO-ITM-06", category: "IT Equipment", available: 14, issued: 6, balance: 14, status: "Available", date: "2026-12-15" }]),
  },
  classwise: {
    title: "Classwise Comparison", description: "Compare illustrative class strength and gender counts.",
    cards: [["Total Classes", "classes", "count"], ["Total Students", "total", "sum"], ["Highest Class Strength", "highest", "max"], ["Average Students per Class", "total", "perClass"]],
    filters: [master("year", "Academic Year", "year"), master("className", "Class", "class"), master("sectionId", "Section", "section")],
    columns: [col("sr", "Sr. No.", "serial"), col("className", "Class"), col("male", "Male Students", "number", "sum"), col("female", "Female Students", "number", "sum"), col("total", "Total Students", "number", "sum")], footerLabel: "className",
    data: rows([{ year: "2026-2027", course: "Primary", semester: "Term 1", className: "Class 1", male: 78, female: 83, total: 161 }, { year: "2026-2027", course: "Primary", semester: "Term 1", className: "Class 2", male: 82, female: 77, total: 159 }, { year: "2026-2027", course: "Primary", semester: "Term 1", className: "Class 3", male: 85, female: 83, total: 168 }, { year: "2026-2027", course: "Middle", semester: "Term 2", className: "Class 5", male: 105, female: 98, total: 203 }, { year: "2026-2027", course: "Middle", semester: "Term 2", className: "Class 8", male: 111, female: 103, total: 214 }, { year: "2026-2027", course: "Secondary", semester: "Term 2", className: "Class 10", male: 120, female: 119, total: 239 }]),
  },
  yearwise: {
    title: "Yearwise Comparison", description: "Compare illustrative student strength across academic years.",
    cards: [["Total Academic Years", "year", "unique"], ["Current Year Strength", "current", "sum"], ["Previous Year Strength", "previous", "sum"], ["Growth Percentage", "growth", "growth"]],
    filters: [master("className", "Class", "class"), master("sectionId", "Section", "section"), master("fromYear", "From Academic Year", "year"), master("toYear", "To Academic Year", "year")],
    columns: [col("sr", "Sr. No.", "serial"), col("year", "Academic Year"), col("male", "Male Students", "number", "sum"), col("female", "Female Students", "number", "sum"), col("total", "Total Students", "number", "sum"), col("growth", "Growth Percentage", "percent", "average")], footerLabel: "year",
    data: rows([{ year: "2022-2023", course: "Primary", className: "Class 1", male: 60, female: 59, total: 119, growth: 0 }, { year: "2023-2024", course: "Primary", className: "Class 1", male: 66, female: 62, total: 128, growth: 7.6 }, { year: "2024-2025", course: "Primary", className: "Class 1", male: 70, female: 68, total: 138, growth: 7.8 }, { year: "2025-2026", course: "Primary", className: "Class 1", male: 74, female: 75, total: 149, growth: 8.0 }, { year: "2026-2027", course: "Primary", className: "Class 1", male: 78, female: 83, total: 161, growth: 8.1 }]),
  },
};

function expandAcademicYearDemo(source) {
  if (!source.some((record) => record.year === "2026-2027")) return source;
  const currentRows = source.filter((record) => record.year === "2026-2027");
  const earlierRows = ["2025-2026", "2024-2025"].flatMap((year, yearIndex) => currentRows.map((record, index) => {
    const scale = yearIndex === 0 ? 0.92 : 0.85;
    const shifted = { ...record, id: `${year}-${record.id}-${index}`, year, date: record.date?.replace(/^2026/, year.slice(0, 4)) };
    return Object.fromEntries(Object.entries(shifted).map(([key, value]) => [key, typeof value === "number" && !/percent|rate|attendance|performance|growth/i.test(key) ? Math.round(value * scale) : value]));
  }));
  return [...earlierRows, ...source];
}
Object.entries(REPORTS).forEach(([id, report]) => { if (id !== "yearwise") report.data = expandAcademicYearDemo(report.data); });

const CUSTOM_MODULE_REPORT = {
  Student: "fee-collection", Admission: "admission-analysis", Attendance: "attendance-analysis", Fees: "fee-collection",
  Examination: "examination-analysis", "Student Performance": "student-performance", Teacher: "teacher-performance",
  "Staff Attendance": "staff-attendance", Transport: "transport", Inventory: "inventory",
};
const CUSTOM_MODULES = Object.keys(CUSTOM_MODULE_REPORT);
const customFieldsFor = (moduleName) => (REPORTS[CUSTOM_MODULE_REPORT[moduleName]]?.columns || []).filter((column) => column.type !== "serial").map(({ key, label, type, total }) => ({ key, label, type, total }));
const defaultCustomColumns = (moduleName) => customFieldsFor(moduleName).slice(0, 5).map((field) => field.key);

const money = (value) => `\u20B9${Number(value || 0).toLocaleString("en-IN")}`;
const showValue = (value, type) => type === "currency" ? money(value) : type === "percent" ? `${Number(value || 0).toFixed(1)}%` : type === "date" && value ? new Date(`${value}T00:00:00`).toLocaleDateString("en-IN") : value ?? "\u2014";
const initialFilters = (filters) => Object.fromEntries(filters.map((filter) => [filter.key, ""]));
const calcTotal = (records, key, mode) => {
  if (mode === "count") return records.length;
  if (mode === "unique") return new Set(records.map((record) => record[key]).filter(Boolean)).size;
  if (mode === "max") return Math.max(0, ...records.map((record) => Number(record[key] || 0)));
  const sum = records.reduce((total, record) => total + Number(record[key] || 0), 0);
  if (mode === "average") return records.length ? sum / records.length : 0;
  if (mode === "rate") {
    const numeratorKey = key === "attendance" ? "present" : key === "passRate" ? "passed" : "paid";
    const denominatorKey = key === "attendance" ? "students" : key === "passRate" ? "appeared" : "fees";
    const denominator = records.reduce((total, record) => total + Number(record[denominatorKey] || 0), 0);
    const numerator = records.reduce((total, record) => total + Number(record[numeratorKey] || 0), 0);
    const effectiveDenominator = key === "attendance" && records[0]?.working != null ? records.reduce((total, record) => total + Number(record.working || 0), 0) : denominator;
    return effectiveDenominator ? numerator * 100 / effectiveDenominator : 0;
  }
  if (mode === "perClass") return records.length ? sum / records.length : 0;
  if (mode === "growth") {
    const ordered = [...records].sort((a, b) => String(a.year).localeCompare(String(b.year)));
    const previous = ordered.at(-2)?.total || 0;
    const current = ordered.at(-1)?.total || 0;
    return previous ? (current - previous) * 100 / previous : 0;
  }
  return sum;
};

const CHART_COLORS = ["#2563EB", "#7C3AED", "#0F766E", "#D97706", "#DB2777", "#0891B2"];
const chartTotal = (records, key) => records.reduce((total, row) => total + Number(row[key] || 0), 0);
const groupChart = (records, key, metrics, mode = "sum") => {
  const grouped = new Map();
  records.forEach((row) => {
    const label = row[key] || "Other";
    const current = grouped.get(label) || { name: label, count: 0, ...Object.fromEntries(metrics.map((metric) => [metric.key, 0])) };
    current.count += 1;
    metrics.forEach((metric) => { current[metric.key] += Number(row[metric.key] || 0); });
    grouped.set(label, current);
  });
  return [...grouped.values()].map((row) => mode === "average" ? Object.fromEntries(Object.entries(row).map(([keyName, value]) => [keyName, keyName === "name" || keyName === "count" ? value : value / Math.max(1, row.count)])) : row);
};
const monthName = (date, fallback) => date ? new Date(`${date}T00:00:00`).toLocaleString("en-IN", { month: "short" }) : fallback;
const monthlyChart = (records, valueKeys, mode = "sum") => {
  const ordered = [...records].sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
  const grouped = new Map();
  ordered.forEach((row, index) => {
    const month = monthName(row.date, `Period ${index + 1}`);
    const data = grouped.get(month) || { name: month, count: 0, ...Object.fromEntries(valueKeys.map((key) => [key, 0])) };
    data.count += 1;
    valueKeys.forEach((key) => { data[key] += Number(row[key] || 0); });
    grouped.set(month, data);
  });
  return [...grouped.values()].map((row) => mode === "average" ? Object.fromEntries(Object.entries(row).map(([key, value]) => [key, key === "name" || key === "count" ? value : value / Math.max(1, row.count)])) : row);
};
const statusChart = (records, field, values, valueField = "count") => values.map((name) => ({ name, value: valueField === "count" ? records.filter((row) => row[field] === name).length : chartTotal(records, valueField === "paid" && name === "Collected" ? "paid" : name === "Balance" || name === "Outstanding" ? "balance" : valueField) }));

function chartSpecs(reportId, records, customChartType = "bar", customColumns = []) {
  const byClass = groupChart(records, "className", [{ key: "total" }, { key: "male" }, { key: "female" }]);
  const classCount = groupChart(records, "className", [{ key: "count" }]);
  const spec = (title, type, data, series, options = {}) => ({ title, type, data, series, ...options });
  const donut = (title, data) => spec(title, "donut", data, [{ key: "value", label: "Students" }], { categoryKey: "name" });
  if (reportId === "student-strength") return [spec("Classwise student strength", "bar", byClass, [{ key: "total", label: "Students" }], { categoryKey: "name" }), donut("Male vs Female distribution", [{ name: "Male", value: chartTotal(records, "male") }, { name: "Female", value: chartTotal(records, "female") }])];
  if (reportId === "admission-analysis") return [spec("Monthly admission trend", "line", monthlyChart(records, [] ).map((row) => ({ ...row, applications: row.count })), [{ key: "applications", label: "Applications" }], { categoryKey: "name" }), donut("Admission status distribution", ["Approved", "Pending", "Rejected"].map((name) => ({ name, value: records.filter((row) => row.status === name).length })) )];
  if (reportId === "attendance-analysis") return [spec("Monthly attendance trend", "line", monthlyChart(records, ["attendance"], "average"), [{ key: "attendance", label: "Attendance %" }], { categoryKey: "name", percent: true }), spec("Present vs Absent comparison", "bar", groupChart(records, "className", [{ key: "present" }, { key: "absent" }]), [{ key: "present", label: "Present" }, { key: "absent", label: "Absent" }], { categoryKey: "name" })];
  if (reportId === "fee-collection") return [spec("Monthly fee collection", "line", monthlyChart(records, ["paid"]), [{ key: "paid", label: "Collected" }], { categoryKey: "name", currency: true }), donut("Collected vs Balance fees", [{ name: "Collected", value: chartTotal(records, "paid") }, { name: "Balance", value: chartTotal(records, "balance") }])];
  if (reportId === "fee-outstanding") return [spec("Classwise outstanding fees", "bar", groupChart(records, "className", [{ key: "balance" }]), [{ key: "balance", label: "Outstanding" }], { categoryKey: "name", currency: true }), donut("Paid vs Outstanding amount", [{ name: "Paid", value: chartTotal(records, "paid") }, { name: "Outstanding", value: chartTotal(records, "balance") }])];
  if (reportId === "examination-analysis") return [spec("Pass vs Fail comparison", "bar", groupChart(records, "className", [{ key: "passed" }, { key: "failed" }]), [{ key: "passed", label: "Passed" }, { key: "failed", label: "Failed" }], { categoryKey: "name" }), donut("Examination result distribution", [{ name: "Passed", value: chartTotal(records, "passed") }, { name: "Failed", value: chartTotal(records, "failed") }])];
  if (reportId === "student-performance") return [spec("Grade distribution", "bar", ["A+", "A", "B+", "B", "C"].map((name) => ({ name, count: records.filter((row) => row.grade === name).length })), [{ key: "count", label: "Students" }], { categoryKey: "name" }), spec("Classwise average percentage", "bar", groupChart(records, "className", [{ key: "percentage" }], "average"), [{ key: "percentage", label: "Average %" }], { categoryKey: "name", percent: true })];
  if (reportId === "teacher-performance") return [spec("Teacher performance comparison", "bar", records.map((row) => ({ name: row.teacher, performance: row.performance })), [{ key: "performance", label: "Performance %" }], { categoryKey: "name", percent: true }), spec("Departmentwise performance", "bar", groupChart(records, "department", [{ key: "performance" }], "average"), [{ key: "performance", label: "Average %" }], { categoryKey: "name", percent: true })];
  if (reportId === "staff-attendance") return [spec("Monthly staff attendance trend", "line", monthlyChart(records, ["attendance"], "average"), [{ key: "attendance", label: "Attendance %" }], { categoryKey: "name", percent: true }), donut("Present vs Absent distribution", [{ name: "Present", value: chartTotal(records, "present") }, { name: "Absent", value: chartTotal(records, "absent") }])];
  if (reportId === "transport") return [spec("Routewise student allocation", "bar", groupChart(records, "route", [{ key: "assigned" }]), [{ key: "assigned", label: "Students" }], { categoryKey: "name" }), spec("Vehicle capacity vs assigned students", "bar", records.map((row) => ({ name: row.vehicleNo, capacity: row.capacity, assigned: row.assigned })), [{ key: "capacity", label: "Capacity" }, { key: "assigned", label: "Assigned" }], { categoryKey: "name" })];
  if (reportId === "inventory") return [spec("Categorywise stock distribution", "bar", groupChart(records, "category", [{ key: "available" }]), [{ key: "available", label: "Available stock" }], { categoryKey: "name" }), donut("Available, Low Stock and Out of Stock", ["Available", "Low Stock", "Out of Stock"].map((name) => ({ name, value: records.filter((row) => row.status === name).length })) )];
  if (reportId === "classwise") return [spec("Classwise student strength", "bar", byClass, [{ key: "total", label: "Students" }], { categoryKey: "name" }), spec("Male vs Female class comparison", "bar", byClass, [{ key: "male", label: "Male" }, { key: "female", label: "Female" }], { categoryKey: "name" })];
  if (reportId === "yearwise") {
    const yearly = [...records].sort((a, b) => a.year.localeCompare(b.year));
    return [spec("Academic year student growth", "line", yearly, [{ key: "growth", label: "Growth %" }], { categoryKey: "year", percent: true }), spec("Yearwise student strength", "bar", yearly, [{ key: "total", label: "Students" }], { categoryKey: "year" })];
  }
  const numeric = customColumns.find((column) => ["number", "currency", "percent"].includes(column.type));
  const category = customColumns.find((column) => !["number", "currency", "percent"].includes(column.type));
  if (!customColumns.length || !numeric) return [spec("Custom report chart", customChartType, [], [{ key: "value", label: "Select a numeric column" }], { categoryKey: "name" })];
  const key = numeric.key;
  return [spec("Custom report chart", customChartType, records.map((row) => ({ name: row[category?.key] || row.id, value: row[key] })), [{ key: "value", label: numeric?.label || "Records" }], { categoryKey: "name", currency: numeric?.type === "currency", percent: numeric?.type === "percent" })];
}

function Card({ title, value }) {
  const Icon = title.includes("Attendance") || title === "Present" || title === "Absent" ? CalendarCheck : title.includes("Fee") || title.includes("Fees") || title.includes("Collected") || title.includes("Outstanding") ? WalletCards : title.includes("Teacher") || title.includes("Students") || title.includes("Staff") ? Users : title.includes("Admission") || title.includes("Applications") ? ClipboardList : title.includes("Transport") || title.includes("Vehicles") ? Bus : title.includes("Class") ? Building2 : title.includes("Year") ? CalendarRange : title.includes("Distinction") || title.includes("Pass") ? Award : title.includes("Growth") ? TrendingUp : title.includes("Inventory") || title.includes("Stock") ? Bell : title.includes("Active") ? UserCheck : title.includes("Performance") ? Activity : title.includes("Preview") ? GraduationCap : title.includes("Rejected") ? X : BarChart3;
  return <div className="mis-r-card"><span><Icon size={16} /></span><div><small>{title}</small><strong>{typeof value === "number" ? Number(value).toLocaleString("en-IN", { maximumFractionDigits: 1 }) : value}</strong></div></div>;
}

function ChartCard({ spec }) {
  const [chartType, setChartType] = useState(spec.type);
  const pieData = spec.series.length > 1
    ? spec.series.map((series) => ({ name: series.label, value: spec.data.reduce((sum, row) => sum + Number(row[series.key] || 0), 0) }))
    : spec.data.map((row) => ({ name: row[spec.categoryKey] || row.name, value: Number(row[spec.series[0]?.key] || 0) }));
  const tooltipFormatter = (value, name) => [spec.currency ? money(value) : spec.percent ? `${Number(value).toFixed(1)}%` : Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 1 }), name];
  const axisTick = { fontSize: 10, fill: "#64748b" };
  return <section className="r-chart-card"><header><h2>{spec.title}</h2><label className="r-chart-select" aria-label={`Chart type for ${spec.title}`}><select value={chartType} onChange={(event) => setChartType(event.target.value)}><option value="bar">Bar Chart</option><option value="line">Line Chart</option><option value="donut">Donut Chart</option></select></label></header>{spec.data.length ? <div className="r-chart"><ResponsiveContainer width="100%" height="100%">{chartType === "donut" ? <PieChart><Pie data={pieData} dataKey="value" nameKey="name" innerRadius={54} outerRadius={82} paddingAngle={3} label={({ name, value }) => `${name}: ${spec.currency ? money(value) : Number(value).toLocaleString("en-IN", { maximumFractionDigits: 1 })}`}>{pieData.map((item, index) => <Cell key={item.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />)}</Pie><Tooltip formatter={tooltipFormatter} /><Legend verticalAlign="bottom" height={28} /></PieChart> : chartType === "line" ? <LineChart data={spec.data} margin={{ top: 8, right: 12, left: 3, bottom: 18 }}><CartesianGrid stroke="#e7edf4" vertical={false} /><XAxis dataKey={spec.categoryKey} tick={axisTick} angle={spec.data.length > 6 ? -18 : 0} textAnchor={spec.data.length > 6 ? "end" : "middle"} height={40} label={{ value: "Category", position: "insideBottom", offset: -10, fontSize: 10 }} /><YAxis tick={axisTick} tickFormatter={(value) => spec.currency ? money(value) : value} label={{ value: spec.percent ? "Percent" : spec.currency ? "Amount (Ã¢â€šÂ¹)" : "Count", angle: -90, position: "insideLeft", fontSize: 10 }} /><Tooltip formatter={tooltipFormatter} /><Legend verticalAlign="top" height={25} />{spec.series.map((series, index) => <Line key={series.key} type="monotone" dataKey={series.key} name={series.label} stroke={CHART_COLORS[index % CHART_COLORS.length]} strokeWidth={2.5} dot={{ r: 3 }} />)}</LineChart> : <BarChart data={spec.data} margin={{ top: 8, right: 12, left: 3, bottom: 18 }}><CartesianGrid stroke="#e7edf4" vertical={false} /><XAxis dataKey={spec.categoryKey} tick={axisTick} angle={spec.data.length > 6 ? -18 : 0} textAnchor={spec.data.length > 6 ? "end" : "middle"} height={40} label={{ value: "Category", position: "insideBottom", offset: -10, fontSize: 10 }} /><YAxis tick={axisTick} tickFormatter={(value) => spec.currency ? money(value) : value} label={{ value: spec.percent ? "Percent" : spec.currency ? "Amount (Ã¢â€šÂ¹)" : "Count", angle: -90, position: "insideLeft", fontSize: 10 }} /><Tooltip formatter={tooltipFormatter} /><Legend verticalAlign="top" height={25} />{spec.series.map((series, index) => <Bar key={series.key} dataKey={series.key} name={series.label} fill={CHART_COLORS[index % CHART_COLORS.length]} radius={[4, 4, 0, 0]} />)}</BarChart>}</ResponsiveContainer></div> : <div className="r-chart-empty">No data for these filters.</div>}</section>;
}

export default function MisReportPage({ reportId, onBack = () => {}, years = [], classes = [] }) {
  const config = REPORTS[reportId];
  const custom = reportId === "custom-builder";
  const [filterValues, setFilterValues] = useState(() => initialFilters(config?.filters || []));
  const [appliedFilters, setAppliedFilters] = useState(() => initialFilters(config?.filters || []));
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState({ key: "", dir: "asc" });
  const [page, setPage] = useState(1);
  const [generatedAt, setGeneratedAt] = useState(() => new Date());
  const [customModule, setCustomModule] = useState("Student");
  const [customType, setCustomType] = useState("Detailed");
  const [customReportName, setCustomReportName] = useState("Student Demo Summary");
  const [customGenerated, setCustomGenerated] = useState(false);
  const [customChartType, setCustomChartType] = useState("bar");
  const [builderError, setBuilderError] = useState("");
  const [customColumns, setCustomColumns] = useState(["student", "admissionNo", "className", "paid", "balance"]);
  const [customFilters, setCustomFilters] = useState(["Class", "Section"]);
  const customSourceId = CUSTOM_MODULE_REPORT[customModule];
  const customSource = REPORTS[customSourceId];
  const customFieldOptions = customFieldsFor(customModule);
  const customUsesAcademicStructure = ["Student", "Admission", "Attendance", "Fees", "Examination", "Student Performance", "Transport"].includes(customModule);
  const academicYearOptions = years.filter((year) => !year.isArchived).map((year) => ({ value: year.id, label: year.name, name: year.name }));
  const selectedMasterYearId = Object.hasOwn(filterValues, "year") ? filterValues.year : appliedFilters.year || "";
  const classOptions = [...new Map(classes.filter((item) => !selectedMasterYearId || item.academicYearId === selectedMasterYearId).map((item) => [item.id, { value: item.id, label: item.name, name: item.name }])).values()];
  const selectedMasterClassId = Object.hasOwn(filterValues, "className") ? filterValues.className : appliedFilters.className || "";
  const sectionOptions = [...new Map(classes.filter((item) => item.id === selectedMasterClassId && (!selectedMasterYearId || item.academicYearId === selectedMasterYearId)).flatMap((item) => item.sections || []).map((section) => { const sectionId = section.sectionId || section.id; return [sectionId, { value: sectionId, label: section.name, name: section.name }]; })).values()];
  const masterOptionsFor = (filter) => filter.masterKind === "year" ? academicYearOptions : filter.masterKind === "class" ? classOptions : filter.masterKind === "section" ? sectionOptions : [];
  const customAvailableDefs = customSource?.filters || [];
  const customFilterLabels = [...new Set([...customAvailableDefs.filter((filter) => filter.type !== "dateFrom" && filter.type !== "dateTo" && filter.label !== "Academic Year").map((filter) => filter.label), ...(customAvailableDefs.some((filter) => ["dateFrom", "dateTo"].includes(filter.type)) ? ["Date Range"] : []), ...(customSource?.data?.some((row) => row.className) && !customAvailableDefs.some((filter) => filter.label === "Class") ? ["Class"] : [])])];
  const customFilterDefs = customAvailableDefs.filter((filter) => filter.label !== "Academic Year" && filter.type !== "dateFrom" && filter.type !== "dateTo" && customFilters.includes(filter.label));
  if (customFilters.includes("Date Range")) customFilterDefs.push(...customAvailableDefs.filter((filter) => ["dateFrom", "dateTo"].includes(filter.type)));
  if (customFilters.includes("Class") && !customFilterDefs.some((filter) => filter.label === "Class") && customSource?.data?.some((row) => row.className)) customFilterDefs.push(f("customClass", "Class", [...new Set(customSource.data.map((row) => row.className).filter(Boolean))], "select", "className"));
  const filters = custom ? [...(customUsesAcademicStructure ? [master("year", "Academic Year", "year")] : []), ...customFilterDefs] : config?.filters || [];
  const columns = custom ? customFieldOptions.filter((field) => customColumns.includes(field.key)).map((field) => col(field.key, field.label, field.type, field.total)) : config?.columns || [];
  const rawRecords = custom ? (customGenerated ? customSource?.data || [] : []) : config?.data || [];
  const baseRecords = rawRecords.map((record, index) => {
    const matchingYear = years.find((year) => year.name === record.year);
    const matchingClass = record.className ? classes.find((item) => item.name === record.className && (!matchingYear || item.academicYearId === matchingYear.id)) : null;
    const sectionList = matchingClass?.sections || [];
    const matchingSection = sectionList.length ? sectionList[index % sectionList.length] : null;
    return { ...record, __masterYearId: matchingYear?.id || "", __masterClassId: matchingClass?.id || "", __masterSectionId: matchingSection?.sectionId || matchingSection?.id || "" };
  });
  const filtered = useMemo(() => {
    let result = baseRecords.filter((record) => filters.every((filter) => {
      const value = appliedFilters[filter.key];
      if (!value) return true;
      if (filter.type === "dateFrom") return !record.date || record.date >= value;
      if (filter.type === "dateTo") return !record.date || record.date <= value;
      if (filter.masterKind === "year" && filter.key === "fromYear") return record.year >= (academicYearOptions.find((option) => option.value === value)?.name || "9999");
      if (filter.masterKind === "year" && filter.key === "toYear") return record.year <= (academicYearOptions.find((option) => option.value === value)?.name || "0000");
      if (filter.masterKind === "year") return record.__masterYearId === value;
      if (filter.masterKind === "class") return record.__masterClassId === value;
      if (filter.masterKind === "section") return record.__masterSectionId === value;
      if (filter.key === "module" || filter.key === "type") return true;
      return String(record[filter.field] ?? "") === value;
    }));
    if (query.trim()) result = result.filter((record) => Object.values(record).join(" ").toLowerCase().includes(query.trim().toLowerCase()));
    if (sort.key) result = [...result].sort((a, b) => {
      const left = a[sort.key]; const right = b[sort.key];
      const comparison = typeof left === "number" && typeof right === "number" ? left - right : String(left ?? "").localeCompare(String(right ?? ""));
      return sort.dir === "asc" ? comparison : -comparison;
    });
    return result;
  }, [academicYearOptions, appliedFilters, baseRecords, filters, query, sort]);
  const pageSize = 5;
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);
  const cardValues = useMemo(() => {
    if (custom) return [["Matching Records", filtered.length, "count"], ["Selected Columns", customColumns.length, "count"], ["Academic Year", appliedFilters.year || "All demo years", "text"], ["Preview", customGenerated ? "Ready" : "Not generated", "text"]];
    return (config?.cards || []).map(([label, key, mode]) => {
      if (mode === "count") {
        if (key === "count" || key === "staffCount") return [label, filtered.length, mode];
        if (key === "active") return [label, filtered.filter((row) => row.status === "Active").length, mode];
        if (key === "approved" || key === "pending" || key === "rejected") return [label, filtered.filter((row) => row.status.toLowerCase() === key).length, mode];
        if (key === "outstandingCount") return [label, filtered.filter((row) => row.balance > 0).length, mode];
        if (key === "fullyPaid") return [label, filtered.filter((row) => row.status === "Fully Paid").length, mode];
        if (key === "distinctions") return [label, filtered.filter((row) => row.grade === "A+").length, mode];
        if (key === "firstClass") return [label, filtered.filter((row) => row.percentage >= 60 && row.percentage < 75).length, mode];
        if (key === "low") return [label, filtered.filter((row) => row.status === "Low Stock").length, mode];
        if (key === "out") return [label, filtered.filter((row) => row.status === "Out of Stock").length, mode];
        return [label, calcTotal(filtered, key, mode), mode];
      }
      if (key === "approved" || key === "pending" || key === "rejected") return [label, filtered.filter((row) => row.status.toLowerCase() === key).length, mode];
      if (key === "outstandingCount") return [label, filtered.filter((row) => row.balance > 0).length, mode];
      if (key === "fullyPaid") return [label, filtered.filter((row) => row.status === "Fully Paid").length, mode];
      if (key === "distinctions") return [label, filtered.filter((row) => row.grade === "A+").length, mode];
      if (key === "firstClass") return [label, filtered.filter((row) => row.percentage >= 60 && row.percentage < 75).length, mode];
      if (key === "low") return [label, filtered.filter((row) => row.status === "Low Stock").length, mode];
      if (key === "out") return [label, filtered.filter((row) => row.status === "Out of Stock").length, mode];
      if (key === "current") return [label, [...filtered].sort((a, b) => String(a.year).localeCompare(String(b.year))).at(-1)?.total || 0, mode];
      if (key === "previous") return [label, [...filtered].sort((a, b) => String(a.year).localeCompare(String(b.year))).at(-2)?.total || 0, mode];
      if (key === "growth") return [label, calcTotal(filtered, "growth", "growth"), mode];
      if (key === "highest") return [label, calcTotal(filtered, "total", "max"), mode];
      if (key === "routes") return [label, calcTotal(filtered, "route", "unique"), mode];
      if (key === "count") return [label, filtered.length, mode];
      if (key === "students") return [label, calcTotal(filtered, "students", "sum"), mode];
      if (key === "staffCount") return [label, filtered.length, mode];
      if (key === "passRate" || key === "attendance" || key === "collectionRate") return [label, calcTotal(filtered, key === "collectionRate" ? "paid" : key, "rate"), mode];
      if (key === "percentage" || key === "performance") return [label, calcTotal(filtered, key, "average"), mode];
      if (key === "balance") return [label, calcTotal(filtered, "balance", "sum"), mode];
      if (key === "overdue") return [label, calcTotal(filtered, "overdue", "sum"), mode];
      if (key === "active") return [label, filtered.filter((row) => row.status === "Active").length, mode];
      if (key === "available") return [label, calcTotal(filtered, "available", "sum"), mode];
      if (key === "current") return [label, [...filtered].sort((a, b) => String(a.year).localeCompare(String(b.year))).at(-1)?.total || 0, mode];
      if (key === "previous") return [label, [...filtered].sort((a, b) => String(a.year).localeCompare(String(b.year))).at(-2)?.total || 0, mode];
      return [label, calcTotal(filtered, key, mode), mode];
    });
  }, [appliedFilters, config, custom, customColumns.length, customGenerated, filtered]);

  const formatCard = (value, mode) => mode === "currency" ? money(value) : mode === "rate" || mode === "average" || mode === "growth" ? `${Number(value || 0).toFixed(1)}%` : typeof value === "number" ? value.toLocaleString("en-IN", { maximumFractionDigits: 1 }) : value;
  const formatCell = (value, column, rowIndex) => column.type === "serial" ? (page - 1) * pageSize + rowIndex + 1 : showValue(value, column.type);
  const title = custom ? "Custom Report Builder" : config?.title || "MIS Report";
  const description = custom ? "Select fields and preview a locally generated demo report." : config?.description || "Illustrative demo report.";
  const footerValue = (column) => {
    if (reportId === "admission-analysis" && column.key === "applicationNo") return `${filtered.length} applications`;
    if (reportId === "admission-analysis" && column.key === "status") return `Approved ${filtered.filter((row) => row.status === "Approved").length} | Pending ${filtered.filter((row) => row.status === "Pending").length} | Rejected ${filtered.filter((row) => row.status === "Rejected").length}`;
    if (column.total === "sum") return showValue(filtered.reduce((sum, row) => sum + Number(row[column.key] || 0), 0), column.type);
    if (column.total === "average") return showValue(filtered.length ? filtered.reduce((sum, row) => sum + Number(row[column.key] || 0), 0) / filtered.length : 0, "percent");
    if (column.total === "rate") {
      const numerator = column.key === "attendance" ? "present" : column.key === "passRate" ? "passed" : "paid";
      const denominator = column.key === "attendance" ? "students" : column.key === "passRate" ? "appeared" : "fees";
      const total = column.key === "attendance" && filtered[0]?.working != null ? filtered.reduce((sum, row) => sum + Number(row.working || 0), 0) : filtered.reduce((sum, row) => sum + Number(row[denominator] || 0), 0);
      return `${(total ? filtered.reduce((sum, row) => sum + Number(row[numerator] || 0), 0) * 100 / total : 0).toFixed(1)}%`;
    }
    return "";
  };
  const generatedLabel = generatedAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  const reportExportTitle = custom ? customReportName.trim() || "Custom Demo Report" : title;
  const reportExportFilename = `${reportExportTitle.replace(/[^a-z0-9]+/gi, "_").replace(/^_+|_+$/g, "") || "MIS_Report"}_${new Date().toISOString().slice(0, 10)}`;
  const exportRowValues = (record, rowIndex) => columns.map((column) => column.type === "serial" ? rowIndex + 1 : showValue(record[column.key], column.type));
  const totalLabelIndex = Math.max(0, columns.findIndex((column) => column.type === "serial" || (!["number", "currency", "percent"].includes(column.type) && !column.total)));
  const totalRowValues = columns.map((column, index) => index === totalLabelIndex ? "Grand Total" : column.key === (config?.footerLabel || "") ? "Total" : footerValue(column));
  const exportExcel = () => {
    if (!filtered.length || (custom && !customGenerated)) return;
    const worksheetRows = [
      ["PowerStudent School ERP (Demo)"],
      [reportExportTitle],
      [`Academic Year: ${selectedAcademicYearLabel}`],
      ...reportFilterLines.map((line) => [line]),
      [`Search: ${query.trim() || "All matching records"}`],
      [`Generated: ${generatedLabel}`],
      [],
      columns.map((column) => column.label),
      ...filtered.map((record, index) => exportRowValues(record, index)),
      totalRowValues,
      [],
      [`Total Records: ${filtered.length}`],
      ["Generated By: Admin (Demo)"],
    ];
    const sheet = XLSX.utils.aoa_to_sheet(worksheetRows);
    sheet["!cols"] = columns.map((column) => ({ wch: Math.min(30, Math.max(14, column.label.length + 3)) }));
    sheet["!freeze"] = { xSplit: 0, ySplit: 8 };
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, sheet, "MIS Report");
    XLSX.writeFile(workbook, `${reportExportFilename}.xlsx`);
  };
  const printReport = () => {
    if (!filtered.length || (custom && !customGenerated)) return;
    window.print();
  };
  const apply = () => { const next = { ...filterValues }; setFilterValues(next); setAppliedFilters(next); setPage(1); setGeneratedAt(new Date()); };
  const reset = () => { setFilterValues(custom ? { year: "" } : initialFilters(filters)); setAppliedFilters(custom ? { year: "" } : initialFilters(filters)); setQuery(""); setPage(1); setSort({ key: "", dir: "asc" }); setGeneratedAt(new Date()); if (custom) { setCustomGenerated(false); setCustomModule("Student"); setCustomType("Detailed"); setCustomReportName("Student Demo Summary"); setCustomChartType("bar"); setCustomFilters(["Class", "Section"]); setCustomColumns(defaultCustomColumns("Student")); setBuilderError(""); } };
  const changeCustomModule = (moduleName) => {
    const report = REPORTS[CUSTOM_MODULE_REPORT[moduleName]];
    const nextFilters = [...new Set([...(report?.filters || []).filter((item) => item.label !== "Academic Year" && !["dateFrom", "dateTo"].includes(item.type)).map((item) => item.label), ...(report?.filters.some((item) => ["dateFrom", "dateTo"].includes(item.type)) ? ["Date Range"] : []), ...(report?.data.some((row) => row.className) && !report?.filters.some((item) => item.label === "Class") ? ["Class"] : [])])].slice(0, 3);
    setCustomModule(moduleName); setCustomColumns(defaultCustomColumns(moduleName)); setCustomFilters(nextFilters); setFilterValues({ year: "" }); setAppliedFilters({ year: "" }); setCustomGenerated(false); setBuilderError(""); setPage(1);
  };
  const generateCustom = () => {
    if (!customReportName.trim()) { setBuilderError("Enter a report name."); return; }
    if (!customColumns.length) { setBuilderError("Select at least one column."); return; }
    apply(); setCustomGenerated(true); setBuilderError("");
  };
  const toggleCustomColumn = (key) => setCustomColumns((old) => old.includes(key) ? old.filter((item) => item !== key) : [...old, key]);
  const moveCustomColumn = (key, direction) => setCustomColumns((old) => { const index = old.indexOf(key); const nextIndex = index + direction; if (index < 0 || nextIndex < 0 || nextIndex >= old.length) return old; const copy = [...old]; [copy[index], copy[nextIndex]] = [copy[nextIndex], copy[index]]; return copy; });
  const clearCustomFilters = () => { const empty = { year: "" }; setFilterValues(empty); setAppliedFilters(empty); setPage(1); };
  const changeSort = (key) => setSort((old) => ({ key, dir: old.key === key && old.dir === "asc" ? "desc" : "asc" }));
  const changeFilter = (key, value) => setFilterValues((old) => ({ ...old, [key]: value, ...(key === "year" ? { className: "", sectionId: "" } : {}), ...(key === "className" ? { sectionId: "" } : {}) }));
  const charts = custom ? (customGenerated ? chartSpecs("custom-builder", filtered, customChartType, columns) : []) : chartSpecs(reportId, filtered);
  const filterDisplayValue = (filter) => {
    const selected = appliedFilters[filter.key];
    if (!selected || !filter.masterKind) return selected || "All";
    if (filter.masterKind === "year") return years.find((year) => year.id === selected)?.name || "All";
    if (filter.masterKind === "class") return classes.find((item) => item.id === selected)?.name || "All";
    const selectedSection = classes.flatMap((item) => item.sections || []).find((section) => (section.sectionId || section.id) === selected);
    return selectedSection?.name || "All";
  };
  const reportFilterLines = filters.map((filter) => `${filter.label}: ${filterDisplayValue(filter)}`);
  const selectedAcademicYearLabel = years.find((year) => year.id === appliedFilters.year)?.name || "All / not selected";
  const appliedFilterSummary = custom ? reportFilterLines.join(" · ") || "No optional filters" : "";

  return <div className="mis-report-page">
    <style>{`
      .mis-report-page{--r-ink:#17324f;--r-muted:#64748b;--r-line:#e2e8f0;color:var(--r-ink);font-family:inherit}.mis-report-page *{box-sizing:border-box}
      .mis-report-page .r-crumb{font-size:12px;color:#64748b;margin:0 0 12px}.mis-report-page .r-crumb button{border:0;background:none;color:#2563eb;cursor:pointer;font:inherit;padding:0}.mis-report-page .r-head{display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap}.mis-report-page h1{font-size:27px;line-height:1.2;margin:0 0 5px;font-weight:800;letter-spacing:-.02em}.mis-report-page .r-desc{margin:0;color:#64748b;font-size:13px}.mis-report-page .r-demo{display:inline-flex;margin-top:8px;border-radius:99px;background:#eff6ff;color:#1d4ed8;padding:5px 9px;font-size:11px;font-weight:700}
      .mis-report-page .r-btn{height:38px;padding:0 12px;border-radius:8px;border:1px solid #cbd5e1;background:white;color:#17324f;font:600 12px inherit;display:inline-flex;align-items:center;justify-content:center;gap:6px;cursor:pointer}.mis-report-page .r-btn.primary{background:#2563eb;border-color:#2563eb;color:white}.mis-report-page .r-btn:hover{filter:brightness(.97)}
      .mis-report-page .r-cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:11px;margin:17px 0}.mis-report-page .mis-r-card{display:flex;align-items:center;gap:10px;min-width:0;background:white;border:1px solid var(--r-line);border-radius:11px;padding:13px;box-shadow:0 3px 12px #16325208}.mis-report-page .mis-r-card>span{display:grid;place-items:center;width:34px;height:34px;flex:none;border-radius:9px;background:#eff6ff;color:#2563eb}.mis-report-page .mis-r-card>div{display:grid;gap:3px;min-width:0}.mis-report-page .mis-r-card small{color:#64748b;font-size:11px;font-weight:650}.mis-report-page .mis-r-card strong{font-size:19px;line-height:1.2;overflow-wrap:anywhere}
      .mis-report-page .r-panel{background:white;border:1px solid var(--r-line);border-radius:12px;padding:14px;box-shadow:0 3px 12px #16325208;margin-bottom:13px}.mis-report-page .r-panel-title{margin:0 0 12px;font-size:14px}.mis-report-page .r-filters{display:flex;align-items:flex-end;gap:10px;flex-wrap:wrap}.mis-report-page .r-field{display:grid;gap:5px;min-width:140px;flex:1;color:#475569;font-size:11px;font-weight:700}.mis-report-page .r-field select,.mis-report-page .r-field input,.mis-report-page .r-search{height:37px;width:100%;min-width:0;border:1px solid #cbd5e1;border-radius:8px;background:white;padding:0 9px;color:#17324f;font:inherit;font-weight:500}.mis-report-page .r-searchbox{position:relative;width:220px}.mis-report-page .r-searchbox svg{position:absolute;left:9px;top:11px;color:#64748b}.mis-report-page .r-search{padding-left:30px}.mis-report-page .r-filter-actions{display:flex;gap:7px}.mis-report-page .r-table-wrap{overflow:auto;border:1px solid var(--r-line);border-radius:9px}.mis-report-page table{width:100%;border-collapse:collapse;min-width:760px;font-size:12px}.mis-report-page th{background:#f1f5f9;color:#52657d;text-align:left;font-size:10px;text-transform:uppercase;letter-spacing:.035em;padding:10px 9px;white-space:nowrap;cursor:pointer}.mis-report-page td{padding:10px 9px;border-top:1px solid #edf1f5;white-space:nowrap}.mis-report-page tbody tr:hover{background:#f8fafc}.mis-report-page .r-total td{font-weight:800;background:#eff6ff;border-top:1px solid #bfdbfe}.mis-report-page .r-status{display:inline-block;border-radius:99px;background:#eff6ff;color:#1d4ed8;padding:4px 8px;font-size:11px;font-weight:700}.mis-report-page .r-meta{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;color:#64748b;font-size:11px;margin-top:9px}.mis-report-page .r-pagination{display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:10px;color:#64748b;font-size:12px}.mis-report-page .r-page-btn{height:30px;width:32px;border:1px solid var(--r-line);border-radius:7px;background:white;cursor:pointer}.mis-report-page .r-empty{padding:24px;text-align:center;color:#64748b;background:#f8fafc}
      .mis-report-page .r-builder{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.mis-report-page .r-checks{display:flex;gap:8px;flex-wrap:wrap}.mis-report-page .r-check{border:1px solid #dbe3ec;border-radius:8px;padding:8px 10px;display:flex;align-items:center;gap:6px;color:#334155;font-size:12px}.mis-report-page .r-check input{accent-color:#2563eb}
      .mis-report-page .r-charts{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:0 0 13px}.mis-report-page .r-chart-card{background:#fff;border:1px solid var(--r-line);border-radius:12px;padding:13px;min-width:0;box-shadow:0 3px 12px #16325208}.mis-report-page .r-chart-card header{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}.mis-report-page .r-chart-card h2{font-size:13px;margin:0}.mis-report-page .r-chart-select select{height:30px;border:1px solid #d4deea;border-radius:7px;padding:0 6px;background:#fff;color:#475569;font-size:11px}.mis-report-page .r-chart{height:265px}.mis-report-page .r-chart-empty{height:265px;display:grid;place-items:center;color:#64748b;background:#f8fafc;border-radius:9px;font-size:13px}.mis-report-page .r-builder-actions{display:flex;gap:7px;margin:6px 0}.mis-report-page .r-mini{border:1px solid #dbe3ec;border-radius:6px;background:#fff;padding:4px 7px;color:#2563eb;font-size:11px;cursor:pointer}.mis-report-page .r-selected-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin-top:7px}.mis-report-page .r-selected-column{display:flex;align-items:center;gap:5px;border:1px solid #e2e8f0;border-radius:7px;padding:5px 7px;font-size:11px}.mis-report-page .r-selected-column span{flex:1}.mis-report-page .r-builder-error{color:#b91c1c;background:#fef2f2;padding:8px 10px;border-radius:7px;font-size:12px;margin:8px 0}.mis-report-page .r-preview-summary{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;border:1px solid #bfdbfe;background:#eff6ff;border-radius:9px;padding:11px;margin:0 0 12px}.mis-report-page .r-preview-summary strong{font-size:14px}.mis-report-page .r-preview-summary small{display:block;color:#52657d;margin-top:4px}.mis-report-page .r-preview-actions{display:flex;gap:7px;flex-wrap:wrap}.mis-report-page .r-chart-note{color:#64748b;font-size:11px;margin-top:5px}.mis-report-page .r-chart-empty{border:1px dashed #cbd5e1}.mis-report-page .r-btn:disabled,.mis-report-page .r-mini:disabled{opacity:.45;cursor:not-allowed}\n      .mis-report-page .r-print-root{display:none}.mis-report-page .r-export-actions{display:flex;justify-content:flex-end;gap:7px;flex-wrap:wrap;margin-top:3px}.mis-report-page .r-print-header{display:flex;align-items:center;gap:10px;border-bottom:2px solid #1e3a5f;padding-bottom:10px;margin-bottom:12px}.mis-report-page .r-print-logo{display:grid;place-items:center;width:38px;height:38px;border:1px solid #94a3b8;border-radius:8px;font-weight:800;color:#1e3a5f}.mis-report-page .r-print-header h1{font-size:20px;margin:0 0 3px}.mis-report-page .r-print-header p,.mis-report-page .r-print-meta{font-size:10px;color:#475569;margin:2px 0}.mis-report-page .r-print-summary{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin:12px 0}.mis-report-page .r-print-summary div{border:1px solid #cbd5e1;padding:7px}.mis-report-page .r-print-summary strong,.mis-report-page .r-print-summary span{display:block}.mis-report-page .r-print-summary span{font-size:10px;color:#475569}.mis-report-page .r-print-summary strong{font-size:12px;margin-top:3px}.mis-report-page .r-print-table{width:100%;border-collapse:collapse;font-size:9px}.mis-report-page .r-print-table th,.mis-report-page .r-print-table td{border:1px solid #94a3b8;padding:5px 4px;white-space:normal;overflow-wrap:anywhere}.mis-report-page .r-print-table th{background:#e9eef5;text-transform:uppercase;font-size:8px}.mis-report-page .r-print-total{font-weight:800;background:#eef3f8}.mis-report-page .r-print-footer{display:flex;justify-content:space-between;gap:12px;border-top:1px solid #94a3b8;margin-top:14px;padding-top:6px;font-size:9px;color:#334155}
      @media print{@page{size:A4 landscape;margin:12mm}body *{visibility:hidden!important}.mis-report-page #mis-report-print-root,.mis-report-page #mis-report-print-root *{visibility:visible!important}.mis-report-page #mis-report-print-root{display:block!important;position:fixed!important;inset:0!important;z-index:99999!important;width:100%!important;background:#fff!important;color:#111827!important;font-family:Arial,sans-serif!important;font-size:10px!important;overflow:visible!important;padding:0!important}.mis-report-page #mis-report-print-root .r-print-table thead{display:table-header-group}.mis-report-page #mis-report-print-root .r-print-table tr{break-inside:avoid;page-break-inside:avoid}.mis-report-page #mis-report-print-root .r-print-footer{break-inside:avoid;page-break-inside:avoid}.mis-report-page #mis-report-print-root .r-print-total{font-weight:800;background:#eef3f8!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}}      @media(max-width:900px){.mis-report-page .r-cards{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:650px){.mis-report-page .r-charts{grid-template-columns:1fr}.mis-report-page .r-selected-list{grid-template-columns:1fr}.mis-report-page h1{font-size:23px}.mis-report-page .r-builder{grid-template-columns:1fr}.mis-report-page .r-filters .r-field,.mis-report-page .r-searchbox{flex:1 1 45%;width:auto}.mis-report-page .r-filter-actions{width:100%}.mis-report-page .r-filter-actions .r-btn{flex:1}}@media(max-width:430px){.mis-report-page .r-cards{grid-template-columns:1fr}.mis-report-page .r-filters .r-field,.mis-report-page .r-searchbox{flex-basis:100%}}
    `}</style>
    <div className="r-crumb"><button onClick={onBack}>MIS Dashboard</button> <span> / </span> {title}</div>
    <header className="r-head"><div><h1>{title}</h1><p className="r-desc">{description}</p><span className="r-demo">Illustrative demo data  |  Not actual ERP records</span></div><div><button className="r-btn" onClick={onBack}><ArrowLeft size={14} /> Back to MIS Dashboard</button><div className="r-export-actions"><button className="r-btn" disabled={!filtered.length || (custom && !customGenerated)} onClick={exportExcel}><FileSpreadsheet size={14} /> Export Excel</button><button className="r-btn" title="Opens the print dialog; choose Save as PDF" disabled={!filtered.length || (custom && !customGenerated)} onClick={printReport}><Download size={14} /> Download PDF</button><button className="r-btn" disabled={!filtered.length || (custom && !customGenerated)} onClick={printReport}><Printer size={14} /> Print Report</button></div></div></header>
    <div className="r-cards">{cardValues.map(([label, value, mode]) => <Card key={label} title={label} value={formatCard(value, mode)} />)}</div>
    <section id="mis-report-filter-panel" className="r-panel"><h2 className="r-panel-title">Report Filters</h2>{custom && <><div className="r-builder" style={{ marginBottom: 12 }}><label className="r-field">Report Name<input value={customReportName} onChange={(event) => setCustomReportName(event.target.value)} placeholder="Name this demo report" /></label><label className="r-field">Select Report Module<select value={customModule} onChange={(event) => changeCustomModule(event.target.value)}>{CUSTOM_MODULES.map((value) => <option key={value}>{value}</option>)}</select></label><label className="r-field">Select Report Type<select value={customType} onChange={(event) => setCustomType(event.target.value)}>{["Summary", "Detailed", "Comparison"].map((value) => <option key={value}>{value}</option>)}</select></label>{customUsesAcademicStructure && <label className="r-field">Academic Year<select value={filterValues.year || ""} onChange={(event) => changeFilter("year", event.target.value)}><option value="">All academic years</option>{academicYearOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>}<label className="r-field">Chart Type<select value={customChartType} onChange={(event) => setCustomChartType(event.target.value)}><option value="bar">Bar Chart</option><option value="line">Line Chart</option><option value="donut">Donut Chart</option></select></label></div><div className="r-field" style={{ marginBottom: 12 }}><span>Select Fields / Columns</span><div className="r-builder-actions"><button className="r-mini" onClick={() => setCustomColumns(customFieldOptions.map((field) => field.key))}>Select all</button><button className="r-mini" onClick={() => setCustomColumns([])}>Clear selected</button></div><div className="r-checks">{customFieldOptions.map((field) => <label className="r-check" key={field.key}><input type="checkbox" checked={customColumns.includes(field.key)} onChange={() => toggleCustomColumn(field.key)} />{field.label}</label>)}</div><div className="r-selected-list">{customColumns.map((key, index) => { const field = customFieldOptions.find((item) => item.key === key); return field ? <div className="r-selected-column" key={key}><span>{index + 1}. {field.label}</span><button className="r-mini" disabled={index === 0} onClick={() => moveCustomColumn(key, -1)}>Up</button><button className="r-mini" disabled={index === customColumns.length - 1} onClick={() => moveCustomColumn(key, 1)}>Down</button></div> : null; })}</div></div><div className="r-field" style={{ marginBottom: 10 }}><span>Select Filters</span><div className="r-checks">{customFilterLabels.map((name) => <label className="r-check" key={name}><input type="checkbox" checked={customFilters.includes(name)} onChange={() => setCustomFilters((old) => old.includes(name) ? old.filter((item) => item !== name) : [...old, name])} />{name}</label>)}</div></div>{builderError && <div className="r-builder-error">{builderError}</div>}<div className="r-filter-actions"><button className="r-btn" onClick={clearCustomFilters}>Clear Filters</button><button className="r-btn" onClick={reset}>Reset Configuration</button></div></>}
      <div className="r-filters">{filters.filter((filter) => !custom || !["module", "type", "year"].includes(filter.key)).map((filter) => <label className="r-field" key={filter.key}>{filter.label}{filter.type === "master" || filter.type === "select" ? <select value={filterValues[filter.key] || ""} onChange={(event) => changeFilter(filter.key, event.target.value)} disabled={filter.masterKind === "section" && !selectedMasterClassId}><option value="">{filter.masterKind === "year" ? (academicYearOptions.length ? "All academic years" : "No academic years available") : filter.masterKind === "class" ? (classOptions.length ? "All classes" : "No classes available for this year") : filter.masterKind === "section" ? (selectedMasterClassId ? (sectionOptions.length ? "All sections" : "No sections for this class") : "Select a class first") : SELECT_ALL}</option>{(filter.masterKind ? masterOptionsFor(filter) : (filter.options || []).map((option) => ({ value: option, label: option }))).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <input type="date" value={filterValues[filter.key] || ""} onChange={(event) => changeFilter(filter.key, event.target.value)} />}</label>)}<div className="r-filter-actions"><button className="r-btn primary" onClick={custom ? generateCustom : apply}>{custom ? "Generate Report" : "Apply Filter"}</button><button className="r-btn" onClick={reset}><RotateCcw size={13} /> Reset</button></div></div></section>
    {custom && customGenerated && <section className="r-preview-summary"><div><strong>{customReportName}</strong><small>{customModule} · {selectedAcademicYearLabel} · {filtered.length} records · {customType}<br />Filters: {appliedFilterSummary}<br />Columns: {columns.map((column) => column.label).join(", ")} · Chart: {customChartType} · Generated {generatedAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</small></div><div className="r-preview-actions"><button className="r-btn" onClick={() => document.getElementById("mis-report-filter-panel")?.scrollIntoView({ behavior: "smooth", block: "start" })}>Edit Configuration</button><button className="r-btn primary" onClick={generateCustom}>Generate Again</button></div></section>}
    {charts.length > 0 && <div className="r-charts">{charts.map((spec, index) => <ChartCard key={`${spec.title}-${index}`} spec={spec} />)}</div>}
    <section className="r-panel"><h2 className="r-panel-title">Detailed Data <span style={{ color: "#64748b", fontWeight: 500 }}> |  {filtered.length} matching records</span></h2><div className="r-filters" style={{ marginBottom: 11 }}><label className="r-searchbox"><Search size={14} /><input className="r-search" aria-label="Search demo records" placeholder="Search displayed records" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} /></label></div>
      {filtered.length ? <><div className="r-table-wrap"><table><thead><tr>{columns.map((column) => <th key={column.key} onClick={() => column.type !== "serial" && changeSort(column.key)}>{column.label}{sort.key === column.key && (sort.dir === "asc" ? <ChevronUp size={12} /> : <ChevronDown size={12} />)}</th>)}</tr></thead><tbody>{pageRows.map((record, index) => <tr key={record.id}>{columns.map((column) => <td key={column.key}>{column.key === "status" ? <span className="r-status">{record[column.key]}</span> : formatCell(record[column.key], column, index)}</td>)}</tr>)}{<tr className="r-total">{totalRowValues.map((value, index) => <td key={columns[index]?.key || index}>{value}</td>)}</tr>}</tbody></table></div><div className="r-pagination"><span>Page {page} of {pages}</span><button className="r-page-btn" disabled={page <= 1} onClick={() => setPage((old) => old - 1)}>Prev</button><button className="r-page-btn" disabled={page >= pages} onClick={() => setPage((old) => old + 1)}>Next</button></div></> : <div className="r-empty">{custom && !customGenerated ? "Choose fields and select Generate Report to preview demo rows." : "No demo records match the selected filters."}</div>}
      <div className="r-meta"><span>Total Records: {filtered.length}</span><span>Generated: {generatedAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}</span></div>
    </section>
    {filtered.length > 0 && (!custom || customGenerated) && <section id="mis-report-print-root" className="r-print-root" aria-hidden="true"><header className="r-print-header"><div className="r-print-logo">PS</div><div><h1>PowerStudent School ERP (Demo)</h1><p>{reportExportTitle}</p><p className="r-print-meta">Academic Year: {selectedAcademicYearLabel} · Generated {generatedLabel}</p><p className="r-print-meta">{reportFilterLines.join(" · ")}{query.trim() ? ` · Search: ${query.trim()}` : ""}</p></div></header><div className="r-print-summary">{cardValues.map(([label, value, mode]) => <div key={`print-${label}`}><span>{label}</span><strong>{formatCard(value, mode)}</strong></div>)}</div><table className="r-print-table"><thead><tr>{columns.map((column) => <th key={`print-head-${column.key}`}>{column.label}</th>)}</tr></thead><tbody>{filtered.map((record, rowIndex) => <tr key={`print-row-${record.id}`}>{columns.map((column) => <td key={`print-cell-${column.key}`}>{column.type === "serial" ? rowIndex + 1 : showValue(record[column.key], column.type)}</td>)}</tr>)}<tr className="r-print-total">{totalRowValues.map((value, index) => <td key={`print-total-${index}`}>{value}</td>)}</tr></tbody></table><footer className="r-print-footer"><span>Total Records: {filtered.length} · Generated By: Admin (Demo)</span><span>PowerStudent School ERP · {generatedLabel}</span></footer></section>}
  </div>;
}
