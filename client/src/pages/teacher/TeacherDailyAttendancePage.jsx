import React, { useEffect, useMemo, useState } from "react";
import { ShieldAlert, UserX } from "lucide-react";
import DailyAttendancePage from "../attendance/DailyAttendancePage.jsx";
import { MOCK_ACADEMIC_YEARS, MOCK_BRANCHES, MOCK_SCHOOL } from "../../data/mockDemoData.js";
import { subscribeClassTeacherStore } from "../../data/classTeacherStore.js";
import { canMarkDailyAttendance, getTeacherAccessContext } from "../../data/teacherAccessService.js";
import { DEFAULT_TEACHER_SCOPE } from "../../data/teacherIdentityService.js";

/**
 * Lightweight Teacher Portal wrapper around the shared Admin DailyAttendancePage.
 * Reuses the exact same UI, calculations, holiday checks, approved-leave handling,
 * and ps_student_attendance_v1 store — zero duplicate attendance logic.
 */
export default function TeacherDailyAttendancePage({ teacher, accessContext = null }) {
  const [ctVersion, setCtVersion] = useState(0);
  useEffect(() => subscribeClassTeacherStore(() => setCtVersion((v) => v + 1)), []);

  const scope = useMemo(
    () => ({
      schoolId: accessContext?.schoolId || teacher?.schoolId || DEFAULT_TEACHER_SCOPE.schoolId,
      branchId: accessContext?.branchId || teacher?.branchId || DEFAULT_TEACHER_SCOPE.branchId,
      academicYearId: accessContext?.academicYearId || teacher?.academicYearId || DEFAULT_TEACHER_SCOPE.academicYearId,
    }),
    [
      accessContext?.schoolId,
      accessContext?.branchId,
      accessContext?.academicYearId,
      teacher?.schoolId,
      teacher?.branchId,
      teacher?.academicYearId,
    ]
  );

  const context = useMemo(() => {
    void ctVersion;
    const tid = teacher?.teacherId || accessContext?.teacherId || "";
    if (!tid) return null;
    return getTeacherAccessContext(tid, scope);
  }, [teacher?.teacherId, accessContext?.teacherId, scope, ctVersion]);

  const activeSchool = useMemo(
    () => ({ ...MOCK_SCHOOL, id: scope.schoolId }),
    [scope.schoolId]
  );
  const activeBranch = useMemo(
    () => MOCK_BRANCHES.find((b) => b.id === scope.branchId) || { id: scope.branchId, name: "Main Campus" },
    [scope.branchId]
  );
  const activeYear = useMemo(
    () => MOCK_ACADEMIC_YEARS.find((y) => y.id === scope.academicYearId) || { id: scope.academicYearId, name: "2026-2027" },
    [scope.academicYearId]
  );

  if (!context?.operationalAllowed) {
    return (
      <div className="tda-state-card" role="alert">
        <div className="tda-state-icon tda-danger"><ShieldAlert size={22} /></div>
        <div>
          <h1>Daily Attendance unavailable</h1>
          <p>{context?.deniedReasons?.join(" ") || "Active teacher access is required to mark daily attendance."}</p>
        </div>
        <style>{stateStyles}</style>
      </div>
    );
  }

  const allowedSections = context.classTeacherResponsibilities || [];
  if (allowedSections.length === 0) {
    return (
      <div className="tda-state-card" role="status">
        <div className="tda-state-icon tda-info"><UserX size={22} /></div>
        <div>
          <h1>Daily Attendance</h1>
          <p>You are not currently assigned as a Class Teacher.</p>
        </div>
        <style>{stateStyles}</style>
      </div>
    );
  }

  return (
    <DailyAttendancePage
      activeSchool={activeSchool}
      activeBranch={activeBranch}
      activeYear={activeYear}
      allowedSections={allowedSections}
      actorName={context.displayName || teacher?.displayName || context.teacherId}
      canMarkSection={(className, sectionName) => canMarkDailyAttendance(context, className, sectionName)}
      subtitle="Mark and manage daily attendance for your assigned class."
      preventFutureDate
      attendanceSource="TEACHER_DAILY_WEB"
    />
  );
}

const stateStyles = `
.tda-state-card{background:#fff;border:1px solid var(--border);border-radius:12px;padding:24px;display:flex;align-items:flex-start;gap:14px}
.tda-state-icon{width:44px;height:44px;border-radius:10px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.tda-danger{background:#FEE2E2;color:#B91C1C}
.tda-info{background:#EFF6FF;color:#1D4ED8}
.tda-state-card h1{margin:0;font-size:20px;font-weight:700;color:var(--heading)}
.tda-state-card p{margin:4px 0 0;font-size:13.5px;color:#475569}
`;
