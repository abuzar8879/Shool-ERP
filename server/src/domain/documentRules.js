export const STANDARD_DOCUMENTS = Object.freeze([
  { type: "Student Aadhaar card", required: false, kind: "certificate" },
  { type: "Student photo", required: true, kind: "photo" },
  { type: "Father photo", required: true, kind: "photo" },
  { type: "Mother photo", required: true, kind: "photo" },
  { type: "Birth certificate", required: true, kind: "certificate" },
]);

export const PHOTO_DOCUMENT_TYPES = new Set(
  STANDARD_DOCUMENTS.filter((item) => item.kind === "photo").map((item) => item.type),
);

export const OPTIONAL_DOCUMENT_TYPES = new Set(
  STANDARD_DOCUMENTS.filter((item) => !item.required).map((item) => item.type),
);

export function mergeDocumentRules(configuredTypes = []) {
  const seen = new Set();
  const documentTypes = [];
  const optionalDocumentTypes = [];
  for (const item of STANDARD_DOCUMENTS) {
    seen.add(item.type);
    documentTypes.push(item.type);
    if (!item.required) optionalDocumentTypes.push(item.type);
  }
  for (const raw of configuredTypes || []) {
    const type = String(raw || "").trim();
    if (!type || seen.has(type)) continue;
    seen.add(type);
    documentTypes.push(type);
  }
  return { documentTypes, optionalDocumentTypes };
}

export function requiredDocumentTypesFromRules(rules = {}) {
  const optional = new Set(rules?.optionalDocumentTypes || []);
  return (rules?.documentTypes || []).filter((type) => !optional.has(type));
}

export function isPhotoDocument(type) {
  return PHOTO_DOCUMENT_TYPES.has(type);
}
