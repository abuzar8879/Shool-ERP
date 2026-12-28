import { request } from "./api.js";
import { updateDemoApplication } from "../data/demoApplicationStore.js";

const pendingImports = new Map();

async function performLocalApplicationImport(localApp) {
  if (!localApp?.id || !localApp.applicantName || !localApp.academicYear || !localApp.className) {
    throw new Error("The local application is missing its student, year, or class details.");
  }
  const guardianInfo = localApp.parents?.father || {};
  const applicantFields = ["firstName", "middleName", "lastName", "regionalName", "dob", "gender", "placeOfBirth", "nationality", "religion", "category", "motherTongue", "bloodGroup", "aadhaarMasked", "apaarMasked", "studentMobile", "email", "medicalInfo", "medium", "admissionType"];
  const applicantData = Object.fromEntries(applicantFields.filter((key) => localApp[key] != null && String(localApp[key]).length <= 2000).map((key) => [key, String(localApp[key])]));
  for (const [key, value] of Object.entries({ correspondenceAddress: localApp.correspondenceAddress, permanentAddress: localApp.permanentAddress, previousEducation: localApp.previousEducation })) {
    if (value) applicantData[key] = JSON.stringify(value).slice(0, 2000);
  }
  const customFieldValues = Object.fromEntries(Object.entries(localApp.customFieldValues || {}).map(([key, value]) => [key, String(value ?? "").slice(0, 2000)]));
  const rawPhone = String(localApp.mobile || guardianInfo.mobile || "").replace(/\D/g, "");
  const phone = rawPhone.length === 10 ? rawPhone : "";
  const rawEmail = String(localApp.email || guardianInfo.email || "");
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) ? rawEmail : "";
  const imported = localApp.databaseBackedId
    ? { id: localApp.databaseBackedId, reference: localApp.applicationNo }
    : await request("/api/local-application-imports", { method: "POST", body: JSON.stringify({
      localId: localApp.id, reference: localApp.applicationNo || undefined,
      academicYearName: localApp.academicYear, className: localApp.className, sectionName: localApp.sectionName || "",
      applicantName: localApp.applicantName, applicantData,
      guardian: { name: localApp.guardianName || guardianInfo.name || "Guardian", phone, email, relationship: localApp.relationship || guardianInfo.relationship || "" },
      customFieldValues,
    }) });

  const persisted = await request(`/api/applications/${encodeURIComponent(imported.id)}`);
  const allowedTypes = persisted.rulesSnapshot?.documentTypes || [];
  for (const doc of localApp.documents || []) {
    if (!doc.name || !doc.dataUrl || !String(doc.dataUrl).startsWith("data:")) continue;
    const type = allowedTypes.find((item) => String(item).trim().toLowerCase() === String(doc.name).trim().toLowerCase()) || doc.name;
    const matchingDocs = (persisted.documents || []).filter((row) => row.typeSnapshot === type);
    const savedDoc = matchingDocs.length > 0 ? matchingDocs[matchingDocs.length - 1] : null;
    const localStatus = String(doc.status || "").toLowerCase();
    const localFileName = String(doc.fileName || "").trim();
    const savedFileName = savedDoc ? String(savedDoc.filePath || "").split(/[\\/]/).pop() : "";
    const isReuploadOfRejected = savedDoc && savedDoc.reviewStatus === "REJECTED" && localStatus !== "rejected";
    const isReplacedFile = savedDoc && localFileName && savedFileName && !savedFileName.endsWith(localFileName);
    const needsUpload = !savedDoc || isReuploadOfRejected || isReplacedFile;

    let activeDoc = savedDoc;
    if (needsUpload) {
      const encoded = String(doc.dataUrl).split(",").slice(1).join(",");
      if (!encoded) continue;
      activeDoc = await request(`/api/applications/${encodeURIComponent(imported.id)}/documents`, {
        method: "POST",
        body: JSON.stringify({ type, fileName: doc.fileName || `${doc.name}.jpg`, contentBase64: encoded }),
      });
      persisted.documents = [...(persisted.documents || []), activeDoc];
    }
    if (activeDoc?.reviewStatus === "PENDING" && (doc.verified || localStatus === "verified" || localStatus === "accepted")) {
      await request(`/api/documents/${encodeURIComponent(activeDoc.id)}/review`, { method: "PATCH", body: JSON.stringify({ reviewStatus: "APPROVED" }) });
    } else if (activeDoc?.reviewStatus === "PENDING" && localStatus === "rejected") {
      await request(`/api/documents/${encodeURIComponent(activeDoc.id)}/review`, { method: "PATCH", body: JSON.stringify({ reviewStatus: "REJECTED", remarks: doc.rejectionReason || "Previously rejected during document verification." }) });
    }
  }
  updateDemoApplication(localApp.id, { databaseBackedId: imported.id, documents: localApp.documents || [] });
  return await request(`/api/applications/${encodeURIComponent(imported.id)}`);
}

export function importLocalApplicationToDatabase(localApp) {
  const key = String(localApp?.id || "");
  if (pendingImports.has(key)) return pendingImports.get(key);
  const operation = performLocalApplicationImport(localApp).finally(() => pendingImports.delete(key));
  pendingImports.set(key, operation);
  return operation;
}
