import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  LogIn,
  LogOut,
  Plus,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Search,
  ShieldOff,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  StatusBadge,
  ToastNotification,
} from "../../components/ui/index.js";
import {
  getEnrolledStudents,
  subscribeStudentStore,
} from "../../data/studentDirectoryStore.js";
import { getClassCapacityData } from "../../data/classCapacityStore.js";
import {
  assignRfidCard,
  deactivateRfidCard,
  getRfidCards,
  getRfidLogs,
  markRfidCardLost,
  reactivateRfidCard,
  replaceRfidCard,
  simulateRfidScan,
  subscribeRfidStore,
  unassignRfidCard,
} from "../../data/rfidAttendanceStore.js";

const PAGE_SIZE = 8;

function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export default function RfidAttendancePage({ activeSchool, activeBranch, activeYear }) {
  const [stuTick, setStuTick] = useState(0);
  const [rfidTick, setRfidTick] = useState(0);

  useEffect(() => subscribeStudentStore(() => setStuTick((t) => t + 1)), []);
  useEffect(() => subscribeRfidStore(() => setRfidTick((t) => t + 1)), []);

  const scope = useMemo(
    () => ({
      schoolId: activeSchool?.id || "default-school",
      branchId: activeBranch?.id || "main-campus",
      academicYearId: activeYear?.id || "ay-2026-27",
    }),
    [activeSchool, activeBranch, activeYear]
  );

  const branchName = activeBranch?.name || "Main Campus";
  const yearName = activeYear?.name || "2026-2027";

  const students = useMemo(
    () => getEnrolledStudents().filter((s) => s.status === "Active"),
    [stuTick]
  );
  const studentMap = useMemo(() => new Map(students.map((s) => [String(s.id), s])), [students]);

  const cards = useMemo(() => getRfidCards(scope), [scope, rfidTick]);
  const logs = useMemo(() => getRfidLogs(scope), [scope, rfidTick]);

  const classList = useMemo(() => {
    const capClasses = getClassCapacityData() || [];
    const map = new Map();
    capClasses.forEach((cls) => {
      if (!cls?.name) return;
      map.set(cls.name, new Set((cls.sections || []).map((s) => s.name).filter(Boolean)));
    });
    students.forEach((stu) => {
      if (!stu.className) return;
      if (!map.has(stu.className)) map.set(stu.className, new Set());
      if (stu.section) map.get(stu.className).add(stu.section);
    });
    return Array.from(map.entries()).map(([name, secs]) => ({
      name,
      sections: Array.from(secs).sort(),
    }));
  }, [students]);

  const [tab, setTab] = useState("LOGS"); // LOGS | CARDS
  const [toast, setToast] = useState("");
  const [simCardId, setSimCardId] = useState("RF-1001");
  const [simEvent, setSimEvent] = useState("ENTRY");
  const [simError, setSimError] = useState("");

  // Log filters
  const [logSearch, setLogSearch] = useState("");
  const [logDate, setLogDate] = useState(getTodayIso);
  const [logClass, setLogClass] = useState("");
  const [logSection, setLogSection] = useState("");
  const [logEvent, setLogEvent] = useState("ALL"); // ALL | ENTRY | EXIT
  const [logPage, setLogPage] = useState(1);

  // Card filters
  const [cardSearch, setCardSearch] = useState("");
  const [cardClass, setCardClass] = useState("");
  const [cardSection, setCardSection] = useState("");
  const [cardStatus, setCardStatus] = useState("ALL");

  // Modals
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assignClass, setAssignClass] = useState("");
  const [assignSection, setAssignSection] = useState("");
  const [assignStudentId, setAssignStudentId] = useState("");
  const [assignCardId, setAssignCardId] = useState("");
  const [assignDate, setAssignDate] = useState(getTodayIso);
  const [assignError, setAssignError] = useState("");

  const [replaceTarget, setReplaceTarget] = useState(null);
  const [replaceNewCardId, setReplaceNewCardId] = useState("");
  const [replaceReason, setReplaceReason] = useState("Lost");
  const [replaceError, setReplaceError] = useState("");

  const today = getTodayIso();

  const summary = useMemo(() => {
    const assigned = cards.filter((c) => c.status === "ASSIGNED").length;
    const unassigned = cards.filter((c) => c.status === "UNASSIGNED").length;
    const entriesToday = logs.filter((l) => l.date === today && l.eventType === "ENTRY").length;
    const exitsToday = logs.filter((l) => l.date === today && l.eventType === "EXIT").length;
    return { assigned, unassigned, entriesToday, exitsToday };
  }, [cards, logs, today]);

  const unassignedCards = useMemo(() => cards.filter((c) => c.status === "UNASSIGNED"), [cards]);

  const filteredLogs = useMemo(() => {
    const q = logSearch.trim().toLowerCase();
    return logs.filter((l) => {
      if (logDate && l.date !== logDate) return false;
      if (logEvent !== "ALL" && l.eventType !== logEvent) return false;
      const stu = studentMap.get(String(l.studentId));
      if (logClass && stu?.className !== logClass) return false;
      if (logSection && stu?.section !== logSection) return false;
      if (q) {
        const hay = `${stu?.name || ""} ${stu?.admissionNo || ""} ${l.cardId}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [logs, studentMap, logDate, logEvent, logClass, logSection, logSearch]);

  const logTotalPages = Math.max(1, Math.ceil(filteredLogs.length / PAGE_SIZE));
  const safeLogPage = Math.min(logPage, logTotalPages);
  const logPageRows = filteredLogs.slice((safeLogPage - 1) * PAGE_SIZE, safeLogPage * PAGE_SIZE);

  useEffect(() => {
    setLogPage(1);
  }, [logSearch, logDate, logClass, logSection, logEvent]);

  const filteredCards = useMemo(() => {
    const q = cardSearch.trim().toLowerCase();
    return cards.filter((c) => {
      if (cardStatus !== "ALL" && c.status !== cardStatus) return false;
      const stu = c.studentId ? studentMap.get(String(c.studentId)) : null;
      if (cardClass && stu?.className !== cardClass) return false;
      if (cardSection && stu?.section !== cardSection) return false;
      if (q) {
        const hay = `${c.cardId} ${stu?.name || ""} ${stu?.admissionNo || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [cards, studentMap, cardStatus, cardClass, cardSection, cardSearch]);

  const assignSections = useMemo(
    () => classList.find((c) => c.name === assignClass)?.sections || [],
    [classList, assignClass]
  );

  const assignStudentOptions = useMemo(() => {
    return students.filter((s) => {
      if (assignClass && s.className !== assignClass) return false;
      if (assignSection && s.section !== assignSection) return false;
      return true;
    });
  }, [students, assignClass, assignSection]);

  const selectedAssignStudent = studentMap.get(String(assignStudentId)) || null;

  function openAssignModal(presetCardId = "") {
    setAssignCardId(presetCardId);
    setAssignClass("");
    setAssignSection("");
    setAssignStudentId("");
    setAssignDate(getTodayIso());
    setAssignError("");
    setAssignModalOpen(true);
  }

  function handleAssignSubmit(e) {
    e.preventDefault();
    setAssignError("");
    try {
      assignRfidCard({
        scope,
        cardId: assignCardId,
        studentId: assignStudentId,
        assignedDate: assignDate,
      });
      setAssignModalOpen(false);
      setToast(`Assigned card ${assignCardId.trim().toUpperCase()} successfully.`);
    } catch (err) {
      setAssignError(err.message);
    }
  }

  function handleReplaceSubmit(e) {
    e.preventDefault();
    setReplaceError("");
    try {
      replaceRfidCard({
        scope,
        existingCardId: replaceTarget.cardId,
        newCardId: replaceNewCardId,
        reason: replaceReason,
      });
      setReplaceTarget(null);
      setReplaceNewCardId("");
      setToast(`Replaced card ${replaceTarget.cardId} successfully.`);
    } catch (err) {
      setReplaceError(err.message);
    }
  }

  function handleSimulateScan(e) {
    e.preventDefault();
    setSimError("");
    try {
      const { entry, student } = simulateRfidScan({
        scope,
        cardId: simCardId,
        eventType: simEvent,
        studentLookup: (id) => studentMap.get(String(id)) || null,
      });
      const statusMsg =
        entry.attendanceStatus === "CONFLICT"
          ? " (conflict flagged for review)"
          : entry.attendanceStatus === "ON_LEAVE"
          ? " (student on approved leave)"
          : "";
      setToast(`${entry.eventType === "ENTRY" ? "Entry" : "Exit"} recorded for ${student.name} at ${entry.time}${statusMsg}.`);
    } catch (err) {
      setSimError(err.message);
    }
  }

  const logSections = classList.find((c) => c.name === logClass)?.sections || [];
  const cardSections = classList.find((c) => c.name === cardClass)?.sections || [];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 24 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            RFID Attendance
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            {branchName} · Academic Year {yearName}
          </p>
        </div>

        <Button variant="primary" icon={<Plus size={16} />} onClick={() => openAssignModal("")}>
          Assign Card
        </Button>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 12 }}>
        {[
          { label: "Assigned Cards", value: summary.assigned, bg: "var(--primary-soft)", color: "var(--primary)", Icon: UserCheck, onClick: () => { setTab("CARDS"); setCardStatus("ASSIGNED"); } },
          { label: "Unassigned Cards", value: summary.unassigned, bg: "var(--warning-bg)", color: "var(--warning)", Icon: CreditCard, onClick: () => { setTab("CARDS"); setCardStatus("UNASSIGNED"); } },
          { label: "Entries Today", value: summary.entriesToday, bg: "#DCFCE7", color: "#15803D", Icon: LogIn, onClick: () => { setTab("LOGS"); setLogDate(today); setLogEvent("ENTRY"); } },
          { label: "Exits Today", value: summary.exitsToday, bg: "#FEE2E2", color: "#DC2626", Icon: LogOut, onClick: () => { setTab("LOGS"); setLogDate(today); setLogEvent("EXIT"); } },
        ].map(({ label, value, bg, color, Icon, onClick }) => (
          <button
            key={label}
            type="button"
            className="ps-kpi-card clickable"
            onClick={onClick}
            style={{ cursor: "pointer", padding: "16px 18px", alignItems: "center" }}
          >
            <div>
              <div style={{ fontSize: 13, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</div>
              <div style={{ fontSize: 28, fontWeight: 700, marginTop: 3, color: "var(--heading)", lineHeight: 1.15 }}>
                {value}
              </div>
            </div>
            <div className="ps-kpi-icon" style={{ background: bg, color, width: 42, height: 42 }}>
              <Icon size={20} />
            </div>
          </button>
        ))}
      </div>

      {/* Internal Tabs */}
      <div style={{ display: "inline-flex", gap: 6, background: "#E2E8F0", padding: 4, borderRadius: 10, width: "fit-content" }}>
        {[
          { id: "LOGS", label: "Entry & Exit Logs" },
          { id: "CARDS", label: "Card Management" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            style={{
              border: 0,
              borderRadius: 7,
              padding: "7px 16px",
              fontSize: 13.5,
              fontWeight: 600,
              cursor: "pointer",
              background: tab === t.id ? "#FFFFFF" : "transparent",
              color: tab === t.id ? "var(--heading)" : "var(--text-secondary)",
              boxShadow: tab === t.id ? "0 1px 3px rgba(15,23,42,0.1)" : "none",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "LOGS" ? (
        <>
          {/* Compact RFID Scan Simulator */}
          <section className="ps-card" style={{ padding: "12px 16px", background: "#F8FBFF", borderColor: "var(--primary-light)" }}>
            <form
              onSubmit={handleSimulateScan}
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <ScanLine size={18} style={{ color: "var(--primary)" }} />
                <strong style={{ fontSize: 14, color: "var(--heading)" }}>Scan Simulator</strong>
                <span style={{ fontSize: 11, fontWeight: 700, padding: "2px 7px", borderRadius: 999, background: "#DBEAFE", color: "#1D4ED8" }}>
                  Demo
                </span>
              </div>

              <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", flex: 1, justifyContent: "flex-end" }}>
                <Input
                  aria-label="RFID Card ID"
                  value={simCardId}
                  onChange={(e) => setSimCardId(e.target.value)}
                  placeholder="Enter Card ID (e.g. RF-1001)"
                  style={{ width: 195 }}
                />

                <div style={{ display: "inline-flex", background: "#E2E8F0", padding: 3, borderRadius: 8 }}>
                  {["ENTRY", "EXIT"].map((ev) => (
                    <button
                      key={ev}
                      type="button"
                      onClick={() => setSimEvent(ev)}
                      style={{
                        border: 0,
                        borderRadius: 6,
                        padding: "5px 12px",
                        fontSize: 12.5,
                        fontWeight: 600,
                        cursor: "pointer",
                        background: simEvent === ev ? (ev === "ENTRY" ? "#15803D" : "#DC2626") : "transparent",
                        color: simEvent === ev ? "#FFFFFF" : "var(--text-secondary)",
                      }}
                    >
                      {ev === "ENTRY" ? "Entry" : "Exit"}
                    </button>
                  ))}
                </div>

                <Button type="submit" variant="primary" size="sm" icon={<ScanLine size={14} />}>
                  Simulate Scan
                </Button>
              </div>
            </form>
            {simError && (
              <div style={{ marginTop: 8, fontSize: 12.5, fontWeight: 600, color: "#B91C1C", display: "flex", alignItems: "center", gap: 6 }}>
                <AlertTriangle size={14} /> {simError}
              </div>
            )}
          </section>

          {/* Logs Filters & Table */}
          <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: 12, borderBottom: "1px solid var(--border)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: 8, alignItems: "center" }}>
              <div style={{ position: "relative" }}>
                <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
                <Input value={logSearch} onChange={(e) => setLogSearch(e.target.value)} placeholder="Search student, adm, card..." style={{ paddingLeft: 30 }} />
              </div>
              <Input type="date" aria-label="Log date" value={logDate} onChange={(e) => setLogDate(e.target.value)} />
              <Select value={logClass} onChange={(e) => { setLogClass(e.target.value); setLogSection(""); }}>
                <option value="">All Classes</option>
                {classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
              </Select>
              <Select value={logSection} onChange={(e) => setLogSection(e.target.value)} disabled={!logClass}>
                <option value="">All Sections</option>
                {logSections.map((s) => <option key={s} value={s}>Sec {s}</option>)}
              </Select>
              <Select value={logEvent} onChange={(e) => setLogEvent(e.target.value)}>
                <option value="ALL">All Events</option>
                <option value="ENTRY">Entry</option>
                <option value="EXIT">Exit</option>
              </Select>
              <Button size="sm" variant="ghost" icon={<RotateCcw size={13} />} onClick={() => { setLogSearch(""); setLogDate(today); setLogClass(""); setLogSection(""); setLogEvent("ALL"); }}>
                Reset Filters
              </Button>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                <thead>
                  <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                    <th style={{ textAlign: "left", padding: "11px 16px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Student Name</th>
                    <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Class &amp; Section</th>
                    <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>RFID Card ID</th>
                    <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Event</th>
                    <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Time</th>
                    <th style={{ textAlign: "left", padding: "11px 16px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Attendance Status</th>
                  </tr>
                </thead>
                <tbody>
                  {logPageRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ padding: "32px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                        No RFID scan logs match the selected filters.
                      </td>
                    </tr>
                  ) : (
                    logPageRows.map((log) => {
                      const stu = studentMap.get(String(log.studentId));
                      const stTone =
                        log.attendanceStatus === "PRESENT"
                          ? "blue"
                          : log.attendanceStatus === "CONFLICT"
                          ? "red"
                          : log.attendanceStatus === "ON_LEAVE"
                          ? "amber"
                          : "neutral";
                      return (
                        <tr key={log.id} style={{ borderBottom: "1px solid var(--border)" }}>
                          <td style={{ padding: "10px 16px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                              {stu?.photoUrl ? (
                                <img src={stu.photoUrl} alt={stu.name} style={{ width: 32, height: 32, borderRadius: "9999px", objectFit: "cover" }} />
                              ) : (
                                <span style={{ width: 32, height: 32, borderRadius: "9999px", background: stu?.avatarBg || "#DBEAFE", color: stu?.avatarColor || "#1D4ED8", display: "grid", placeItems: "center", fontSize: 11.5, fontWeight: 700 }}>
                                  {stu?.initials || "?"}
                                </span>
                              )}
                              <div>
                                <strong style={{ color: "var(--heading)", display: "block" }}>{stu?.name || "Unknown Student"}</strong>
                                <span style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>{stu?.admissionNo || "—"}</span>
                              </div>
                            </div>
                          </td>
                          <td style={{ padding: "10px 12px" }}>{stu ? `${stu.className} - ${stu.section}` : "—"}</td>
                          <td style={{ padding: "10px 12px", fontFamily: "monospace", fontWeight: 600 }}>{log.cardId}</td>
                          <td style={{ padding: "10px 12px" }}>
                            <StatusBadge tone={log.eventType === "ENTRY" ? "success" : "red"}>
                              {log.eventType === "ENTRY" ? "Entry" : "Exit"}
                            </StatusBadge>
                          </td>
                          <td style={{ padding: "10px 12px", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>{log.time}</td>
                          <td style={{ padding: "10px 16px" }}>
                            <StatusBadge tone={stTone}>
                              {log.attendanceStatus === "PRESENT" ? "Present" : log.attendanceStatus === "ON_LEAVE" ? "On Leave" : log.attendanceStatus === "CONFLICT" ? "Conflict Review" : log.attendanceStatus}
                            </StatusBadge>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 16px", borderTop: "1px solid var(--border)", background: "var(--surface-secondary)", fontSize: 12.5, color: "var(--text-secondary)" }}>
              <span>{filteredLogs.length} matching log{filteredLogs.length === 1 ? "" : "s"}</span>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <Button size="sm" variant="secondary" disabled={safeLogPage <= 1} icon={<ChevronLeft size={13} />} onClick={() => setLogPage((p) => Math.max(1, p - 1))}>Prev</Button>
                <span>{safeLogPage} / {logTotalPages}</span>
                <Button size="sm" variant="secondary" disabled={safeLogPage >= logTotalPages} onClick={() => setLogPage((p) => Math.min(logTotalPages, p + 1))}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>Next <ChevronRight size={13} /></span>
                </Button>
              </div>
            </div>
          </section>
        </>
      ) : (
        /* Card Management Tab */
        <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
          <div style={{ padding: 12, borderBottom: "1px solid var(--border)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8, alignItems: "center" }}>
            <div style={{ position: "relative" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <Input value={cardSearch} onChange={(e) => setCardSearch(e.target.value)} placeholder="Search card ID or student..." style={{ paddingLeft: 30 }} />
            </div>
            <Select value={cardClass} onChange={(e) => { setCardClass(e.target.value); setCardSection(""); }}>
              <option value="">All Classes</option>
              {classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
            </Select>
            <Select value={cardSection} onChange={(e) => setCardSection(e.target.value)} disabled={!cardClass}>
              <option value="">All Sections</option>
              {cardSections.map((s) => <option key={s} value={s}>Sec {s}</option>)}
            </Select>
            <Select value={cardStatus} onChange={(e) => setCardStatus(e.target.value)}>
              <option value="ALL">All Statuses</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="UNASSIGNED">Unassigned</option>
              <option value="DEACTIVATED">Deactivated</option>
              <option value="LOST">Lost</option>
            </Select>
            <Button size="sm" variant="ghost" icon={<RotateCcw size={13} />} onClick={() => { setCardSearch(""); setCardClass(""); setCardSection(""); setCardStatus("ALL"); }}>
              Reset Filters
            </Button>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                  <th style={{ textAlign: "left", padding: "11px 16px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>RFID Card ID</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Student Name</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Admission No.</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Class &amp; Section</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Assigned Date</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Card Status</th>
                  <th style={{ textAlign: "right", padding: "11px 16px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredCards.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: "32px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                      No RFID cards match the selected filters.
                    </td>
                  </tr>
                ) : (
                  filteredCards.map((c) => {
                    const stu = c.studentId ? studentMap.get(String(c.studentId)) : null;
                    const tone = c.status === "ASSIGNED" ? "success" : c.status === "UNASSIGNED" ? "blue" : c.status === "LOST" ? "red" : "neutral";
                    return (
                      <tr key={c.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "10px 16px", fontFamily: "monospace", fontWeight: 700, color: "var(--heading)" }}>{c.cardId}</td>
                        <td style={{ padding: "10px 12px" }}>{stu ? stu.name : "—"}</td>
                        <td style={{ padding: "10px 12px", color: "var(--text-secondary)" }}>{stu?.admissionNo || "—"}</td>
                        <td style={{ padding: "10px 12px" }}>{stu ? `${stu.className} - ${stu.section}` : "—"}</td>
                        <td style={{ padding: "10px 12px", color: "var(--text-secondary)" }}>{c.assignedDate || "—"}</td>
                        <td style={{ padding: "10px 12px" }}>
                          <StatusBadge tone={tone}>
                            {c.status.charAt(0) + c.status.slice(1).toLowerCase()}
                          </StatusBadge>
                        </td>
                        <td style={{ padding: "10px 16px", textAlign: "right" }}>
                          <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                            {c.status === "ASSIGNED" && (
                              <>
                                <Button size="sm" variant="secondary" icon={<RefreshCw size={12} />} onClick={() => { setReplaceTarget(c); setReplaceNewCardId(""); setReplaceReason("Lost"); setReplaceError(""); }}>
                                  Replace
                                </Button>
                                <Button size="sm" variant="ghost" icon={<UserX size={12} />} onClick={() => { unassignRfidCard(c.cardId); setToast(`Unassigned card ${c.cardId}.`); }}>
                                  Unassign
                                </Button>
                                <Button size="sm" variant="ghost" icon={<AlertTriangle size={12} color="#DC2626" />} onClick={() => { markRfidCardLost(c.cardId); setToast(`Marked card ${c.cardId} as Lost.`); }}>
                                  Lost
                                </Button>
                              </>
                            )}
                            {c.status === "UNASSIGNED" && (
                              <>
                                <Button size="sm" variant="primary" icon={<Plus size={12} />} onClick={() => openAssignModal(c.cardId)}>
                                  Assign
                                </Button>
                                <Button size="sm" variant="ghost" icon={<ShieldOff size={12} />} onClick={() => { deactivateRfidCard(c.cardId); setToast(`Deactivated card ${c.cardId}.`); }}>
                                  Deactivate
                                </Button>
                              </>
                            )}
                            {(c.status === "DEACTIVATED" || c.status === "LOST") && (
                              <Button size="sm" variant="secondary" icon={<RefreshCw size={12} />} onClick={() => { reactivateRfidCard(c.cardId); setToast(`Reactivated card ${c.cardId} to pool.`); }}>
                                Reactivate
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Assign Card Modal */}
      {assignModalOpen && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setAssignModalOpen(false); }}>
          <form className="ps-modal" onSubmit={handleAssignSubmit} style={{ maxWidth: 500, width: "94vw", display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>Assign RFID Card</h2>
              <Button size="sm" type="button" variant="ghost" icon={<X size={16} />} onClick={() => setAssignModalOpen(false)} />
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>Class</span>
                <Select value={assignClass} onChange={(e) => { setAssignClass(e.target.value); setAssignSection(""); setAssignStudentId(""); }}>
                  <option value="">All Classes</option>
                  {classList.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                </Select>
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>Section</span>
                <Select value={assignSection} onChange={(e) => { setAssignSection(e.target.value); setAssignStudentId(""); }} disabled={!assignClass}>
                  <option value="">All Sections</option>
                  {assignSections.map((s) => <option key={s} value={s}>Sec {s}</option>)}
                </Select>
              </label>
            </div>

            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 600 }}>Select Student *</span>
              <Select value={assignStudentId} onChange={(e) => setAssignStudentId(e.target.value)} required>
                <option value="">Choose enrolled active student</option>
                {assignStudentOptions.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.admissionNo} · {s.className}-{s.section})
                  </option>
                ))}
              </Select>
            </label>

            {selectedAssignStudent && (
              <div style={{ display: "flex", alignItems: "center", gap: 10, padding: 10, borderRadius: 8, background: "var(--primary-soft)", border: "1px solid var(--primary-light)" }}>
                <span style={{ width: 38, height: 38, borderRadius: "9999px", background: selectedAssignStudent.avatarBg, color: selectedAssignStudent.avatarColor, display: "grid", placeItems: "center", fontWeight: 700, fontSize: 13 }}>
                  {selectedAssignStudent.initials}
                </span>
                <div style={{ fontSize: 12.5 }}>
                  <strong style={{ display: "block", color: "var(--heading)" }}>{selectedAssignStudent.name}</strong>
                  <span style={{ color: "var(--text-secondary)" }}>
                    {selectedAssignStudent.admissionNo} · Roll {selectedAssignStudent.rollNo || "—"} · {selectedAssignStudent.className}-{selectedAssignStudent.section}
                  </span>
                </div>
              </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>RFID Card ID *</span>
                <Input list="unassigned-rfid-list" value={assignCardId} onChange={(e) => setAssignCardId(e.target.value)} placeholder="e.g. RF-1004" required />
                <datalist id="unassigned-rfid-list">
                  {unassignedCards.map((u) => <option key={u.id} value={u.cardId} />)}
                </datalist>
              </label>
              <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <span style={{ fontSize: 12, fontWeight: 600 }}>Assignment Date</span>
                <Input type="date" value={assignDate} onChange={(e) => setAssignDate(e.target.value)} />
              </label>
            </div>

            {assignError && <div style={{ color: "#B91C1C", fontSize: 12.5, fontWeight: 600 }}>{assignError}</div>}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button type="button" variant="secondary" onClick={() => setAssignModalOpen(false)}>Cancel</Button>
              <Button type="submit" variant="primary">Assign Card</Button>
            </div>
          </form>
        </div>
      )}

      {/* Replace Card Modal */}
      {replaceTarget && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setReplaceTarget(null); }}>
          <form className="ps-modal" onSubmit={handleReplaceSubmit} style={{ maxWidth: 460, width: "94vw", display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)" }}>Replace RFID Card</h2>
              <Button size="sm" type="button" variant="ghost" icon={<X size={16} />} onClick={() => setReplaceTarget(null)} />
            </div>

            <div style={{ fontSize: 13, color: "var(--text-secondary)", background: "#F8FAFC", padding: 10, borderRadius: 8, border: "1px solid var(--border)" }}>
              Student: <strong style={{ color: "var(--heading)" }}>{studentMap.get(String(replaceTarget.studentId))?.name || "—"}</strong><br />
              Existing Card: <strong style={{ fontFamily: "monospace" }}>{replaceTarget.cardId}</strong>
            </div>

            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 600 }}>New RFID Card ID *</span>
              <Input value={replaceNewCardId} onChange={(e) => setReplaceNewCardId(e.target.value)} placeholder="e.g. RF-2001" required />
            </label>

            <label style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 600 }}>Replacement Reason</span>
              <Select value={replaceReason} onChange={(e) => setReplaceReason(e.target.value)}>
                <option value="Lost">Lost</option>
                <option value="Damaged">Damaged</option>
                <option value="Other">Other</option>
              </Select>
            </label>

            {replaceError && <div style={{ color: "#B91C1C", fontSize: 12.5, fontWeight: 600 }}>{replaceError}</div>}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button type="button" variant="secondary" onClick={() => setReplaceTarget(null)}>Cancel</Button>
              <Button type="submit" variant="primary">Confirm Replace</Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
