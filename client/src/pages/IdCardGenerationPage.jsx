import React, { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  Image,
  ImageOff,
  Printer,
  RotateCcw,
  Search,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import {
  Button,
  Input,
  Select,
  StatusBadge,
  StickyActionBar,
  ToastNotification,
} from "../components/ui/index.js";
import {
  getEnrolledStudents,
  subscribeStudentStore,
} from "../data/studentDirectoryStore.js";

const PAGE_SIZE = 8;

function escapeHtml(v) {
  return String(v ?? "").replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]
  );
}

function buildPrintableHtml({ cards, layout, schoolName, branchName, yearName, docTitle }) {
  const isHorizontal = layout === "HORIZONTAL";
  const cardW = isHorizontal ? "85.6mm" : "54mm";
  const cardH = isHorizontal ? "54mm" : "85.6mm";
  const cols = isHorizontal ? 2 : 3;

  const cardsHtml = cards
    .map((stu) => {
      const photoBlock = stu.photoUrl
        ? `<img class="photo" src="${escapeHtml(stu.photoUrl)}" alt="${escapeHtml(stu.name)}" />`
        : `<div class="photo placeholder">${escapeHtml(stu.initials)}</div>`;

      return `<div class="cut-wrap">
        <div class="id-card ${isHorizontal ? "horizontal" : "vertical"}">
          <div class="card-head">
            <img class="logo" src="/PS-LOGO-07-09-2020.webp" alt="School Logo" />
            <div class="school-meta">
              <div class="school-name">${escapeHtml(schoolName)}</div>
              <div class="branch-year">${escapeHtml(branchName)} · ${escapeHtml(yearName)}</div>
            </div>
          </div>
          <div class="card-body">
            ${photoBlock}
            <div class="info">
              <div class="stu-name">${escapeHtml(stu.name)}</div>
              <div class="row"><span>Adm No:</span><strong>${escapeHtml(stu.admissionNo)}</strong></div>
              <div class="row"><span>Class:</span><strong>${escapeHtml(stu.className)}${stu.section ? ` - ${escapeHtml(stu.section)}` : ""}</strong></div>
              <div class="row"><span>Roll No:</span><strong>${escapeHtml(stu.rollNo || "—")}</strong></div>
            </div>
          </div>
          <div class="card-foot">STUDENT IDENTITY CARD</div>
        </div>
      </div>`;
    })
    .join("");

  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<title>${escapeHtml(docTitle)}</title>
<style>
  @page { size: A4 portrait; margin: 10mm; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 0; font-family: Inter, Arial, sans-serif; background: #fff; color: #1e293b; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .sheet {
    display: grid;
    grid-template-columns: repeat(${cols}, ${cardW});
    gap: 6mm;
    justify-content: center;
    padding: 4mm 0;
  }
  .cut-wrap {
    padding: 1.5mm;
    border: 0.35mm dashed #94a3b8;
    border-radius: 2mm;
    break-inside: avoid;
    page-break-inside: avoid;
  }
  .id-card {
    width: ${cardW};
    height: ${cardH};
    border-radius: 2.5mm;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    border: 0.3mm solid #cbd5e1;
    background: linear-gradient(160deg, #ffffff 0%, #f1f6ff 100%);
  }
  .card-head {
    background: linear-gradient(135deg, #17365d 0%, #2563eb 100%);
    color: #fff;
    padding: 2.4mm 3mm;
    display: flex;
    align-items: center;
    gap: 2.2mm;
  }
  .logo {
    width: 7mm;
    height: 7mm;
    border-radius: 1.5mm;
    object-fit: contain;
    background: #fff;
    padding: 0.6mm;
    flex-shrink: 0;
  }
  .school-name { font-size: ${isHorizontal ? "9pt" : "7.5pt"}; font-weight: 800; line-height: 1.1; }
  .branch-year { font-size: ${isHorizontal ? "6.2pt" : "5.6pt"}; opacity: 0.9; margin-top: 0.5mm; }
  .card-body {
    flex: 1;
    padding: ${isHorizontal ? "3mm 3.5mm" : "3.5mm 3mm 2mm"};
    display: flex;
    flex-direction: ${isHorizontal ? "row" : "column"};
    align-items: center;
    gap: ${isHorizontal ? "3.5mm" : "2.5mm"};
  }
  .photo {
    width: ${isHorizontal ? "21mm" : "24mm"};
    height: ${isHorizontal ? "26mm" : "29mm"};
    border-radius: 1.8mm;
    object-fit: cover;
    border: 0.45mm solid #2563eb;
    flex-shrink: 0;
  }
  .photo.placeholder {
    display: flex;
    align-items: center;
    justify-content: center;
    background: #dbeafe;
    color: #17365d;
    font-size: 16pt;
    font-weight: 800;
  }
  .info { flex: 1; width: 100%; text-align: ${isHorizontal ? "left" : "center"}; }
  .stu-name { font-size: ${isHorizontal ? "10pt" : "9pt"}; font-weight: 800; color: #142d4e; margin-bottom: 1.8mm; line-height: 1.15; }
  .row { font-size: ${isHorizontal ? "7.4pt" : "7pt"}; margin: 0.9mm 0; display: flex; justify-content: ${isHorizontal ? "flex-start" : "center"}; gap: 1.5mm; color: #475569; }
  .row strong { color: #0f172a; }
  .card-foot {
    background: #17365d;
    color: #fff;
    text-align: center;
    font-size: 5.8pt;
    font-weight: 700;
    letter-spacing: 0.08em;
    padding: 1.5mm 2mm;
  }
</style>
</head>
<body>
  <div class="sheet">${cardsHtml}</div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;
}

export default function IdCardGenerationPage({ activeSchool, activeBranch, activeYear }) {
  const [storeTick, setStoreTick] = useState(0);
  useEffect(() => subscribeStudentStore(() => setStoreTick((t) => t + 1)), []);

  const [layout, setLayout] = useState("HORIZONTAL"); // HORIZONTAL | VERTICAL
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("");
  const [sectionFilter, setSectionFilter] = useState("");
  const [photoFilter, setPhotoFilter] = useState("ALL"); // ALL | READY | MISSING
  const [page, setPage] = useState(1);

  const activeStudents = useMemo(
    () => getEnrolledStudents().filter((s) => s.status === "Active"),
    [storeTick]
  );

  const [selectedIds, setSelectedIds] = useState(() =>
    getEnrolledStudents()
      .filter((s) => s.status === "Active")
      .slice(0, 3)
      .map((s) => s.id)
  );
  const [previewId, setPreviewId] = useState(() => activeStudents[0]?.id || "");
  const [missingWarnAction, setMissingWarnAction] = useState(null); // null | "PDF" | "PRINT"
  const [toast, setToast] = useState("");

  const schoolName = activeSchool?.name || "Greenwood Public School";
  const branchName = activeBranch?.name || "Main Campus";
  const yearName = activeYear?.name || "2026-2027";

  const classOptions = useMemo(
    () => Array.from(new Set(activeStudents.map((s) => s.className).filter(Boolean))),
    [activeStudents]
  );

  const sectionOptions = useMemo(() => {
    const scoped = classFilter
      ? activeStudents.filter((s) => s.className === classFilter)
      : activeStudents;
    return Array.from(new Set(scoped.map((s) => s.section).filter(Boolean))).sort();
  }, [activeStudents, classFilter]);

  useEffect(() => {
    if (sectionFilter && !sectionOptions.includes(sectionFilter)) setSectionFilter("");
  }, [sectionOptions, sectionFilter]);

  const counts = useMemo(() => {
    const total = activeStudents.length;
    const ready = activeStudents.filter((s) => Boolean(s.photoUrl)).length;
    const missing = total - ready;
    return { total, ready, missing, selected: selectedIds.length };
  }, [activeStudents, selectedIds]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeStudents.filter((s) => {
      if (classFilter && s.className !== classFilter) return false;
      if (sectionFilter && s.section !== sectionFilter) return false;
      if (photoFilter === "READY" && !s.photoUrl) return false;
      if (photoFilter === "MISSING" && s.photoUrl) return false;
      if (q && !s.name.toLowerCase().includes(q) && !s.admissionNo.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [activeStudents, classFilter, sectionFilter, photoFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filteredStudents.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageRows = filteredStudents.slice(startIdx, startIdx + PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [search, classFilter, sectionFilter, photoFilter]);

  // Live preview pool = selected students if any, otherwise filtered students
  const previewList = useMemo(() => {
    const selected = activeStudents.filter((s) => selectedIds.includes(s.id));
    if (selected.length > 0) return selected;
    return filteredStudents.length > 0 ? filteredStudents : activeStudents;
  }, [activeStudents, selectedIds, filteredStudents]);

  const previewIndex = Math.max(
    0,
    previewList.findIndex((s) => s.id === previewId)
  );
  const previewStudent = previewList[previewIndex] || activeStudents[0] || null;

  const allFilteredChecked =
    filteredStudents.length > 0 && filteredStudents.every((s) => selectedIds.includes(s.id));

  function toggleSelectAll() {
    if (allFilteredChecked) {
      setSelectedIds((prev) => prev.filter((id) => !filteredStudents.some((s) => s.id === id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...filteredStudents.map((s) => s.id)])));
    }
  }

  function toggleSelect(id) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    setPreviewId(id);
  }

  function goPrevPreview() {
    if (!previewList.length) return;
    const prevIdx = (previewIndex - 1 + previewList.length) % previewList.length;
    setPreviewId(previewList[prevIdx].id);
  }

  function goNextPreview() {
    if (!previewList.length) return;
    const nextIdx = (previewIndex + 1) % previewList.length;
    setPreviewId(previewList[nextIdx].id);
  }

  function executeOutput(cards, mode) {
    if (!cards.length) {
      setToast("No students selected for ID card generation.");
      return;
    }
    const classPart = (classFilter || "All_Classes").replace(/\s+/g, "_");
    const secPart = sectionFilter || "All";
    const docTitle = `Student_ID_Cards_${classPart}_${secPart}_${yearName}`;
    const html = buildPrintableHtml({
      cards,
      layout,
      schoolName,
      branchName,
      yearName,
      docTitle,
    });
    const win = window.open("", "_blank", "width=960,height=780");
    if (!win) {
      setToast("Pop-up blocked. Please allow pop-ups to print or save PDF.");
      return;
    }
    win.document.write(html);
    win.document.close();
    setToast(
      mode === "PDF"
        ? `Opened PDF print dialog for ${cards.length} card${cards.length === 1 ? "" : "s"} (${docTitle}.pdf).`
        : `Opened print sheet for ${cards.length} card${cards.length === 1 ? "" : "s"}.`
    );
  }

  function handleOutputRequest(mode) {
    const selected = activeStudents.filter((s) => selectedIds.includes(s.id));
    if (!selected.length) return;
    const missingCount = selected.filter((s) => !s.photoUrl).length;
    if (missingCount > 0) {
      setMissingWarnAction(mode);
      return;
    }
    executeOutput(selected, mode);
  }

  const selectedMissingCount = activeStudents.filter(
    (s) => selectedIds.includes(s.id) && !s.photoUrl
  ).length;

  const hasFilters = Boolean(search || classFilter || sectionFilter || photoFilter !== "ALL");

  const isHorizontal = layout === "HORIZONTAL";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 18, paddingBottom: 16 }}>
      <ToastNotification message={toast} onClose={() => setToast("")} />

      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.02em", color: "var(--heading)" }}>
            ID Card Generation
          </h1>
          <p style={{ margin: "4px 0 0", fontSize: 13.5, color: "var(--text-secondary)" }}>
            {branchName} · Academic Year {yearName}
          </p>
        </div>

        <div style={{ minWidth: 180 }}>
          <Select aria-label="Card layout" value={layout} onChange={(e) => setLayout(e.target.value)}>
            <option value="HORIZONTAL">Horizontal (Default)</option>
            <option value="VERTICAL">Vertical</option>
          </Select>
        </div>
      </div>

      {/* 4 Summary Cards */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(195px, 1fr))", gap: 12 }}>
        {[
          { id: "ALL", label: "Total Students", value: counts.total, bg: "var(--primary-soft)", color: "var(--primary)", border: "var(--primary)", Icon: Users, click: true },
          { id: "READY", label: "Photos Available", value: counts.ready, bg: "var(--success-bg)", color: "var(--success)", border: "var(--success)", Icon: Image, click: true },
          { id: "MISSING", label: "Photos Missing", value: counts.missing, bg: "var(--warning-bg)", color: "var(--warning)", border: "var(--warning)", Icon: ImageOff, click: true },
          { id: "SELECTED", label: "Selected Students", value: counts.selected, bg: "var(--indigo-bg)", color: "var(--indigo)", border: "var(--indigo)", Icon: UserCheck, click: false },
        ].map(({ id, label, value, bg, color, border, Icon, click }) => {
          const isSelected = click && photoFilter === id;
          return (
            <button
              key={id}
              type="button"
              className={`ps-kpi-card ${click ? "clickable" : ""}`}
              onClick={() => { if (click) setPhotoFilter(id); }}
              style={{
                cursor: click ? "pointer" : "default",
                padding: "16px 18px",
                alignItems: "center",
                borderColor: isSelected ? border : "var(--border)",
                boxShadow: isSelected ? `0 0 0 2px ${bg}, var(--shadow-md)` : "var(--shadow-sm)",
                background: isSelected ? "#F8FBFF" : "#ffffff",
              }}
            >
              <div>
                <div style={{ fontSize: 13.5, color: "var(--text-secondary)", fontWeight: 500 }}>{label}</div>
                <div style={{ fontSize: 28, fontWeight: 700, marginTop: 3, color: "var(--heading)", lineHeight: 1.15 }}>
                  {value}
                </div>
              </div>
              <div className="ps-kpi-icon" style={{ background: bg, color, width: 42, height: 42 }}>
                <Icon size={20} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Main 60% / 40% Split Layout */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 16,
          alignItems: "start",
        }}
      >
        {/* Left Panel — Student Selection (~60%) */}
        <section className="ps-card" style={{ padding: 0, overflow: "hidden", gridColumn: "span 1" }}>
          <div style={{ padding: 12, borderBottom: "1px solid var(--border)", display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(135px, 1fr))", gap: 8 }}>
            <div style={{ position: "relative", gridColumn: "span 2" }}>
              <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }} />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or adm no..."
                style={{ paddingLeft: 31 }}
              />
            </div>

            <Select value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
              <option value="">All Classes</option>
              {classOptions.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>

            <Select value={sectionFilter} onChange={(e) => setSectionFilter(e.target.value)}>
              <option value="">All Sections</option>
              {sectionOptions.map((sec) => <option key={sec} value={sec}>Sec {sec}</option>)}
            </Select>

            <Select value={photoFilter} onChange={(e) => setPhotoFilter(e.target.value)}>
              <option value="ALL">All Photos</option>
              <option value="READY">Ready</option>
              <option value="MISSING">Missing</option>
            </Select>

            {hasFilters && (
              <Button size="sm" variant="ghost" icon={<RotateCcw size={13} />} onClick={() => { setSearch(""); setClassFilter(""); setSectionFilter(""); setPhotoFilter("ALL"); }}>
                Reset
              </Button>
            )}
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
              <thead>
                <tr style={{ background: "var(--table-header)", borderBottom: "1px solid var(--border)" }}>
                  <th style={{ width: 44, textAlign: "center", padding: "11px 8px" }}>
                    <input
                      type="checkbox"
                      aria-label="Select all filtered students"
                      checked={allFilteredChecked}
                      disabled={filteredStudents.length === 0}
                      onChange={toggleSelectAll}
                      style={{ width: 15, height: 15, accentColor: "var(--primary)", cursor: "pointer" }}
                    />
                  </th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Student Name</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Adm No.</th>
                  <th style={{ textAlign: "center", padding: "11px 10px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Roll</th>
                  <th style={{ textAlign: "left", padding: "11px 12px", fontSize: 11.5, fontWeight: 700, color: "var(--heading)", textTransform: "uppercase" }}>Photo</th>
                </tr>
              </thead>
              <tbody>
                {pageRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ padding: "32px 16px", textAlign: "center", color: "var(--text-secondary)" }}>
                      No active students match the selected filters.
                    </td>
                  </tr>
                ) : (
                  pageRows.map((stu) => {
                    const isChecked = selectedIds.includes(stu.id);
                    const isPreview = previewStudent?.id === stu.id;
                    return (
                      <tr
                        key={stu.id}
                        onClick={() => setPreviewId(stu.id)}
                        style={{
                          borderBottom: "1px solid var(--border)",
                          background: isPreview ? "var(--primary-soft)" : isChecked ? "#F8FBFF" : "transparent",
                          cursor: "pointer",
                        }}
                      >
                        <td style={{ textAlign: "center", padding: "10px 8px" }} onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            aria-label={`Select ${stu.name}`}
                            onChange={() => toggleSelect(stu.id)}
                            style={{ width: 15, height: 15, accentColor: "var(--primary)", cursor: "pointer" }}
                          />
                        </td>
                        <td style={{ padding: "10px 12px" }}>
                          <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                            {stu.photoUrl ? (
                              <img src={stu.photoUrl} alt={stu.name} style={{ width: 30, height: 30, borderRadius: "999px", objectFit: "cover", border: "1px solid var(--border)" }} />
                            ) : (
                              <span style={{ width: 30, height: 30, borderRadius: "999px", background: stu.avatarBg, color: stu.avatarColor, display: "grid", placeItems: "center", fontSize: 11.5, fontWeight: 700, flexShrink: 0 }}>
                                {stu.initials}
                              </span>
                            )}
                            <div>
                              <strong style={{ color: "var(--heading)", display: "block" }}>{stu.name}</strong>
                              <span style={{ fontSize: 11.5, color: "var(--text-secondary)" }}>{stu.className}{stu.section ? ` · Sec ${stu.section}` : ""}</span>
                            </div>
                          </div>
                        </td>
                        <td style={{ padding: "10px 12px", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>{stu.admissionNo}</td>
                        <td style={{ padding: "10px 10px", textAlign: "center", fontVariantNumeric: "tabular-nums" }}>{stu.rollNo || "—"}</td>
                        <td style={{ padding: "10px 12px" }}>
                          <StatusBadge tone={stu.photoUrl ? "success" : "amber"}>
                            {stu.photoUrl ? "Ready" : "Missing"}
                          </StatusBadge>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", borderTop: "1px solid var(--border)", background: "var(--surface-secondary)", fontSize: 12.5, color: "var(--text-secondary)" }}>
            <span>
              {filteredStudents.length === 0 ? "0 students" : `${startIdx + 1}–${Math.min(startIdx + PAGE_SIZE, filteredStudents.length)} of ${filteredStudents.length}`}
            </span>
            <div style={{ display: "flex", gap: 6 }}>
              <Button size="sm" variant="secondary" disabled={safePage <= 1} icon={<ChevronLeft size={13} />} onClick={() => setPage((p) => Math.max(1, p - 1))}>Prev</Button>
              <Button size="sm" variant="secondary" disabled={safePage >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 3 }}>Next <ChevronRight size={13} /></span>
              </Button>
            </div>
          </div>
        </section>

        {/* Right Panel — Live ID Card Preview (~40%) */}
        <section className="ps-card" style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16 }}>
          <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "var(--heading)" }}>Live ID Card Preview</h2>
            <span style={{ fontSize: 12, fontWeight: 600, color: "var(--text-secondary)" }}>
              {isHorizontal ? "85.6 × 54 mm" : "54 × 85.6 mm"}
            </span>
          </div>

          {/* Card Frame */}
          {previewStudent ? (
            <div
              style={{
                width: isHorizontal ? "100%" : 248,
                maxWidth: isHorizontal ? 388 : 248,
                aspectRatio: isHorizontal ? "85.6 / 54" : "54 / 85.6",
                borderRadius: 12,
                overflow: "hidden",
                display: "flex",
                flexDirection: "column",
                border: "1px solid #CBD5E1",
                boxShadow: "0 12px 28px rgba(23, 54, 93, 0.14)",
                background: "linear-gradient(155deg, #FFFFFF 0%, #EFF6FF 100%)",
              }}
            >
              {/* School Header */}
              <div
                style={{
                  background: "linear-gradient(135deg, #17365D 0%, #2563EB 100%)",
                  color: "#FFFFFF",
                  padding: isHorizontal ? "10px 14px" : "12px 12px",
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <img
                  src="/PS-LOGO-07-09-2020.webp"
                  alt="School Logo"
                  style={{ width: 32, height: 32, borderRadius: 7, background: "#ffffff", objectFit: "contain", padding: 3, flexShrink: 0 }}
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: isHorizontal ? 13.5 : 12.5, fontWeight: 800, lineHeight: 1.15, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {schoolName}
                  </div>
                  <div style={{ fontSize: 10.5, opacity: 0.9, marginTop: 2 }}>
                    {branchName} · {yearName}
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div
                style={{
                  flex: 1,
                  padding: isHorizontal ? "14px 16px" : "16px 14px 10px",
                  display: "flex",
                  flexDirection: isHorizontal ? "row" : "column",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: isHorizontal ? 16 : 12,
                }}
              >
                {previewStudent.photoUrl ? (
                  <img
                    src={previewStudent.photoUrl}
                    alt={previewStudent.name}
                    style={{
                      width: isHorizontal ? 82 : 98,
                      height: isHorizontal ? 100 : 118,
                      borderRadius: 9,
                      objectFit: "cover",
                      border: "2px solid #2563EB",
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: isHorizontal ? 82 : 98,
                      height: isHorizontal ? 100 : 118,
                      borderRadius: 9,
                      background: "#DBEAFE",
                      color: "#17365D",
                      border: "2px dashed #60A5FA",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      gap: 4,
                      flexShrink: 0,
                    }}
                  >
                    <span style={{ fontSize: 24, fontWeight: 800 }}>{previewStudent.initials}</span>
                    <span style={{ fontSize: 9, fontWeight: 700, textTransform: "uppercase", color: "#2563EB" }}>No Photo</span>
                  </div>
                )}

                <div style={{ flex: 1, width: "100%", textAlign: isHorizontal ? "left" : "center" }}>
                  <div style={{ fontSize: 16, fontWeight: 800, color: "#142D4E", lineHeight: 1.2, marginBottom: 8 }}>
                    {previewStudent.name}
                  </div>
                  <div style={{ fontSize: 12.5, color: "#475569", display: "grid", gap: 4 }}>
                    <div>Adm No: <strong style={{ color: "#0F172A" }}>{previewStudent.admissionNo}</strong></div>
                    <div>Class: <strong style={{ color: "#0F172A" }}>{previewStudent.className}{previewStudent.section ? ` - ${previewStudent.section}` : ""}</strong></div>
                    <div>Roll No: <strong style={{ color: "#0F172A" }}>{previewStudent.rollNo || "—"}</strong></div>
                  </div>
                </div>
              </div>

              {/* Card Footer */}
              <div
                style={{
                  background: "#17365D",
                  color: "#FFFFFF",
                  textAlign: "center",
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: "0.09em",
                  padding: "6px 10px",
                }}
              >
                STUDENT IDENTITY CARD
              </div>
            </div>
          ) : (
            <div style={{ padding: 32, color: "var(--text-secondary)", fontSize: 13.5 }}>Select a student to preview ID card.</div>
          )}

          {/* Preview Navigation Controls */}
          <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: 10, borderTop: "1px solid var(--border)" }}>
            <Button size="sm" variant="secondary" icon={<ChevronLeft size={14} />} onClick={goPrevPreview} disabled={previewList.length <= 1}>
              Previous
            </Button>
            <span style={{ fontSize: 13, fontWeight: 600, color: "var(--heading)" }}>
              {previewList.length ? `${previewIndex + 1} of ${previewList.length}` : "0 of 0"}
            </span>
            <Button size="sm" variant="secondary" onClick={goNextPreview} disabled={previewList.length <= 1}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>Next <ChevronRight size={14} /></span>
            </Button>
          </div>
        </section>
      </div>

      {/* Sticky Bottom Action Bar */}
      <StickyActionBar
        left={
          <span style={{ fontSize: 13.5, fontWeight: 600, color: "var(--heading)" }}>
            {selectedIds.length} student{selectedIds.length === 1 ? "" : "s"} selected
            {selectedMissingCount > 0 && (
              <span style={{ fontSize: 12, fontWeight: 500, color: "var(--warning)", marginLeft: 8 }}>
                · {selectedMissingCount} missing photo{selectedMissingCount === 1 ? "" : "s"}
              </span>
            )}
          </span>
        }
      >
        <Button variant="secondary" onClick={() => setSelectedIds([])} disabled={selectedIds.length === 0}>
          Clear Selection
        </Button>
        <Button variant="secondary" icon={<Download size={15} />} onClick={() => handleOutputRequest("PDF")} disabled={selectedIds.length === 0}>
          Download PDF
        </Button>
        <Button variant="primary" icon={<Printer size={15} />} onClick={() => handleOutputRequest("PRINT")} disabled={selectedIds.length === 0}>
          Print {selectedIds.length} Card{selectedIds.length === 1 ? "" : "s"}
        </Button>
      </StickyActionBar>

      {/* Missing Photo Warning Modal */}
      {missingWarnAction && (
        <div className="ps-backdrop" role="dialog" aria-modal="true" onMouseDown={(e) => { if (e.target === e.currentTarget) setMissingWarnAction(null); }}>
          <div className="ps-modal" style={{ maxWidth: 460, width: "92vw" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 700, color: "var(--heading)", display: "inline-flex", alignItems: "center", gap: 8 }}>
                <AlertTriangle size={18} style={{ color: "var(--warning)" }} />
                Missing Photographs
              </h2>
              <Button size="sm" variant="ghost" icon={<X size={16} />} onClick={() => setMissingWarnAction(null)} />
            </div>
            <p style={{ margin: "0 0 16px", fontSize: 13.5, color: "var(--text-secondary)", lineHeight: 1.5 }}>
              <strong>{selectedMissingCount}</strong> of your {selectedIds.length} selected student(s) do not have a photograph uploaded. A placeholder with initials will be printed unless you exclude them.
            </p>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, flexWrap: "wrap" }}>
              <Button variant="ghost" onClick={() => setMissingWarnAction(null)}>Cancel</Button>
              <Button
                variant="secondary"
                onClick={() => {
                  const withPhoto = activeStudents.filter((s) => selectedIds.includes(s.id) && Boolean(s.photoUrl));
                  const mode = missingWarnAction;
                  setMissingWarnAction(null);
                  setSelectedIds(withPhoto.map((s) => s.id));
                  if (withPhoto.length) executeOutput(withPhoto, mode);
                  else setToast("All selected students are missing photographs.");
                }}
              >
                Exclude Missing Photos
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  const allSel = activeStudents.filter((s) => selectedIds.includes(s.id));
                  const mode = missingWarnAction;
                  setMissingWarnAction(null);
                  executeOutput(allSel, mode);
                }}
              >
                Proceed Anyway
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
