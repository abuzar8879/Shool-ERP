import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  MoreVertical,
  Printer,
  RotateCcw,
  Search,
  Sparkles,
  UserCheck,
  UserMinus,
  Users,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  StatusBadge,
  ToastNotification,
} from "../components/ui/index.js";
import { getEnrolledStudents, subscribeStudentStore } from "../data/studentDirectoryStore.js";

const PAGE_SIZE_OPTIONS = [5, 10, 25, 50, 100];

export default function StudentDirectoryPage({ activeBranch, activeYear }) {
  const navigate = useNavigate();
  const [cardFilter, setCardFilter] = useState("ALL"); // ALL | ACTIVE | NEW | INACTIVE
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [genderFilter, setGenderFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [openMenuId, setOpenMenuId] = useState(null);
  const [toast, setToast] = useState("");
  const [storeTick, setStoreTick] = useState(0);
  const menuRef = useRef(null);

  useEffect(() => subscribeStudentStore(() => setStoreTick((t) => t + 1)), []);

  const allStudents = useMemo(() => getEnrolledStudents(), [storeTick]);

  // Close row three-dot menu on outside click
  useEffect(() => {
    if (!openMenuId) return;
    function onDocClick(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpenMenuId(null);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [openMenuId]);

  const classOptions = useMemo(() => {
    const set = new Set(allStudents.map((s) => s.className).filter(Boolean));
    return Array.from(set);
  }, [allStudents]);

  // Section dropdown depends on selected class
  const sectionOptions = useMemo(() => {
    const scoped = classFilter
      ? allStudents.filter((s) => s.className === classFilter)
      : allStudents;
    const set = new Set(scoped.map((s) => s.section).filter(Boolean));
    return Array.from(set).sort();
  }, [allStudents, classFilter]);

  useEffect(() => {
    if (sectionFilter && !sectionOptions.includes(sectionFilter)) {
      setSectionFilter("");
    }
  }, [sectionOptions, sectionFilter]);

  const counts = useMemo(() => {
    const total = allStudents.length;
    const active = allStudents.filter((s) => s.status === "Active").length;
    const newAdmissions = allStudents.filter((s) => s.isNewAdmission).length;
    const inactive = allStudents.filter((s) => s.status === "Inactive").length;
    return { total, active, newAdmissions, inactive };
  }, [allStudents]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allStudents.filter((s) => {
      if (cardFilter === "ACTIVE" && s.status !== "Active") return false;
      if (cardFilter === "INACTIVE" && s.status !== "Inactive") return false;
      if (cardFilter === "NEW" && !s.isNewAdmission) return false;
      if (classFilter && s.className !== classFilter) return false;
      if (sectionFilter && s.section !== sectionFilter) return false;
      if (genderFilter && s.gender !== genderFilter) return false;
      if (statusFilter && s.status !== statusFilter) return false;
      if (q) {
        const hay = `${s.name} ${s.admissionNo} ${s.rollNo} ${s.mobile} ${s.parentName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allStudents, cardFilter, search, classFilter, sectionFilter, genderFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pageRows = filteredStudents.slice(startIdx, startIdx + pageSize);

  useEffect(() => {
    setPage(1);
  }, [cardFilter, search, classFilter, sectionFilter, genderFilter, statusFilter, pageSize]);

  const hasFilters = Boolean(
    cardFilter !== "ALL" || search || classFilter || sectionFilter || genderFilter || statusFilter
  );

  function resetFilters() {
    setCardFilter("ALL");
    setSearch("");
    setClassFilter("");
    setSectionFilter("");
    setGenderFilter("");
    setStatusFilter("");
    setPage(1);
  }

  function handleExportProfile(student) {
    setOpenMenuId(null);
    const lines = [
      ["Field", "Value"],
      ["Student Name", student.name],
      ["Admission No.", student.admissionNo],
      ["Class", student.className],
      ["Section", student.section],
      ["Roll No.", student.rollNo],
      ["Gender", student.gender],
      ["Date of Birth", student.dob || "—"],
      ["Parent / Guardian", student.parentName],
      ["Mobile", student.mobile],
      ["Email", student.email || "—"],
      ["Address", student.address || "—"],
      ["Status", student.status],
    ];
    const csv = lines
      .map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${student.admissionNo}_${student.name.replace(/\s+/g, "_")}_profile.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setToast(`Exported profile for ${student.name}.`);
  }

  function handlePrintProfile(student) {
    setOpenMenuId(null);
    const esc = (v) =>
      String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const win = window.open("", "_blank", "width=760,height=680");
    if (!win) {
      setToast("Pop-up blocked. Please allow pop-ups to print profile.");
      return;
    }
    win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(student.name)} — Student Profile</title><style>
      body{font:14px/1.5 Arial,sans-serif;color:#1e293b;margin:28px;background:#fff}
      h1{margin:0;font-size:22px;color:#142d4e}
      .sub{color:#64748b;font-size:12.5px;margin:4px 0 20px}
      table{width:100%;border-collapse:collapse}
      td{padding:10px 12px;border:1px solid #cbd5e1;font-size:13.5px}
      td:first-child{width:34%;background:#f1f5f9;font-weight:700;color:#142d4e}
      @media print{body{margin:12mm}}
    </style></head><body>
      <h1>${esc(student.name)}</h1>
      <div class="sub">Admission No: ${esc(student.admissionNo)} · ${esc(activeBranch?.name || "Main Campus")} · Academic Year ${esc(activeYear?.name || "2026-2027")}</div>
      <table>
        <tr><td>Class &amp; Section</td><td>${esc(student.className)} — ${esc(student.section)}</td></tr>
        <tr><td>Roll Number</td><td>${esc(student.rollNo)}</td></tr>
        <tr><td>Gender</td><td>${esc(student.gender)}</td></tr>
        <tr><td>Date of Birth</td><td>${esc(student.dob || "—")}</td></tr>
        <tr><td>Parent / Guardian</td><td>${esc(student.parentName)}</td></tr>
        <tr><td>Mobile Number</td><td>${esc(student.mobile)}</td></tr>
        <tr><td>Email Address</td><td>${esc(student.email || "—")}</td></tr>
        <tr><td>Address</td><td>${esc(student.address || "—")}</td></tr>
        <tr><td>Status</td><td>${esc(student.status)}</td></tr>
      </table>
      <script>window.onload=function(){window.print();};</script>
    </body></html>`);
    win.document.close();
  }

  const summaryCards = [
    { id: "ALL", label: "Total Students", value: counts.total, bg: "var(--primary-soft)", color: "var(--primary)", border: "var(--primary)", Icon: Users },
    { id: "ACTIVE", label: "Active Students", value: counts.active, bg: "var(--success-bg)", color: "var(--success)", border: "var(--success)", Icon: UserCheck },
    { id: "NEW", label: "New Admissions", value: counts.newAdmissions, bg: "var(--indigo-bg)", color: "var(--indigo)", border: "var(--indigo)", Icon: Sparkles },
    { id: "INACTIVE", label: "Inactive Students", value: counts.inactive, bg: "var(--warning-bg)", color: "var(--warning)", border: "var(--warning)", Icon: UserMinus },
  ];

  const pageNumbers = useMemo(() => {
    const nums = [];
    for (let i = 1; i <= totalPages; i += 1) nums.push(i);
    return nums;
  }, [totalPages]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Page Header — intentionally no Add Student or bulk export buttons */}
      <div>
        <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
          Student Directory
        </h1>
        <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
          {activeBranch?.name || "Main Campus"} · Academic Year {activeYear?.name || "2026-2027"}
        </p>
      </div>

      {/* 4 Clickable Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 12 }}>
        {summaryCards.map(({ id, label, value, bg, color, border, Icon }) => {
          const isSelected = cardFilter === id;
          return (
            <button
              key={id}
              type="button"
              className="ps-kpi-card clickable"
              onClick={() => {
                setCardFilter(id);
                if (id === "ACTIVE") setStatusFilter("Active");
                else if (id === "INACTIVE") setStatusFilter("Inactive");
                else setStatusFilter("");
              }}
              style={{
                cursor: "pointer",
                padding: "18px 20px",
                minHeight: 90,
                alignItems: "center",
                borderColor: isSelected ? border : "var(--border)",
                boxShadow: isSelected ? `0 0 0 2px ${bg}, var(--shadow-md)` : "var(--shadow-sm)",
                background: isSelected ? "#F8FBFF" : "#ffffff",
              }}
            >
              <div>
                <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</div>
                <div style={{ fontSize: 30, fontWeight: 700, marginTop: 3, color: "var(--heading)", lineHeight: 1.15 }}>
                  {value}
                </div>
              </div>
              <div className="ps-kpi-icon" style={{ background: bg, color, width: 44, height: 44 }}>
                <Icon size={21} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Search & Filters */}
      <section className="ps-card" style={{ padding: 14 }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(165px, 1fr))", gap: 10, alignItems: "center" }}>
          <div style={{ position: "relative" }}>
            <Search size={15} style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, adm no., roll no. or mobile..."
              style={{ paddingLeft: 34 }}
            />
          </div>

          <Select aria-label="Filter by class" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
            <option value="">All Classes</option>
            {classOptions.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>

          <Select aria-label="Filter by section" value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)}>
            <option value="">All Sections</option>
            {sectionOptions.map((sec) => (
              <option key={sec} value={sec}>Section {sec}</option>
            ))}
          </Select>

          <Select aria-label="Filter by gender" value={genderFilter} onChange={(e) => setGenderFilter(e.target.value)}>
            <option value="">All Genders</option>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
          </Select>

          <Select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              const val = e.target.value;
              setStatusFilter(val);
              setCardFilter(val === "Active" ? "ACTIVE" : val === "Inactive" ? "INACTIVE" : "ALL");
            }}
          >
            <option value="">All Statuses</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </Select>

          {hasFilters && (
            <Button variant="ghost" size="sm" icon={<RotateCcw size={14} />} onClick={resetFilters}>
              Reset filters
            </Button>
          )}
        </div>
      </section>

      {/* Student Directory Table */}
      <section className="ps-card" style={{ padding: 0, overflow: "hidden" }}>
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
            <thead>
              <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                {["Student Name", "Admission No.", "Class", "Section", "Roll No.", "Parent Name", "Status", "Actions"].map((label, idx) => (
                  <th
                    key={label}
                    style={{
                      textAlign: idx === 7 ? "right" : idx === 2 || idx === 3 || idx === 4 ? "center" : "left",
                      padding: "12px 14px",
                      fontSize: 11.5,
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
              {pageRows.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: "38px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                    No enrolled students match the selected filters.
                  </td>
                </tr>
              ) : (
                pageRows.map((stu) => {
                  const menuOpen = openMenuId === stu.id;
                  return (
                    <tr key={stu.id} style={{ borderBottom: "1px solid var(--border)" }}>
                      <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                          {stu.photoUrl ? (
                            <img
                              src={stu.photoUrl}
                              alt={stu.name}
                              style={{ width: 34, height: 34, borderRadius: "999px", objectFit: "cover", border: "1px solid var(--border)", flexShrink: 0 }}
                            />
                          ) : (
                            <span
                              aria-hidden="true"
                              style={{
                                width: 34, height: 34, borderRadius: "999px",
                                background: stu.avatarBg, color: stu.avatarColor,
                                display: "grid", placeItems: "center",
                                fontSize: 12.5, fontWeight: 700, flexShrink: 0,
                              }}
                            >
                              {stu.initials}
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={() => navigate(`/workspace/students/profile/${encodeURIComponent(stu.id)}`)}
                            style={{ border: 0, background: "transparent", padding: 0, fontWeight: 600, color: "var(--heading)", cursor: "pointer", fontSize: 13.5 }}
                          >
                            {stu.name}
                          </button>
                        </div>
                      </td>
                      <td style={{ padding: "11px 14px", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums", whiteSpace: "nowrap" }}>{stu.admissionNo}</td>
                      <td style={{ padding: "11px 14px", textAlign: "center", whiteSpace: "nowrap" }}>{stu.className}</td>
                      <td style={{ padding: "11px 14px", textAlign: "center", fontWeight: 600 }}>{stu.section}</td>
                      <td style={{ padding: "11px 14px", textAlign: "center", fontVariantNumeric: "tabular-nums" }}>{stu.rollNo}</td>
                      <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>{stu.parentName}</td>
                      <td style={{ padding: "11px 14px", whiteSpace: "nowrap" }}>
                        <StatusBadge tone={stu.status === "Active" ? "success" : "red"}>
                          {stu.status}
                        </StatusBadge>
                      </td>
                      <td style={{ padding: "11px 14px", textAlign: "right", whiteSpace: "nowrap" }}>
                        <div style={{ display: "inline-flex", alignItems: "center", gap: 4, position: "relative" }} ref={menuOpen ? menuRef : null}>
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={<Eye size={13} />}
                            onClick={() => navigate(`/workspace/students/profile/${encodeURIComponent(stu.id)}`)}
                          >
                            View
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            icon={<Edit3 size={13} />}
                            onClick={() => navigate(`/workspace/students/edit/${encodeURIComponent(stu.id)}`)}
                          >
                            Edit
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`More actions for ${stu.name}`}
                            aria-haspopup="menu"
                            aria-expanded={menuOpen}
                            icon={<MoreVertical size={15} />}
                            onClick={() => setOpenMenuId(menuOpen ? null : stu.id)}
                          />
                          {menuOpen && (
                            <div
                              role="menu"
                              style={{
                                position: "absolute",
                                right: 0,
                                top: "calc(100% + 4px)",
                                minWidth: 165,
                                background: "#ffffff",
                                border: "1px solid var(--border)",
                                borderRadius: 9,
                                boxShadow: "var(--shadow-lg)",
                                padding: 5,
                                zIndex: 35,
                                display: "flex",
                                flexDirection: "column",
                                gap: 2,
                              }}
                            >
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => handleExportProfile(stu)}
                                style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", border: 0, borderRadius: 6, background: "transparent", color: "var(--heading)", fontSize: 13, fontWeight: 500, cursor: "pointer", textAlign: "left" }}
                                onMouseEnter={(e) => { e.currentTarget.style.background = "var(--primary-soft)"; }}
                                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                              >
                                <Download size={14} style={{ color: "var(--primary)" }} />
                                Export Profile
                              </button>
                              <button
                                type="button"
                                role="menuitem"
                                onClick={() => handlePrintProfile(stu)}
                                style={{ width: "100%", display: "flex", alignItems: "center", gap: 8, padding: "8px 10px", border: 0, borderRadius: 6, background: "transparent", color: "var(--heading)", fontSize: 13, fontWeight: 500, cursor: "pointer", textAlign: "left" }}
                                onMouseEnter={(e) => { e.currentTarget.style.background = "var(--primary-soft)"; }}
                                onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; }}
                              >
                                <Printer size={14} style={{ color: "var(--text-secondary)" }} />
                                Print Profile
                              </button>
                            </div>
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

        {/* Pagination Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            flexWrap: "wrap",
            padding: "12px 16px",
            borderTop: "1px solid var(--border)",
            background: "var(--surface-secondary)",
            fontSize: 13,
            color: "var(--text-secondary)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
            <span>
              {filteredStudents.length === 0
                ? "Showing 0 students"
                : `Showing ${startIdx + 1}–${Math.min(startIdx + pageSize, filteredStudents.length)} of ${filteredStudents.length} students`}
            </span>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span>Rows:</span>
              <Select
                aria-label="Records per page"
                value={String(pageSize)}
                onChange={(e) => setPageSize(Number(e.target.value))}
                style={{ width: 76, height: 32 }}
              >
                {PAGE_SIZE_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>{opt}</option>
                ))}
              </Select>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
            <Button
              size="sm"
              variant="secondary"
              disabled={safePage <= 1}
              icon={<ChevronLeft size={14} />}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            {pageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                aria-current={num === safePage ? "page" : undefined}
                style={{
                  minWidth: 32,
                  height: 32,
                  borderRadius: 7,
                  border: `1px solid ${num === safePage ? "var(--primary)" : "var(--border)"}`,
                  background: num === safePage ? "var(--primary)" : "#ffffff",
                  color: num === safePage ? "#ffffff" : "var(--heading)",
                  fontSize: 13,
                  fontWeight: num === safePage ? 700 : 500,
                  cursor: "pointer",
                }}
              >
                {num}
              </button>
            ))}
            <Button
              size="sm"
              variant="secondary"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                Next
                <ChevronRight size={14} />
              </span>
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
