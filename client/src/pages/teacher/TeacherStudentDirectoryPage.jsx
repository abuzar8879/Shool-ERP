import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  BookOpen,
  CalendarCheck,
  Eye,
  GraduationCap,
  LayoutGrid,
  List,
  RotateCcw,
  Search,
  ShieldAlert,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import {
  Button,
  Input,
  Pagination,
  SearchableSelect,
  SideDrawer,
  StatusBadge,
} from "../../components/ui/index.js";
import { MOCK_ACADEMIC_YEARS } from "../../data/mockDemoData.js";
import { subscribeStudentStore } from "../../data/studentDirectoryStore.js";
import { subscribeAllocationStore } from "../../data/subjectTeacherAllocationStore.js";
import { subscribeAttendanceStore } from "../../data/studentAttendanceStore.js";
import { subscribeAssignmentStore } from "../../data/assignmentStore.js";
import { subscribeQuizStore } from "../../data/quizStore.js";
import { subscribeLearningContentStore } from "../../data/learningContentStore.js";
import { getTeacherAccessContext } from "../../data/teacherAccessService.js";
import { DEFAULT_TEACHER_SCOPE } from "../../data/teacherIdentityService.js";
import {
  filterTeacherStudents,
  getStudentAcademicOverviewForTeacher,
  getStudentAttendanceOverviewForTeacher,
  getTeacherDirectoryStudents,
  getTeacherStudentSummary,
} from "../../data/teacherStudentDirectoryService.js";

const PAGE_SIZE_OPTIONS = [10, 25, 50, 100];

function StudentAvatar({ student, size = 34 }) {
  if (student.photoUrl) {
    return (
      <img
        src={student.photoUrl}
        alt={student.name}
        className="tsd-avatar-img"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className="tsd-avatar"
      style={{
        width: size,
        height: size,
        background: student.avatarBg,
        color: student.avatarColor,
        fontSize: Math.max(11, Math.round(size * 0.36)),
      }}
    >
      {student.initials}
    </span>
  );
}

function attendanceTone(status) {
  if (status === "Present") return "success";
  if (status === "Absent") return "red";
  if (status === "Late" || status === "Half Day") return "amber";
  if (status === "On Leave") return "purple";
  return "neutral";
}

function formatDate(iso) {
  if (!iso) return "—";
  return new Date(`${String(iso).slice(0, 10)}T12:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function TeacherStudentDirectoryPage({ teacher, accessContext = null }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [storeVersion, setStoreVersion] = useState(0);
  const [viewMode, setViewMode] = useState("list");
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState(
    accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId
  );
  const [classFilter, setClassFilter] = useState("ALL");
  const [sectionFilter, setSectionFilter] = useState("ALL");
  const [genderFilter, setGenderFilter] = useState("ALL");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);
  const [profileStudentId, setProfileStudentId] = useState(null);
  const [profileTab, setProfileTab] = useState("info");
  const [attendanceMonth, setAttendanceMonth] = useState("");

  useEffect(() => {
    const bump = () => setStoreVersion((v) => v + 1);
    const unsubs = [
      subscribeStudentStore(bump),
      subscribeAllocationStore(bump),
      subscribeAttendanceStore(bump),
      subscribeAssignmentStore(bump),
      subscribeQuizStore(bump),
      subscribeLearningContentStore(bump),
    ];
    return () => unsubs.forEach((fn) => fn && fn());
  }, []);

  const baseScope = useMemo(
    () => ({
      schoolId: accessContext?.schoolId || teacher?.schoolId || DEFAULT_TEACHER_SCOPE.schoolId,
      branchId: accessContext?.branchId || teacher?.branchId || DEFAULT_TEACHER_SCOPE.branchId,
      academicYearId: yearFilter || DEFAULT_TEACHER_SCOPE.academicYearId,
    }),
    [
      accessContext?.schoolId,
      accessContext?.branchId,
      teacher?.schoolId,
      teacher?.branchId,
      yearFilter,
    ]
  );

  const context = useMemo(() => {
    void storeVersion;
    const tid = teacher?.teacherId || accessContext?.teacherId || "";
    if (!tid) return null;
    return getTeacherAccessContext(tid, baseScope);
  }, [teacher?.teacherId, accessContext?.teacherId, baseScope, storeVersion]);

  const authorizedYears = useMemo(() => {
    const activeId = accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId;
    const yearObj = MOCK_ACADEMIC_YEARS.find((y) => y.id === activeId);
    return yearObj
      ? [{ value: yearObj.id, label: `${yearObj.name}${yearObj.isActive ? " · Active" : ""}` }]
      : [{ value: activeId, label: activeId }];
  }, [accessContext?.academicYearId, teacher?.academicYearId]);

  const yearName = useMemo(
    () => MOCK_ACADEMIC_YEARS.find((y) => y.id === baseScope.academicYearId)?.name || baseScope.academicYearId,
    [baseScope.academicYearId]
  );

  const allStudents = useMemo(() => {
    void storeVersion;
    return getTeacherDirectoryStudents(context, { yearName });
  }, [context, yearName, storeVersion]);

  // Apply validated URL query params (?class=...&section=...&student=...)
  useEffect(() => {
    if (!context?.operationalAllowed) return;
    const params = new URLSearchParams(location.search);
    const reqClass = params.get("class") || "";
    const reqSection = params.get("section") || "";
    const reqStudent = params.get("student") || "";

    const validClasses = new Set(context.allocations.map((a) => a.className));
    if (reqClass && validClasses.has(reqClass)) {
      setClassFilter(reqClass);
      const validSections = new Set(
        context.allocations.filter((a) => a.className === reqClass).map((a) => a.sectionName)
      );
      if (reqSection && validSections.has(reqSection)) {
        setSectionFilter(reqSection);
      }
    }
    if (reqStudent && allStudents.some((s) => s.id === reqStudent)) {
      setProfileStudentId(reqStudent);
      setProfileTab("info");
    }
  }, [location.search, context, allStudents]);

  const classOptions = useMemo(() => {
    const names = [...new Set((context?.allocations || []).map((a) => a.className))].sort((a, b) =>
      a.localeCompare(b, undefined, { numeric: true })
    );
    return [{ value: "ALL", label: "All Classes" }, ...names.map((c) => ({ value: c, label: c }))];
  }, [context]);

  const sectionOptions = useMemo(() => {
    const source =
      classFilter === "ALL"
        ? context?.allocations || []
        : (context?.allocations || []).filter((a) => a.className === classFilter);
    const names = [...new Set(source.map((a) => a.sectionName))].sort();
    return [{ value: "ALL", label: "All Sections" }, ...names.map((s) => ({ value: s, label: `Section ${s}` }))];
  }, [context, classFilter]);

  const genderOptions = [
    { value: "ALL", label: "All Genders" },
    { value: "Male", label: "Boys" },
    { value: "Female", label: "Girls" },
    { value: "Other", label: "Other / Unspecified" },
  ];

  const summary = useMemo(() => getTeacherStudentSummary(allStudents, context), [allStudents, context]);

  const filteredStudents = useMemo(
    () =>
      filterTeacherStudents(allStudents, {
        search,
        className: classFilter,
        section: sectionFilter,
        gender: genderFilter,
      }),
    [allStudents, search, classFilter, sectionFilter, genderFilter]
  );

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pagedStudents = filteredStudents.slice(startIdx, startIdx + pageSize);

  const profileStudent = useMemo(
    () => allStudents.find((s) => s.id === profileStudentId) || null,
    [allStudents, profileStudentId]
  );

  const attendanceOverview = useMemo(() => {
    void storeVersion;
    if (!profileStudent) return null;
    return getStudentAttendanceOverviewForTeacher(context, profileStudent, attendanceMonth);
  }, [context, profileStudent, attendanceMonth, storeVersion]);

  const academicOverview = useMemo(() => {
    void storeVersion;
    if (!profileStudent) return null;
    return getStudentAcademicOverviewForTeacher(context, profileStudent);
  }, [context, profileStudent, storeVersion]);

  const openProfile = (student, tab = "info") => {
    setProfileStudentId(student.id);
    setProfileTab(tab);
    setAttendanceMonth("");
  };

  const resetFilters = () => {
    setSearch("");
    setYearFilter(accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId);
    setClassFilter("ALL");
    setSectionFilter("ALL");
    setGenderFilter("ALL");
    setPage(1);
  };

  if (!context?.operationalAllowed) {
    return (
      <div className="tsd-page">
        <div className="tsd-denied-card">
          <div className="tsd-denied-icon">
            <ShieldAlert size={22} />
          </div>
          <div>
            <h1>Student Directory unavailable</h1>
            <p>{context?.deniedReasons?.join(" ") || "Active teacher access is required to view students."}</p>
          </div>
        </div>
        <style>{styles}</style>
      </div>
    );
  }

  const hasAllocations = (context.allocations || []).length > 0;
  const rangeStart = filteredStudents.length ? startIdx + 1 : 0;
  const rangeEnd = Math.min(startIdx + pageSize, filteredStudents.length);

  return (
    <div className="tsd-page">
      {/* Header */}
      <div className="tsd-header">
        <div>
          <h1>Student Directory</h1>
          <p>View students from your assigned classes and sections.</p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="tsd-kpi-grid">
        {[
          {
            key: "ALL",
            label: "Total Students",
            value: summary.total,
            icon: Users,
            bg: "#EFF6FF",
            color: "#1D4ED8",
            active: genderFilter === "ALL",
            onClick: () => { setGenderFilter("ALL"); setPage(1); },
          },
          {
            key: "Male",
            label: "Boys",
            value: summary.boys,
            icon: UserCheck,
            bg: "#DBEAFE",
            color: "#1E40AF",
            active: genderFilter === "Male",
            onClick: () => { setGenderFilter((g) => (g === "Male" ? "ALL" : "Male")); setPage(1); },
          },
          {
            key: "Female",
            label: "Girls",
            value: summary.girls,
            icon: Users,
            bg: "#F3E8FF",
            color: "#6D28D9",
            active: genderFilter === "Female",
            onClick: () => { setGenderFilter((g) => (g === "Female" ? "ALL" : "Female")); setPage(1); },
          },
          {
            key: "CLASSES",
            label: "Assigned Classes",
            value: summary.assignedClasses,
            icon: GraduationCap,
            bg: "#ECFDF5",
            color: "#047857",
            active: false,
            onClick: undefined,
          },
        ].map(({ key, label, value, icon: Icon, bg, color, active, onClick }) => (
          <div
            key={key}
            className={`tsd-kpi-card ${onClick ? "clickable" : ""} ${active && key !== "ALL" ? "active" : ""}`}
            onClick={onClick}
            role={onClick ? "button" : undefined}
            tabIndex={onClick ? 0 : undefined}
            onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } : undefined}
          >
            <div>
              <div className="tsd-kpi-label">{label}</div>
              <div className="tsd-kpi-value">{value}</div>
            </div>
            <div className="tsd-kpi-icon" style={{ background: bg, color }}>
              <Icon size={20} />
            </div>
          </div>
        ))}
      </div>

      {/* Filter Container */}
      <div className="tsd-filter-card">
        <div className="tsd-filter-grid">
          <div>
            <label htmlFor="tsd-search">Search Student</label>
            <div className="tsd-search-wrap">
              <Search size={14} className="tsd-search-icon" />
              <Input
                id="tsd-search"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Name, admission no., GR or roll no..."
                style={{ paddingLeft: 32 }}
              />
            </div>
          </div>
          <div>
            <label>Academic Year</label>
            <SearchableSelect
              ariaLabel="Academic Year"
              options={authorizedYears}
              value={yearFilter}
              onChange={(v) => { setYearFilter(v || authorizedYears[0]?.value || ""); setPage(1); }}
              placeholder="Academic Year"
            />
          </div>
          <div>
            <label>Class</label>
            <SearchableSelect
              ariaLabel="Class"
              options={classOptions}
              value={classFilter}
              onChange={(v) => { setClassFilter(v || "ALL"); setSectionFilter("ALL"); setPage(1); }}
              placeholder="All Classes"
            />
          </div>
          <div>
            <label>Section</label>
            <SearchableSelect
              ariaLabel="Section"
              options={sectionOptions}
              value={sectionFilter}
              onChange={(v) => { setSectionFilter(v || "ALL"); setPage(1); }}
              placeholder="All Sections"
            />
          </div>
          <div>
            <label>Gender</label>
            <SearchableSelect
              ariaLabel="Gender"
              options={genderOptions}
              value={genderFilter}
              onChange={(v) => { setGenderFilter(v || "ALL"); setPage(1); }}
              placeholder="All Genders"
            />
          </div>
          <Button variant="secondary" onClick={resetFilters} style={{ height: 38, whiteSpace: "nowrap" }}>
            <RotateCcw size={14} /> Reset Filters
          </Button>
        </div>
      </div>

      {/* Directory Content Card */}
      <div className="tsd-content-card">
        <div className="tsd-content-head">
          <div className="tsd-content-title">
            <strong>Student Directory</strong>
            <span className="tsd-count-text">
              {filteredStudents.length
                ? `Showing ${rangeStart}–${rangeEnd} of ${filteredStudents.length} student${filteredStudents.length === 1 ? "" : "s"}`
                : "Matching records: 0"}
            </span>
          </div>
          <div className="tsd-view-toggle" role="group" aria-label="View mode">
            <button
              type="button"
              className={viewMode === "list" ? "active" : ""}
              onClick={() => setViewMode("list")}
            >
              <List size={14} /> List View
            </button>
            <button
              type="button"
              className={viewMode === "card" ? "active" : ""}
              onClick={() => setViewMode("card")}
            >
              <LayoutGrid size={14} /> Card View
            </button>
          </div>
        </div>

        {!hasAllocations ? (
          <div className="tsd-empty-state">
            <div className="tsd-empty-icon"><GraduationCap size={22} /></div>
            <strong>No classes have been assigned to you yet.</strong>
          </div>
        ) : allStudents.length === 0 ? (
          <div className="tsd-empty-state">
            <div className="tsd-empty-icon"><Users size={22} /></div>
            <strong>No students are enrolled in your assigned classes.</strong>
          </div>
        ) : filteredStudents.length === 0 ? (
          <div className="tsd-empty-state">
            <div className="tsd-empty-icon"><Search size={20} /></div>
            <strong>No students match your filters.</strong>
          </div>
        ) : viewMode === "list" ? (
          <>
            <div className="tsd-table-wrap">
              <table className="tsd-table">
                <thead>
                  <tr>
                    <th style={{ width: 64 }}>Sr. No.</th>
                    <th>Student Name</th>
                    <th>Admission Number</th>
                    <th>GR Number</th>
                    <th>Class</th>
                    <th>Section</th>
                    <th>Roll Number</th>
                    <th>Gender</th>
                    <th>Status</th>
                    <th style={{ textAlign: "right" }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedStudents.map((stu, idx) => (
                    <tr key={stu.id}>
                      <td className="tsd-muted">{startIdx + idx + 1}</td>
                      <td>
                        <button
                          type="button"
                          className="tsd-student-link"
                          onClick={() => openProfile(stu, "info")}
                        >
                          <StudentAvatar student={stu} size={32} />
                          <span>{stu.name}</span>
                        </button>
                      </td>
                      <td className="tsd-mono">{stu.admissionNo}</td>
                      <td className="tsd-mono">{stu.grNumber}</td>
                      <td>{stu.className}</td>
                      <td>{stu.section}</td>
                      <td>{stu.rollNo}</td>
                      <td>{stu.gender}</td>
                      <td>
                        <StatusBadge tone={stu.status === "Active" ? "success" : "neutral"}>
                          {stu.status}
                        </StatusBadge>
                      </td>
                      <td style={{ textAlign: "right" }}>
                        <div className="tsd-row-actions">
                          <button
                            type="button"
                            className="tsd-icon-btn"
                            title="View Profile"
                            aria-label={`View profile for ${stu.name}`}
                            onClick={() => openProfile(stu, "info")}
                          >
                            <Eye size={14} />
                          </button>
                          <button
                            type="button"
                            className="tsd-icon-btn"
                            title="View Attendance"
                            aria-label={`View attendance for ${stu.name}`}
                            onClick={() => openProfile(stu, "attendance")}
                          >
                            <CalendarCheck size={14} />
                          </button>
                          <button
                            type="button"
                            className="tsd-icon-btn"
                            title="View Academic Progress"
                            aria-label={`View academic progress for ${stu.name}`}
                            onClick={() => navigate(`/teacher-portal/student-progress?student=${encodeURIComponent(stu.id)}&class=${encodeURIComponent(stu.className)}&section=${encodeURIComponent(stu.section)}`)}
                          >
                            <TrendingUp size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="tsd-pagination-wrap">
              <div className="tsd-page-size">
                <span>Rows per page:</span>
                <select
                  value={pageSize}
                  onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}
                >
                  {PAGE_SIZE_OPTIONS.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>
              <Pagination
                page={safePage}
                pageSize={pageSize}
                total={filteredStudents.length}
                onPageChange={setPage}
              />
            </div>
          </>
        ) : (
          <div className="tsd-card-grid">
            {pagedStudents.map((stu) => (
              <article key={stu.id} className="tsd-student-card">
                <div className="tsd-card-head">
                  <div className="tsd-card-id">
                    <StudentAvatar student={stu} size={40} />
                    <div>
                      <button
                        type="button"
                        className="tsd-card-name"
                        onClick={() => openProfile(stu, "info")}
                      >
                        {stu.name}
                      </button>
                      <span className="tsd-card-adm">{stu.admissionNo}</span>
                    </div>
                  </div>
                  <StatusBadge tone={stu.status === "Active" ? "success" : "neutral"}>
                    {stu.status}
                  </StatusBadge>
                </div>

                <div className="tsd-card-meta">
                  <div><span>Class</span><strong>{stu.className} - {stu.section}</strong></div>
                  <div><span>Roll No.</span><strong>{stu.rollNo}</strong></div>
                  <div><span>Gender</span><strong>{stu.gender}</strong></div>
                </div>

                <div className="tsd-card-actions">
                  <Button size="sm" variant="secondary" onClick={() => openProfile(stu, "info")}>
                    <Eye size={13} /> Profile
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => openProfile(stu, "attendance")}>
                    <CalendarCheck size={13} /> Attendance
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => navigate(`/teacher-portal/student-progress?student=${encodeURIComponent(stu.id)}&class=${encodeURIComponent(stu.className)}&section=${encodeURIComponent(stu.section)}`)}>
                    <TrendingUp size={13} /> Progress
                  </Button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Read-Only Student Profile Drawer */}
      <SideDrawer
        open={Boolean(profileStudent)}
        onClose={() => setProfileStudentId(null)}
        title={profileStudent ? profileStudent.name : "Student Profile"}
        subtitle={
          profileStudent
            ? `${profileStudent.admissionNo} · ${profileStudent.className} - ${profileStudent.section} · Roll ${profileStudent.rollNo}`
            : ""
        }
        width={540}
        footer={
          <div style={{ display: "flex", justifyContent: "flex-end", width: "100%" }}>
            <Button variant="secondary" onClick={() => setProfileStudentId(null)}>
              Close
            </Button>
          </div>
        }
      >
        {profileStudent && (
          <div className="tsd-drawer-body">
            {/* Profile Header Card */}
            <div className="tsd-profile-hero">
              <StudentAvatar student={profileStudent} size={52} />
              <div style={{ minWidth: 0, flex: 1 }}>
                <h3>{profileStudent.name}</h3>
                <p>
                  {profileStudent.admissionNo} · {profileStudent.className} - {profileStudent.section} · Roll {profileStudent.rollNo}
                </p>
              </div>
              <StatusBadge tone={profileStudent.status === "Active" ? "success" : "neutral"}>
                {profileStudent.status}
              </StatusBadge>
            </div>

            {/* Tabs (Parent Information hidden until explicit permission exists) */}
            <div className="tsd-drawer-tabs" role="tablist">
              {[
                { id: "info", label: "Student Information" },
                { id: "attendance", label: "Attendance" },
                { id: "academic", label: "Academic Overview" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={profileTab === tab.id}
                  className={profileTab === tab.id ? "active" : ""}
                  onClick={() => setProfileTab(tab.id)}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {profileTab === "info" && (
              <section className="tsd-drawer-section">
                <div className="tsd-info-grid">
                  <div><span>Student Name</span><strong>{profileStudent.name}</strong></div>
                  <div><span>Admission Number</span><strong>{profileStudent.admissionNo}</strong></div>
                  <div><span>GR Number</span><strong>{profileStudent.grNumber}</strong></div>
                  <div><span>Class</span><strong>{profileStudent.className}</strong></div>
                  <div><span>Section</span><strong>{profileStudent.section}</strong></div>
                  <div><span>Roll Number</span><strong>{profileStudent.rollNo}</strong></div>
                  <div><span>Gender</span><strong>{profileStudent.gender}</strong></div>
                  <div><span>Academic Year</span><strong>{profileStudent.yearName}</strong></div>
                  <div><span>House</span><strong>{profileStudent.house}</strong></div>
                  <div>
                    <span>Enrollment Status</span>
                    <div style={{ marginTop: 3 }}>
                      <StatusBadge tone={profileStudent.status === "Active" ? "success" : "neutral"}>
                        {profileStudent.status}
                      </StatusBadge>
                    </div>
                  </div>
                  <div style={{ gridColumn: "1 / -1" }}>
                    <span>Clubs</span>
                    <div className="tsd-club-list">
                      {profileStudent.clubs.length ? (
                        profileStudent.clubs.map((c) => (
                          <span key={c.id} className="tsd-club-pill">{c.name}</span>
                        ))
                      ) : (
                        <strong>No clubs assigned</strong>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            )}

            {profileTab === "attendance" && attendanceOverview && (
              <section className="tsd-drawer-section">
                <div className="tsd-att-head">
                  <h4>Attendance Summary</h4>
                  <input
                    type="month"
                    className="tsd-month-input"
                    value={attendanceMonth}
                    onChange={(e) => setAttendanceMonth(e.target.value)}
                    aria-label="Filter attendance by month"
                  />
                </div>
                <div className="tsd-att-grid">
                  <div><span>Working Days</span><strong>{attendanceOverview.summary.total}</strong></div>
                  <div><span>Present</span><strong style={{ color: "#15803D" }}>{attendanceOverview.summary.present}</strong></div>
                  <div><span>Absent</span><strong style={{ color: "#B91C1C" }}>{attendanceOverview.summary.absent}</strong></div>
                  <div><span>Late</span><strong style={{ color: "#C2410C" }}>{attendanceOverview.summary.late}</strong></div>
                  <div><span>On Leave</span><strong style={{ color: "#6D28D9" }}>{attendanceOverview.summary.onLeave}</strong></div>
                  <div>
                    <span>Attendance %</span>
                    <strong style={{ color: "#1D4ED8" }}>
                      {attendanceOverview.summary.percentage != null
                        ? `${attendanceOverview.summary.percentage}%`
                        : "—"}
                    </strong>
                  </div>
                </div>

                {attendanceOverview.records.length === 0 ? (
                  <div className="tsd-drawer-empty">
                    <CalendarCheck size={16} />
                    <span>No attendance records available.</span>
                  </div>
                ) : (
                  <div className="tsd-drawer-table-wrap">
                    <table className="tsd-drawer-table">
                      <thead>
                        <tr>
                          <th>Date</th>
                          <th>Period</th>
                          <th>Subject</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendanceOverview.records.map((rec) => (
                          <tr key={rec.id}>
                            <td>{formatDate(rec.date)}</td>
                            <td>{rec.period}</td>
                            <td>{rec.subjectName}</td>
                            <td><StatusBadge tone={attendanceTone(rec.status)}>{rec.status}</StatusBadge></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            )}

            {profileTab === "academic" && academicOverview && (
              <section className="tsd-drawer-section">
                <div className="tsd-acad-block">
                  <h4>Assigned Subjects</h4>
                  <div className="tsd-club-list">
                    {academicOverview.subjects.length ? (
                      academicOverview.subjects.map((sub) => (
                        <span key={sub.id} className="tsd-subject-pill">
                          {sub.name}{sub.code ? ` (${sub.code})` : ""}
                        </span>
                      ))
                    ) : (
                      <span className="tsd-muted">None</span>
                    )}
                  </div>
                </div>

                <div className="tsd-acad-grid">
                  <div><span>Total Assignments</span><strong>{academicOverview.assignments.total}</strong></div>
                  <div><span>Submitted</span><strong>{academicOverview.assignments.submitted}</strong></div>
                  <div><span>Pending</span><strong>{academicOverview.assignments.pending}</strong></div>
                  <div><span>Evaluated</span><strong>{academicOverview.assignments.evaluated}</strong></div>
                  <div><span>Quiz Attempts</span><strong>{academicOverview.quizzes.attempts}</strong></div>
                  <div>
                    <span>Quiz Performance</span>
                    <strong>
                      {academicOverview.quizzes.averagePercent != null
                        ? `${academicOverview.quizzes.averagePercent}%`
                        : "—"}
                    </strong>
                  </div>
                </div>

                <div className="tsd-learning-box">
                  <div className="tsd-learning-head">
                    <span><BookOpen size={14} /> Learning Material Progress</span>
                    <strong>
                      {academicOverview.learning.percent != null
                        ? `${academicOverview.learning.percent}%`
                        : "—"}
                    </strong>
                  </div>
                  <div className="tsd-progress-track">
                    <span style={{ width: `${academicOverview.learning.percent || 0}%` }} />
                  </div>
                  <small>
                    {academicOverview.learning.total > 0
                      ? `${academicOverview.learning.completed} of ${academicOverview.learning.total} materials completed`
                      : "No academic records available."}
                  </small>
                </div>
              </section>
            )}
          </div>
        )}
      </SideDrawer>

      <style>{styles}</style>
    </div>
  );
}

const styles = `
.tsd-page{display:flex;flex-direction:column;gap:16px;min-width:0;padding-bottom:24px;color:var(--text-primary)}
.tsd-header h1{margin:0;font-size:24px;font-weight:700;letter-spacing:-.02em;color:var(--heading)}
.tsd-header p{margin:4px 0 0;font-size:13px;color:var(--text-muted)}

.tsd-kpi-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
.tsd-kpi-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}
.tsd-kpi-card.clickable{cursor:pointer}
.tsd-kpi-card:hover{transform:translateY(-2px);border-color:#93C5FD;box-shadow:0 8px 18px rgba(29,78,216,.10)}
.tsd-kpi-card.active{border:1.5px solid #1D4ED8}
.tsd-kpi-label{font-size:12.5px;color:var(--text-muted);font-weight:500}
.tsd-kpi-value{font-size:24px;font-weight:700;color:var(--heading);margin-top:4px;line-height:1.2}
.tsd-kpi-icon{width:42px;height:42px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0}

.tsd-filter-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:14px}
.tsd-filter-grid{display:grid;grid-template-columns:minmax(220px,1.7fr) repeat(4,minmax(130px,1fr)) auto;gap:10px;align-items:end}
.tsd-filter-grid label{display:block;font-size:12px;font-weight:600;color:#475569;margin-bottom:4px}
.tsd-search-wrap{position:relative}
.tsd-search-icon{position:absolute;left:10px;top:50%;transform:translateY(-50%);color:#94A3B8;pointer-events:none}

.tsd-content-card{background:#fff;border:1px solid var(--border);border-radius:12px;overflow:hidden}
.tsd-content-head{padding:12px 16px;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.tsd-content-title{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
.tsd-content-title strong{font-size:14.5px;color:var(--heading)}
.tsd-count-text{font-size:12px;color:var(--text-muted)}

.tsd-view-toggle{display:inline-flex;padding:3px;border-radius:9px;background:#F1F5F9;border:1px solid var(--border)}
.tsd-view-toggle button{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:7px;border:0;font-size:12.5px;font-weight:600;cursor:pointer;background:transparent;color:#475569}
.tsd-view-toggle button.active{background:#fff;color:#1D4ED8;box-shadow:0 1px 2px rgba(15,23,42,.08)}

.tsd-table-wrap{overflow-x:auto}
.tsd-table{width:100%;border-collapse:collapse;font-size:13px;min-width:900px}
.tsd-table thead tr{background:#F8FAFC;border-bottom:1px solid var(--border);text-align:left;color:#475569}
.tsd-table th{padding:11px 12px;font-size:12px;font-weight:600;white-space:nowrap}
.tsd-table td{padding:10px 12px;border-bottom:1px solid var(--border);color:#334155;vertical-align:middle}
.tsd-table tbody tr:last-child td{border-bottom:0}
.tsd-table tbody tr:hover td{background:#F8FAFC}
.tsd-muted{color:#64748B}
.tsd-mono{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:12px;color:#475569}

.tsd-avatar{border-radius:999px;display:inline-flex;align-items:center;justify-content:center;font-weight:700;flex-shrink:0}
.tsd-avatar-img{border-radius:999px;object-fit:cover;flex-shrink:0;border:1px solid var(--border)}
.tsd-student-link{display:inline-flex;align-items:center;gap:9px;border:0;background:transparent;padding:0;color:var(--heading);font-weight:600;font-size:13px;cursor:pointer;text-align:left}
.tsd-student-link:hover{color:#1D4ED8}

.tsd-row-actions{display:inline-flex;align-items:center;gap:6px}
.tsd-icon-btn{width:30px;height:30px;border-radius:7px;border:1px solid var(--border);background:#fff;color:#1D4ED8;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:border-color .15s ease,background .15s ease}
.tsd-icon-btn:hover{border-color:#93C5FD;background:#EFF6FF}

.tsd-pagination-wrap{padding:10px 16px;border-top:1px solid var(--border);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px}
.tsd-page-size{display:flex;align-items:center;gap:8px;font-size:12.5px;color:#64748B}
.tsd-page-size select{height:32px;border-radius:7px;border:1px solid var(--border);padding:0 8px;font-size:12.5px;color:var(--heading);background:#fff}

.tsd-card-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:14px;padding:16px}
.tsd-student-card{border:1px solid var(--border);border-radius:12px;padding:14px;background:#fff;display:flex;flex-direction:column;gap:12px;transition:transform .16s ease,border-color .16s ease,box-shadow .16s ease}
.tsd-student-card:hover{transform:translateY(-2px);border-color:#93C5FD;box-shadow:0 8px 18px rgba(29,78,216,.10)}
.tsd-card-head{display:flex;justify-content:space-between;align-items:flex-start;gap:8px}
.tsd-card-id{display:flex;align-items:center;gap:10px;min-width:0}
.tsd-card-name{display:block;border:0;background:transparent;padding:0;font-size:14px;font-weight:700;color:var(--heading);cursor:pointer;text-align:left}
.tsd-card-name:hover{color:#1D4ED8}
.tsd-card-adm{display:block;font-size:12px;color:#64748B;margin-top:2px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.tsd-card-meta{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;background:#F8FAFC;border:1px solid var(--border);border-radius:9px;padding:8px 10px}
.tsd-card-meta span{display:block;font-size:11px;color:#64748B}
.tsd-card-meta strong{display:block;font-size:12.5px;font-weight:600;color:var(--heading);margin-top:2px}
.tsd-card-actions{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:auto}
.tsd-card-actions button{justify-content:center;padding-inline:5px;font-size:11.5px}

.tsd-empty-state{padding:44px 20px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center}
.tsd-empty-icon{width:46px;height:46px;border-radius:12px;background:#EFF6FF;color:#1D4ED8;display:flex;align-items:center;justify-content:center}
.tsd-empty-state strong{font-size:14px;color:var(--heading);font-weight:600}

.tsd-denied-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:24px;display:flex;align-items:flex-start;gap:14px}
.tsd-denied-icon{width:44px;height:44px;border-radius:10px;background:#FEE2E2;color:#B91C1C;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.tsd-denied-card h1{margin:0;font-size:19px;color:var(--heading)}
.tsd-denied-card p{margin:4px 0 0;font-size:13px;color:#475569}

.tsd-drawer-body{display:flex;flex-direction:column;gap:14px}
.tsd-profile-hero{display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid var(--border);border-radius:10px;background:#F8FAFC}
.tsd-profile-hero h3{margin:0;font-size:16px;font-weight:700;color:var(--heading)}
.tsd-profile-hero p{margin:3px 0 0;font-size:12px;color:#64748B}
.tsd-drawer-tabs{display:flex;gap:16px;border-bottom:1px solid var(--border)}
.tsd-drawer-tabs button{border:0;border-bottom:2px solid transparent;background:transparent;padding:0 0 9px;margin-bottom:-1px;font-size:12.5px;font-weight:600;color:#64748B;cursor:pointer}
.tsd-drawer-tabs button.active{color:#1D4ED8;border-bottom-color:#1D4ED8}
.tsd-drawer-section{background:#fff;border:1px solid var(--border);border-radius:10px;padding:14px}
.tsd-info-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.tsd-info-grid>div{background:#F8FAFC;border:1px solid var(--border);border-radius:8px;padding:9px 11px}
.tsd-info-grid span{display:block;font-size:11px;color:#64748B}
.tsd-info-grid strong{display:block;font-size:13px;color:var(--heading);margin-top:2px}
.tsd-club-list{display:flex;flex-wrap:wrap;gap:6px;margin-top:5px}
.tsd-club-pill{padding:3px 9px;border-radius:999px;background:#EFF6FF;color:#1D4ED8;border:1px solid #BFDBFE;font-size:12px;font-weight:600}
.tsd-subject-pill{padding:3px 9px;border-radius:999px;background:#EEF2FF;color:#4338CA;border:1px solid #C7D2FE;font-size:12px;font-weight:600}

.tsd-att-head{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-bottom:12px}
.tsd-att-head h4,.tsd-acad-block h4{margin:0;font-size:13.5px;font-weight:700;color:var(--heading)}
.tsd-month-input{height:34px;border-radius:7px;border:1px solid var(--border);padding:0 10px;font-size:12.5px;color:var(--heading)}
.tsd-att-grid,.tsd-acad-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}
.tsd-att-grid>div,.tsd-acad-grid>div{background:#F8FAFC;border:1px solid var(--border);border-radius:8px;padding:9px 10px;text-align:center}
.tsd-att-grid span,.tsd-acad-grid span{display:block;font-size:11px;color:#64748B}
.tsd-att-grid strong,.tsd-acad-grid strong{display:block;font-size:16px;font-weight:700;color:var(--heading);margin-top:2px}
.tsd-acad-block{margin-bottom:12px}
.tsd-learning-box{background:#F8FAFC;border:1px solid var(--border);border-radius:9px;padding:11px 12px}
.tsd-learning-head{display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:600;color:var(--heading)}
.tsd-learning-head span{display:inline-flex;align-items:center;gap:6px}
.tsd-progress-track{height:7px;background:#E2E8F0;border-radius:99px;overflow:hidden;margin:8px 0 6px}
.tsd-progress-track span{display:block;height:100%;background:#2563EB;border-radius:inherit}
.tsd-learning-box small{color:#64748B;font-size:11.5px}

.tsd-drawer-empty{display:flex;align-items:center;justify-content:center;gap:8px;padding:18px 12px;border:1px dashed var(--border);border-radius:8px;background:#F8FAFC;color:#64748B;font-size:12.5px}
.tsd-drawer-table-wrap{overflow-x:auto}
.tsd-drawer-table{width:100%;border-collapse:collapse;font-size:12.5px}
.tsd-drawer-table th{text-align:left;padding:8px 10px;background:#F8FAFC;border-bottom:1px solid var(--border);color:#475569;font-size:11.5px;font-weight:600}
.tsd-drawer-table td{padding:9px 10px;border-bottom:1px solid var(--border);color:#334155}
.tsd-drawer-table tbody tr:last-child td{border-bottom:0}

@media(max-width:1200px){
  .tsd-filter-grid{grid-template-columns:repeat(3,minmax(0,1fr))}
}
@media(max-width:960px){
  .tsd-kpi-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
  .tsd-filter-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:600px){
  .tsd-kpi-grid{gap:10px}
  .tsd-filter-grid{grid-template-columns:1fr}
  .tsd-att-grid,.tsd-acad-grid{grid-template-columns:repeat(2,1fr)}
  .tsd-info-grid{grid-template-columns:1fr}
  .tsd-card-actions{grid-template-columns:1fr}
}
@media(max-width:390px){
  .tsd-kpi-grid{grid-template-columns:1fr}
}
`;
