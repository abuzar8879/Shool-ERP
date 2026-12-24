export const DEFAULT_DOCUMENT_TEMPLATES = Object.freeze([
  { type: "Student Aadhaar Card", required: false, allowedFormats: ["pdf", "png", "jpg", "jpeg"] },
  { type: "Student Photo", required: true, allowedFormats: ["png", "jpg", "jpeg"] },
  { type: "Father Photo", required: true, allowedFormats: ["png", "jpg", "jpeg"] },
  { type: "Mother Photo", required: true, allowedFormats: ["png", "jpg", "jpeg"] },
  { type: "Birth Certificate", required: true, allowedFormats: ["pdf", "png", "jpg", "jpeg"] },
]);

export const DEFAULT_SYSTEM_ROLES = Object.freeze([
  { roleCode: "SCHOOL_ADMIN", roleName: "School Admin", isSystem: true },
  { roleCode: "PRINCIPAL", roleName: "Principal", isSystem: true },
  { roleCode: "ADMISSION_STAFF", roleName: "Admission Staff", isSystem: true },
  { roleCode: "ACCOUNTANT", roleName: "Accountant", isSystem: true },
  { roleCode: "PARENT", roleName: "Parent", isSystem: true },
  { roleCode: "STUDENT", roleName: "Student", isSystem: true },
]);

export const DEFAULT_PERMISSIONS = Object.freeze([
  { permissionCode: "DASHBOARD:VIEW", moduleCode: "DASHBOARD", submoduleCode: "OVERVIEW", action: "VIEW", scope: "SCHOOL" },
  { permissionCode: "SCHOOL_CONFIG:VIEW", moduleCode: "SCHOOL_CONFIG", submoduleCode: "STRUCTURE", action: "VIEW", scope: "BRANCH" },
  { permissionCode: "SCHOOL_CONFIG:ADD", moduleCode: "SCHOOL_CONFIG", submoduleCode: "STRUCTURE", action: "ADD", scope: "BRANCH" },
  { permissionCode: "SCHOOL_CONFIG:EDIT", moduleCode: "SCHOOL_CONFIG", submoduleCode: "STRUCTURE", action: "EDIT", scope: "BRANCH" },
  { permissionCode: "SCHOOL_CONFIG:DELETE", moduleCode: "SCHOOL_CONFIG", submoduleCode: "STRUCTURE", action: "DELETE", scope: "BRANCH" },
  { permissionCode: "USERS_ROLES:VIEW", moduleCode: "USERS_ROLES", submoduleCode: "ACCESS", action: "VIEW", scope: "SCHOOL" },
  { permissionCode: "USERS_ROLES:ADD", moduleCode: "USERS_ROLES", submoduleCode: "ACCESS", action: "ADD", scope: "SCHOOL" },
  { permissionCode: "USERS_ROLES:EDIT", moduleCode: "USERS_ROLES", submoduleCode: "ACCESS", action: "EDIT", scope: "SCHOOL" },
  { permissionCode: "ENQUIRY:VIEW", moduleCode: "ADMISSIONS", submoduleCode: "ENQUIRY", action: "VIEW", scope: "BRANCH" },
  { permissionCode: "ENQUIRY:ADD", moduleCode: "ADMISSIONS", submoduleCode: "ENQUIRY", action: "ADD", scope: "BRANCH" },
  { permissionCode: "ENQUIRY:EDIT", moduleCode: "ADMISSIONS", submoduleCode: "ENQUIRY", action: "EDIT", scope: "BRANCH" },
  { permissionCode: "ENQUIRY:DELETE", moduleCode: "ADMISSIONS", submoduleCode: "ENQUIRY", action: "DELETE", scope: "BRANCH" },
  { permissionCode: "APPLICATION:VIEW", moduleCode: "ADMISSIONS", submoduleCode: "APPLICATION", action: "VIEW", scope: "BRANCH" },
  { permissionCode: "APPLICATION:ADD", moduleCode: "ADMISSIONS", submoduleCode: "APPLICATION", action: "ADD", scope: "BRANCH" },
  { permissionCode: "APPLICATION:EDIT", moduleCode: "ADMISSIONS", submoduleCode: "APPLICATION", action: "EDIT", scope: "BRANCH" },
  { permissionCode: "APPLICATION:DELETE", moduleCode: "ADMISSIONS", submoduleCode: "APPLICATION", action: "DELETE", scope: "BRANCH" },
  { permissionCode: "APPLICATION:APPROVE", moduleCode: "ADMISSIONS", submoduleCode: "DECISION", action: "APPROVE", scope: "BRANCH" },
  { permissionCode: "APPLICATION:REJECT", moduleCode: "ADMISSIONS", submoduleCode: "DECISION", action: "REJECT", scope: "BRANCH" },
  { permissionCode: "DOCUMENT:VERIFY", moduleCode: "ADMISSIONS", submoduleCode: "DOCUMENT", action: "APPROVE", scope: "BRANCH" },
  { permissionCode: "FEE:VIEW", moduleCode: "ADMISSIONS", submoduleCode: "FEE", action: "VIEW", scope: "BRANCH" },
  { permissionCode: "FEE:COLLECT", moduleCode: "ADMISSIONS", submoduleCode: "FEE", action: "ADD", scope: "BRANCH" },
  { permissionCode: "FEE:REVERSE", moduleCode: "ADMISSIONS", submoduleCode: "FEE", action: "DELETE", scope: "BRANCH" },
  { permissionCode: "RECEIPT:PRINT", moduleCode: "ADMISSIONS", submoduleCode: "RECEIPT", action: "PRINT", scope: "BRANCH" },
  { permissionCode: "PORTAL_SELF:VIEW", moduleCode: "PORTAL", submoduleCode: "SELF", action: "VIEW", scope: "OWN" },
  { permissionCode: "PORTAL_SELF:EDIT", moduleCode: "PORTAL", submoduleCode: "SELF", action: "EDIT", scope: "OWN" },
]);

export const ROLE_PERMISSION_MAP = Object.freeze({
  SCHOOL_ADMIN: DEFAULT_PERMISSIONS.map((p) => p.permissionCode),
  PRINCIPAL: ["DASHBOARD:VIEW", "ENQUIRY:VIEW", "APPLICATION:VIEW", "APPLICATION:APPROVE", "APPLICATION:REJECT", "FEE:VIEW", "RECEIPT:PRINT"],
  ADMISSION_STAFF: ["DASHBOARD:VIEW", "ENQUIRY:VIEW", "ENQUIRY:ADD", "ENQUIRY:EDIT", "ENQUIRY:DELETE", "APPLICATION:VIEW", "APPLICATION:ADD", "APPLICATION:EDIT", "APPLICATION:DELETE", "DOCUMENT:VERIFY"],
  ACCOUNTANT: ["DASHBOARD:VIEW", "APPLICATION:VIEW", "FEE:VIEW", "FEE:COLLECT", "FEE:REVERSE", "RECEIPT:PRINT"],
  PARENT: ["PORTAL_SELF:VIEW", "PORTAL_SELF:EDIT", "RECEIPT:PRINT"],
  STUDENT: ["PORTAL_SELF:VIEW", "PORTAL_SELF:EDIT", "RECEIPT:PRINT"],
});
