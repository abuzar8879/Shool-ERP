import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  CalendarCheck,
  CalendarOff,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileBarChart,
  Pencil,
  RotateCcw,
  Save,
  UserCheck,
  UserMinus,
  UserX,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  SearchableSelect,
  Select,
} from "../../../components/ui/index.js";
import { MOCK_DEPARTMENTS, MOCK_STAFF } from "../../../data/hrmsMockData.js";

const STATUS_OPTS = [
  { code: "P", key: "Present", bg: "#DCFCE7", border: "#16A34A", color: "#15803D" },
  { code: "A", key: "Absent", bg: "#FEE2E2", border: "#DC2626", color: "#B91C1C" },
  { code: "L", key: "Late", bg: "#FFEDD5", border: "#EA580C", color: "#C2410C" },
  { code: "HD", key: "Half Day", bg: "#F3E8FF", border: "#9333EA", color: "#7E22CE" },
  { code: "OL", key: "On Leave", bg: "#FEF9C3", border: "#CA8A04", color: "#A16207" },
];

function shiftIsoDate(iso, days) {
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export default function StaffDailyAttendancePage({
  activeSchool = null,
  activeBranch = null,
  activeYear = null,
  academicYears = [],
  user = null,
  permissions = null,
}) {
  void activeSchool;
  void activeYear;
  void academicYears;
  void user;
  void permissions;

  const navigate = useNavigate();
  const todayIso = new Date().toISOString().slice(0, 10);
  const branchLabel = activeBranch?.name || "Main Campus";

  // Selection filters
  const [date, setDate] = useState(todayIso);
  const [deptFilter, setDeptFilter] = useState("");
  const [staffTypeFilter, setStaffTypeFilter] = useState("ALL");
  const [shiftFilter, setShiftFilter] = useState("ALL");
  const [loaded, setLoaded] = useState(true);

  // Table search & status filter
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");

  // Temporary React state pre-seeded with demo mock marks for UI preview
  const [marks, setMarks] = useState({
    "stf-101": "Present",
    "stf-102": "Late",
    "stf-103": "On Leave",
    "stf-104": "Half Day",
    "stf-106": "Present",
    "stf-107": "Absent",
  });
  const [times, setTimes] = useState({}); // { [staffId]: { in: "08:30", out: "15:30" } }
  const [reviewOpen, setReviewOpen] = useState(false);
  const [noticeModal, setNoticeModal] = useState(null); // { title, body }
  const [sessionSavedAt, setSessionSavedAt] = useState("");
  const [editMode, setEditMode] = useState(true);

  const deptOptions = useMemo(
    () => MOCK_DEPARTMENTS.map((d) => ({ value: d.name, label: d.name, subtitle: d.type })),
    []
  );

  // Staff list matching selection filters once loaded
  const loadedStaff = useMemo(() => {
    if (!loaded) return [];
    return MOCK_STAFF.filter((s) => {
      if (s.status !== "Active") return false;
      if (deptFilter && s.department !== deptFilter) return false;
      if (staffTypeFilter !== "ALL" && s.staffType !== staffTypeFilter) return false;
      if (shiftFilter !== "ALL" && s.workShift !== shiftFilter) return false;
      return true;
    });
  }, [loaded, deptFilter, staffTypeFilter, shiftFilter]);

  const counts = useMemo(() => {
    const c = { total: loadedStaff.length, Present: 0, Absent: 0, Late: 0, "Half Day": 0, "On Leave": 0, unmarked: 0 };
    loadedStaff.forEach((s) => {
      const st = marks[s.id];
      if (st && c[st] !== undefined) c[st] += 1;
      else c.unmarked += 1;
    });
    return c;
  }, [loadedStaff, marks]);

  const displayedStaff = useMemo(() => {
    const q = search.trim().toLowerCase();
    return loadedStaff.filter((s) => {
      const st = marks[s.id] || "Unmarked";
      if (statusFilter !== "ALL" && st !== statusFilter) return false;
      if (q && !`${s.name} ${s.employeeId}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [loadedStaff, marks, statusFilter, search]);

  const setStaffStatus = (id, status) => {
    if (!editMode) return;
    setMarks((prev) => ({ ...prev, [id]: status }));
  };

  const setStaffTime = (id, field, val) => {
    if (!editMode) return;
    setTimes((prev) => ({
      ...prev,
      [id]: { ...(prev[id] || { in: "08:30", out: "15:30" }), [field]: val },
    }));
  };

  const handleMarkAllPresent = () => {
    if (!loaded || !editMode) return;
    setMarks((prev) => {
      const next = { ...prev };
      displayedStaff.forEach((s) => {
        if (!next[s.id]) next[s.id] = "Present"; // Preserve existing marks & On Leave
      });
      return next;
    });
  };

  const handleResetChanges = () => {
    setMarks({});
    setTimes({});
    setStatusFilter("ALL");
    setSearch("");
    setSessionSavedAt("");
    setEditMode(true);
  };

  const handleConfirmPreview = () => {
    setReviewOpen(false);
    setSessionSavedAt(new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }));
    setEditMode(false);
    setNoticeModal({
      title: "UI Preview Only — Pending Backend",
      body: "Attendance changes were applied only to temporary session state for UI preview. No database record was created.",
    });
  };

  const exceptions = loadedStaff.filter((s) => ["Absent", "Late", "Half Day", "On Leave"].includes(marks[s.id]));

  const kpis = [
    { key: "ALL", label: "Total Staff", value: counts.total, bg: "#EFF6FF", color: "#1D4ED8", Icon: Users },
    { key: "Present", label: "Present", value: counts.Present, bg: "#DCFCE7", color: "#15803D", Icon: UserCheck },
    { key: "Absent", label: "Absent", value: counts.Absent, bg: "#FEE2E2", color: "#DC2626", Icon: UserX },
    { key: "Late", label: "Late", value: counts.Late, bg: "#FFEDD5", color: "#EA580C", Icon: Clock },
    { key: "Half Day", label: "Half Day", value: counts["Half Day"], bg: "#F3E8FF", color: "#7E22CE", Icon: UserMinus },
    { key: "On Leave", label: "On Leave", value: counts["On Leave"], bg: "#FEF9C3", color: "#CA8A04", Icon: CalendarOff },
  ];

  return (
    <div className="sda-page" style={{ display: "flex", flexDirection: "column", gap: 16, paddingBottom: 88 }}>
      <style>{`
        .sda-page .sda-kpi-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 12px; }
        .sda-page .sda-desktop-table { display: block; }
        .sda-page .sda-mobile-cards { display: none; flex-direction: column; gap: 10px; }
        .sda-page .sda-sticky-bar { position: sticky; bottom: 0; z-index: 20; background: #fff; border: 1px solid var(--border); border-radius: 12px; padding: 12px 16px; display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; box-shadow: 0 -4px 18px rgba(15,23,42,0.06); }
        @media (max-width: 1200px) { .sda-page .sda-kpi-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
        @media (max-width: 768px) {
          .sda-page .sda-desktop-table { display: none; }
          .sda-page .sda-mobile-cards { display: flex; }
        }
        @media (max-width: 560px) { .sda-page .sda-kpi-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
      `}</style>

      {/* Header */}
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            Daily Staff Attendance
          </h1>
          {sessionSavedAt && (
            <span style={{ fontSize: 11.5, fontWeight: 700, padding: "3px 9px", borderRadius: 99, background: "#DCFCE7", color: "#15803D" }}>
              Attendance Marked · {sessionSavedAt}
            </span>
          )}
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" onClick={() => navigate("/workspace/hrms/attendance/reports")}>
            <FileBarChart size={14} /> Attendance Reports
          </Button>
          {sessionSavedAt && !editMode && (
            <Button variant="secondary" onClick={() => setEditMode(true)}>
              <Pencil size={14} /> Edit Attendance
            </Button>
          )}
          <Button variant="primary" disabled={!loaded || !editMode || displayedStaff.length === 0} onClick={handleMarkAllPresent}>
            <CheckCheck size={14} /> Mark All Present
          </Button>
        </div>
      </div>

      {/* 6 Equal-Width Clickable Summary Cards */}
      <div className="sda-kpi-grid">
        {kpis.map((k) => {
          const active = statusFilter === k.key && k.key !== "ALL";
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => { setStatusFilter(k.key); }}
              style={{
                ...cardStyle,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                height: "100%",
                cursor: "pointer",
                textAlign: "left",
                border: active ? "2px solid #2563EB" : "1px solid var(--border)",
                background: active ? "#F8FAFF" : "#fff",
              }}
            >
              <div>
                <div style={{ fontSize: 11.5, fontWeight: 600, color: "var(--muted)" }}>{k.label}</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: "#0F172A", marginTop: 2 }}>{k.value}</div>
              </div>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: k.bg, color: k.color, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <k.Icon size={17} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Attendance Selection Card */}
      <div style={cardStyle}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}>
          <div>
            <label style={labelStyle}>Attendance Date</label>
            <div style={{ display: "flex", gap: 4, alignItems: "center" }}>
              <button type="button" title="Previous Day" style={iconBtnStyle} onClick={() => setDate((d) => shiftIsoDate(d, -1))}><ChevronLeft size={14} /></button>
              <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={{ width: 150 }} />
              <button type="button" title="Next Day" style={iconBtnStyle} onClick={() => setDate((d) => shiftIsoDate(d, 1))}><ChevronRight size={14} /></button>
              <Button variant="secondary" onClick={() => setDate(todayIso)}>Today</Button>
            </div>
          </div>
          <div style={{ minWidth: 140 }}>
            <label style={labelStyle}>Branch</label>
            <Input value={branchLabel} readOnly disabled />
          </div>
          <div style={{ minWidth: 185 }}>
            <label style={labelStyle}>Department</label>
            <SearchableSelect options={deptOptions} value={deptFilter} onChange={setDeptFilter} placeholder="All Departments" />
          </div>
          <div style={{ minWidth: 135 }}>
            <label style={labelStyle}>Staff Type</label>
            <Select value={staffTypeFilter} onChange={(e) => setStaffTypeFilter(e.target.value)}>
              <option value="ALL">All Staff</option>
              <option value="Teaching">Teaching</option>
              <option value="Non-Teaching">Non-Teaching</option>
            </Select>
          </div>
          <div style={{ minWidth: 125 }}>
            <label style={labelStyle}>Work Shift</label>
            <Select value={shiftFilter} onChange={(e) => setShiftFilter(e.target.value)}>
              <option value="ALL">All Shifts</option>
              <option value="Morning">Morning</option>
              <option value="Afternoon">Afternoon</option>
              <option value="General">General</option>
            </Select>
          </div>
          <Button variant="primary" onClick={() => { setLoaded(true); setEditMode(true); }}>
            <CalendarCheck size={14} /> Load Staff
          </Button>
        </div>
      </div>

      {/* Empty State Before Load */}
      {!loaded ? (
        <div style={{ ...cardStyle, textAlign: "center", padding: 56 }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 }}>
            <CalendarCheck size={38} color="#94A3B8" />
            <div style={{ fontSize: 15, fontWeight: 700, color: "#17365D" }}>
              Select a date and filters to load staff attendance.
            </div>
          </div>
        </div>
      ) : (
        <>
          {/* Table Search & Filter Bar */}
          <div style={{ ...cardStyle, display: "flex", flexWrap: "wrap", gap: 10, alignItems: "flex-end" }}>
            <div style={{ flex: "1 1 220px" }}>
              <label style={labelStyle}>Search Staff</label>
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by staff name or employee ID..." />
            </div>
            <div style={{ minWidth: 160 }}>
              <label style={labelStyle}>Attendance Status</label>
              <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="ALL">All Statuses</option>
                <option value="Present">Present</option>
                <option value="Absent">Absent</option>
                <option value="Late">Late</option>
                <option value="Half Day">Half Day</option>
                <option value="On Leave">On Leave</option>
                <option value="Unmarked">Unmarked</option>
              </Select>
            </div>
            <Button variant="secondary" onClick={() => { setSearch(""); setStatusFilter("ALL"); }}>
              <RotateCcw size={13} /> Reset Filters
            </Button>
          </div>

          {displayedStaff.length === 0 ? (
            <div style={{ ...cardStyle, textAlign: "center", padding: 48, color: "var(--muted)", fontSize: 14 }}>
              No staff members found.
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="sda-desktop-table" style={{ ...cardStyle, padding: 0, overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                  <thead>
                    <tr style={{ background: "#F8FAFC", textAlign: "left", color: "#475569", fontSize: 11.5, textTransform: "uppercase" }}>
                      <th style={thStyle}>Sr. No.</th>
                      <th style={thStyle}>Employee ID</th>
                      <th style={thStyle}>Staff Name</th>
                      <th style={thStyle}>Department</th>
                      <th style={thStyle}>Designation</th>
                      <th style={thStyle}>Work Shift</th>
                      <th style={thStyle}>Check-in</th>
                      <th style={thStyle}>Check-out</th>
                      <th style={{ ...thStyle, textAlign: "center" }}>Attendance Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {displayedStaff.map((s, idx) => {
                      const t = times[s.id] || { in: "08:30", out: "15:30" };
                      const sel = marks[s.id] || "";
                      return (
                        <tr key={s.id} style={{ borderTop: "1px solid var(--border)" }}>
                          <td style={tdStyle}>{idx + 1}</td>
                          <td style={{ ...tdStyle, fontWeight: 700, color: "#1D4ED8", whiteSpace: "nowrap" }}>{s.employeeId}</td>
                          <td style={tdStyle}>
                            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                              <div style={{ width: 34, height: 34, borderRadius: "50%", background: s.avatarBg, color: s.avatarColor, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, flexShrink: 0 }}>
                                {s.initials}
                              </div>
                              <div>
                                <div style={{ fontWeight: 600, color: "#0F172A", whiteSpace: "nowrap" }}>{s.name}</div>
                                <div style={{ fontSize: 11, color: "var(--muted)" }}>{s.staffType}</div>
                              </div>
                            </div>
                          </td>
                          <td style={tdStyle}>{s.department}</td>
                          <td style={tdStyle}>{s.designation}</td>
                          <td style={tdStyle}>{s.workShift}</td>
                          <td style={tdStyle}><Input type="time" disabled={!editMode} value={t.in} onChange={(e) => setStaffTime(s.id, "in", e.target.value)} style={{ width: 108, padding: "5px 6px" }} /></td>
                          <td style={tdStyle}><Input type="time" disabled={!editMode} value={t.out} onChange={(e) => setStaffTime(s.id, "out", e.target.value)} style={{ width: 108, padding: "5px 6px" }} /></td>
                          <td style={{ ...tdStyle, textAlign: "center", whiteSpace: "nowrap" }}>
                            <div style={{ display: "inline-flex", gap: 4 }}>
                              {STATUS_OPTS.map((opt) => {
                                const isSel = sel === opt.key;
                                return (
                                  <button
                                    key={opt.code}
                                    type="button"
                                    title={opt.key}
                                    disabled={!editMode}
                                    onClick={() => setStaffStatus(s.id, opt.key)}
                                    style={{
                                      minWidth: 32,
                                      height: 30,
                                      padding: "0 7px",
                                      borderRadius: 7,
                                      fontSize: 11.5,
                                      fontWeight: 700,
                                      cursor: editMode ? "pointer" : "not-allowed",
                                      border: isSel ? `1.5px solid ${opt.border}` : "1px solid #CBD5E1",
                                      background: isSel ? opt.bg : "#fff",
                                      color: isSel ? opt.color : "#475569",
                                    }}
                                  >
                                    {opt.code}
                                  </button>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Cards */}
              <div className="sda-mobile-cards">
                {displayedStaff.map((s) => {
                  const t = times[s.id] || { in: "08:30", out: "15:30" };
                  const sel = marks[s.id] || "";
                  return (
                    <div key={s.id} style={cardStyle}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
                        <div style={{ width: 38, height: 38, borderRadius: "50%", background: s.avatarBg, color: s.avatarColor, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 700, fontSize: 13 }}>{s.initials}</div>
                        <div>
                          <div style={{ fontWeight: 700, color: "#0F172A" }}>{s.name}</div>
                          <div style={{ fontSize: 11.5, color: "var(--muted)" }}>{s.employeeId} · {s.staffType}</div>
                        </div>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 10 }}>
                        <div><label style={labelStyle}>Check-in</label><Input type="time" disabled={!editMode} value={t.in} onChange={(e) => setStaffTime(s.id, "in", e.target.value)} /></div>
                        <div><label style={labelStyle}>Check-out</label><Input type="time" disabled={!editMode} value={t.out} onChange={(e) => setStaffTime(s.id, "out", e.target.value)} /></div>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 6 }}>
                        {STATUS_OPTS.map((opt) => {
                          const isSel = sel === opt.key;
                          return (
                            <button
                              key={opt.code}
                              type="button"
                              title={opt.key}
                              disabled={!editMode}
                              onClick={() => setStaffStatus(s.id, opt.key)}
                              style={{
                                height: 36,
                                borderRadius: 8,
                                fontSize: 12,
                                fontWeight: 700,
                                border: isSel ? `1.5px solid ${opt.border}` : "1px solid #CBD5E1",
                                background: isSel ? opt.bg : "#fff",
                                color: isSel ? opt.color : "#475569",
                              }}
                            >
                              {opt.code}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}

      {/* Sticky Bottom Summary Bar */}
      <div className="sda-sticky-bar">
        <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontSize: 13 }}>
          <span><strong>Total Staff:</strong> {counts.total}</span>
          <span style={{ color: "#15803D" }}><strong>Marked:</strong> {counts.total - counts.unmarked}</span>
          <span style={{ color: "#B45309" }}><strong>Unmarked:</strong> {counts.unmarked}</span>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="secondary" disabled={!loaded} onClick={handleResetChanges}>
            <RotateCcw size={14} /> Reset Changes
          </Button>
          <Button variant="secondary" disabled={!loaded} onClick={() => setReviewOpen(true)}>
            Review Attendance
          </Button>
          <Button variant="primary" disabled={!loaded || !editMode} onClick={() => setReviewOpen(true)}>
            <Save size={14} /> {sessionSavedAt ? "Update Attendance" : "Save Attendance"}
          </Button>
        </div>
      </div>

      {/* Review Attendance Modal */}
      {reviewOpen && (
        <div style={modalOverlayStyle} onClick={() => setReviewOpen(false)}>
          <div style={{ ...modalCardStyle, maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0, color: "#17365D", fontSize: 17 }}>Review Staff Attendance</h3>
              <button type="button" style={iconBtnStyle} onClick={() => setReviewOpen(false)}><X size={14} /></button>
            </div>
            <div style={{ fontSize: 12.5, color: "#475569", marginBottom: 12 }}>
              <strong>Date:</strong> {date} · <strong>Branch:</strong> {branchLabel} · <strong>Department:</strong> {deptFilter || "All"}
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: 8, marginBottom: 14 }}>
              {[
                ["Total", counts.total],
                ["Present", counts.Present],
                ["Absent", counts.Absent],
                ["Late", counts.Late],
                ["Half Day", counts["Half Day"]],
                ["On Leave", counts["On Leave"]],
                ["Unmarked", counts.unmarked],
              ].map(([k, v]) => (
                <div key={k} style={{ background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 8, padding: "8px 10px" }}>
                  <div style={{ fontSize: 11, color: "var(--muted)" }}>{k}</div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: "#0F172A" }}>{v}</div>
                </div>
              ))}
            </div>
            {exceptions.length > 0 && (
              <div style={{ border: "1px solid var(--border)", borderRadius: 8, maxHeight: 180, overflowY: "auto", marginBottom: 14 }}>
                {exceptions.map((s) => (
                  <div key={s.id} style={{ display: "flex", justifyContent: "space-between", padding: "7px 10px", fontSize: 12.5, borderBottom: "1px solid #F1F5F9" }}>
                    <span><strong>{s.name}</strong> ({s.employeeId})</span>
                    <span style={{ fontWeight: 700, color: "#17365D" }}>{marks[s.id]}</span>
                  </div>
                ))}
              </div>
            )}
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button variant="secondary" onClick={() => setReviewOpen(false)}>Back to Attendance</Button>
              <Button variant="primary" onClick={handleConfirmPreview}>Confirm Attendance</Button>
            </div>
          </div>
        </div>
      )}

      {/* Backend-pending Notice Modal */}
      {noticeModal && (
        <div style={modalOverlayStyle} onClick={() => setNoticeModal(null)}>
          <div style={{ ...modalCardStyle, maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: "0 0 8px", color: "#17365D" }}>{noticeModal.title}</h3>
            <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.55 }}>{noticeModal.body}</p>
            <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
              <Button variant="primary" onClick={() => setNoticeModal(null)}>Close</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const cardStyle = { background: "#fff", border: "1px solid var(--border)", borderRadius: 12, padding: 16 };
const labelStyle = { display: "block", fontSize: 11.5, fontWeight: 600, color: "var(--muted)", marginBottom: 4 };
const thStyle = { padding: "10px 12px", whiteSpace: "nowrap" };
const tdStyle = { padding: "10px 12px" };
const iconBtnStyle = { width: 32, height: 32, borderRadius: 7, border: "1px solid var(--border)", background: "#fff", display: "inline-flex", alignItems: "center", justifyContent: "center", cursor: "pointer" };
const modalOverlayStyle = { position: "fixed", inset: 0, background: "rgba(15,23,42,0.45)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 16 };
const modalCardStyle = { background: "#fff", borderRadius: 14, padding: 20, width: "100%", boxShadow: "0 20px 50px rgba(15,23,42,0.22)" };
