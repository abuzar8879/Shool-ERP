import { getDevelopmentTeacherContext, getTeacherIdentityContext, DEFAULT_TEACHER_SCOPE } from "./teacherIdentityService.js";
import { isDevelopmentTeacherPortalPath } from "./teacherPortalRoute.js";

/** Shared resolver used by App routing and TeacherPortalPage initialization. */
export function resolveTeacherPortalIdentity({
  pathname = "",
  isDevelopment = false,
  demoMode = false,
  teacherIdentity = null,
  scope = DEFAULT_TEACHER_SCOPE,
} = {}) {
  const teacherId = teacherIdentity?.teacherId || teacherIdentity?.id || "";
  if (teacherId) return getTeacherIdentityContext(teacherId, scope);
  if (demoMode && isDevelopment && isDevelopmentTeacherPortalPath(pathname, isDevelopment)) {
    return getDevelopmentTeacherContext(scope);
  }
  return null;
}
