import React, { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
  CheckCircle2,
  Clock,
  Download,
  RotateCcw,
  Search,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  StatusBadge,
  ToastNotification,
} from "../components/ui/index.js";
import {
  ASSESSMENT_CLASSES,
  ASSESSMENT_TYPES,
  formatDateShort,
  useAssessmentStore,
} from "../data/assessmentStore.js";
import { sanitizeExcelText } from "../utils/enquiryUtils.js";

export default function AssessmentReportsPage() {
  const { slots, students, assignments } = useAssessmentStore();

  const [classFilter, setClassFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [slotFilter, setSlotFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [search, setSearch] = useState("");
  const [attendanceFilter, setAttendanceFilter] = useState("");
  const [resultFilter, setResultFilter] = useState("");
  const [toast, setToast] = useState("");

  const slotMap = useMemo(() => new Map(slots.map((s) => [s.id, s])), [slots]);
  const studentMap = useMemo(() => new Map(students.map((s) => [s.id, s])), [students]);

  const rows = useMemo(() => {
    return assignments
      .map((a) => {
        const slot = slotMap.get(a.slotId);
        const student = studentMap.get(a.studentId);
        if (!slot || !student) return null;
        return {
          id: a.id,
          studentName: student.name,
          initials: student.initials,
          avatarBg: student.avatarBg,
          avatarColor: student.avatarColor,
          applicationNo: student.applicationNo,
          className: slot.className,
          assessmentType: slot.assessmentType,
          slotId: slot.id,
          date: slot.date,
          attendance: a.attendance,
          marks: a.marks,
          maxMarks: slot.maxMarks || 100,
          remarks: a.remarks || "",
          resultStatus: a.resultStatus,
        };
      })
      .filter(Boolean);
  }, [assignments, slotMap, studentMap]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (classFilter && r.className !== classFilter) return false;
      if (typeFilter && r.assessmentType !== typeFilter) return false;
      if (slotFilter && r.slotId !== slotFilter) return false;
      if (dateFilter && r.date !== dateFilter) return false;
      if (attendanceFilter && r.attendance !== attendanceFilter) return false;
      if (resultFilter && r.resultStatus !== resultFilter) return false;
      if (q && !r.studentName.toLowerCase().includes(q) && !r.applicationNo.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [rows, classFilter, typeFilter, slotFilter, dateFilter, search, attendanceFilter, resultFilter]);

  const summary = useMemo(() => ({
    totalAssigned: filteredRows.length,
    present: filteredRows.filter((r) => r.attendance === "Present").length,
    absent: filteredRows.filter((r) => r.attendance === "Absent").length,
    pending: filteredRows.filter((r) => r.resultStatus === "Pending").length,
  }), [filteredRows]);

  const hasFilters = Boolean(
    classFilter || typeFilter || slotFilter || dateFilter || search || attendanceFilter || resultFilter
  );

  function resetFilters() {
    setClassFilter("");
    setTypeFilter("");
    setSlotFilter("");
    setDateFilter("");
    setSearch("");
    setAttendanceFilter("");
    setResultFilter("");
  }

  function downloadExcel() {
    if (!filteredRows.length) return;
    const makeText = (v) => ({ t: "s", v: sanitizeExcelText(v) });
    const headers = [
      "Student Name",
      "Application No.",
      "Class",
      "Assessment Type",
      "Slot",
      "Date",
      "Attendance",
      "Marks",
      "Max Marks",
      "Remarks",
      "Result Status",
    ];
    const aoa = [
      [makeText("PowerStudent ERP — Admission Test & Interview Report")],
      [makeText(`Records: ${filteredRows.length}`), makeText(`Generated: ${new Date().toLocaleString("en-IN")}`)],
      [],
      headers.map(makeText),
      ...filteredRows.map((r) => [
        makeText(r.studentName),
        makeText(r.applicationNo),
        makeText(r.className),
        makeText(r.assessmentType),
        makeText(r.slotId),
        makeText(r.date),
        makeText(r.attendance),
        r.attendance === "Absent" || r.marks === "" ? makeText("—") : Number(r.marks),
        r.maxMarks,
        makeText(r.remarks || "—"),
        makeText(r.resultStatus),
      ]),
    ];
    const ws = XLSX.utils.aoa_to_sheet(aoa);
    ws["!merges"] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: headers.length - 1 } }];
    ws["!cols"] = [
      { wch: 22 }, { wch: 16 }, { wch: 12 }, { wch: 16 }, { wch: 9 },
      { wch: 13 }, { wch: 12 }, { wch: 10 }, { wch: 11 }, { wch: 24 }, { wch: 14 },
    ];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Assessment Report");
    const filename = `Assessment_Report_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, filename);
    setToast(`Downloaded ${filteredRows.length} filtered record${filteredRows.length === 1 ? "" : "s"} to ${filename}.`);
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Assessment Reports
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            Filter attendance and marks across slots and export matching records to Excel.
          </p>
        </div>
        <Button
          variant="primary"
          size="md"
          icon={<Download size={15} />}
          onClick={downloadExcel}
          disabled={filteredRows.length === 0}
        >
          Download Excel
        </Button>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12 }}>
        {[
          { label: "Total Assigned", value: summary.totalAssigned, bg: "var(--primary-soft)", color: "var(--primary)", Icon: Users },
          { label: "Present", value: summary.present, bg: "var(--success-bg)", color: "var(--success)", Icon: UserCheck },
          { label: "Absent", value: summary.absent, bg: "var(--danger-bg)", color: "var(--danger)", Icon: UserX },
          { label: "Results Pending", value: summary.pending, bg: "var(--warning-bg)", color: "var(--warning)", Icon: Clock },
        ].map(({ label, value, bg, color, Icon }) => (
          <div key={label} className="ps-kpi-card" style={{ cursor: "default", padding: "16px 18px", alignItems: "center" }}>
            <div>
              <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</div>
              <div style={{ fontSize: 28, fontWeight: 700, marginTop: 3, color: "var(--heading)", lineHeight: 1.15 }}>
                {value}
              </div>
            </div>
            <div className="ps-kpi-icon" style={{ background: bg, color, width: 42, height: 42 }}>
              <Icon size={20} />
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <section className="ps-card" style={{ padding: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(165px, 1fr))", gap: 10, alignItems: "center" }}>
          <div style={{ position: "relative" }}>
            <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student or app no..."
              style={{ paddingLeft: 34 }}
            />
          </div>

          <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
            <option value="">All Classes</option>
            {ASSESSMENT_CLASSES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>

          <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
            <option value="">All Assessments</option>
            {ASSESSMENT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </Select>

          <Select value={slotFilter} onChange={(e) => setSlotFilter(e.target.value)}>
            <option value="">All Slots</option>
            {slots.map((s) => <option key={s.id} value={s.id}>{s.id} · {s.className}</option>)}
          </Select>

          <Input type="date" aria-label="Filter by date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} />

          <Select value={attendanceFilter} onChange={(e) => setAttendanceFilter(e.target.value)}>
            <option value="">All Attendance</option>
            <option value="Present">Present</option>
            <option value="Absent">Absent</option>
          </Select>

          <Select value={resultFilter} onChange={(e) => setResultFilter(e.target.value)}>
            <option value="">All Results</option>
            <option value="Completed">Completed</option>
            <option value="Pending">Pending</option>
            <option value="Absent">Absent</option>
          </Select>

          {hasFilters && (
            <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={resetFilters}>
              Reset filters
            </Button>
          )}
        </div>
      </section>

      {/* Report Table */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 14 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                {["Student", "Application No.", "Slot", "Attendance", "Marks / 100", "Result Status"].map((label, idx) => (
                  <th
                    key={label}
                    style={{
                      textAlign: idx === 4 ? "right" : "left",
                      padding: "12px 16px",
                      fontSize: 12,
                      fontWeight: 700,
                      color: "var(--heading)",
                      textTransform: "uppercase",
                      letterSpacing: "0.03em",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ padding: "36px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                    No records match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredRows.map((r) => {
                  const statusTone =
                    r.resultStatus === "Completed"
                      ? "success"
                      : r.resultStatus === "Absent"
                      ? "red"
                      : "amber";
                  return (
                    <tr key={r.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "12px 16px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          <span style={{ width: 34, height: 34, borderRadius: "999px", background: r.avatarBg, color: r.avatarColor, display: "grid", placeItems: "center", fontSize: 12.5, fontWeight: 700, flexShrink: 0 }}>
                            {r.initials}
                          </span>
                          <div>
                            <div style={{ fontWeight: 600, color: "var(--heading)" }}>{r.studentName}</div>
                            <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>{r.className} · {formatDateShort(r.date)}</div>
                          </div>
                        </div>
                      </td>
                      <td style={{ padding: "12px 16px", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>{r.applicationNo}</td>
                      <td style={{ padding: "12px 16px", fontWeight: 600, color: "var(--primary)" }}>{r.slotId}</td>
                      <td style={{ padding: "12px 16px" }}>
                        <StatusBadge tone={r.attendance === "Present" ? "blue" : "red"}>{r.attendance}</StatusBadge>
                      </td>
                      <td style={{ padding: "12px 16px", textAlign: "right", fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>
                        {r.attendance === "Absent" || r.marks === "" ? "—" : r.marks}
                      </td>
                      <td style={{ padding: "12px 16px", whiteSpace: "nowrap" }}>
                        <StatusBadge tone={statusTone}>{r.resultStatus}</StatusBadge>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
