export function isDevelopmentTeacherPortalPath(pathname, isDevelopment) {
  return Boolean(isDevelopment && String(pathname || "").startsWith("/teacher-portal"));
}
